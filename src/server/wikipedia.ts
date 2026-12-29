import 'server-only'
import { z } from 'zod'
import type { Locale } from '@/i18n/routing'
import { env } from '@/lib/env'
import { firstWords } from '@/lib/text'

// The only code that talks to Wikipedia and Wikidata. It sends an author's name, then the titles of the articles that name
// leads to. Never a book, and nothing about readers. A wrong person is worse than nobody, so every doubt ends in null.

const TIMEOUT = 8_000 // For the whole lookup. The page is on screen by then, and the answer is kept for a week.
const MAX_LENGTH = 300

/** The names and titles as NADI has them, in either language. */
export type AuthorQuery = { names: string[]; titles: string[]; language: Locale }
export type AuthorIntro = { text: string; url: string }

const HUMAN = 'Q5'
/** Wikidata's numbers for the kinds of writer. */
const WRITERS = new Set([
  'Q36180', 'Q482980', 'Q6625963', 'Q49757', 'Q214917', 'Q11774202', 'Q15949613', 'Q4853732', 'Q18844224', 'Q12144794', 'Q15980158', // writer, author, novelist, poet, playwright, essayist, short stories, children's, science fiction, prose, non-fiction
  'Q18814623', 'Q864380', 'Q1930187', 'Q201788', 'Q4964182', 'Q333634', 'Q4263842', 'Q28389', // autobiographer, biographer, journalist, historian, philosopher, translator, literary critic, screenwriter
])

const term = z.object({ value: z.string() })
const searchSchema = z.object({ search: z.array(z.object({ id: z.string().regex(/^Q\d+$/) })) })
const entitiesSchema = z.object({
  entities: z.record(z.string(), z.object({
    labels: z.record(z.string(), term).optional(),
    aliases: z.record(z.string(), z.array(term)).optional(),
    sitelinks: z.record(z.string(), z.object({ title: z.string() })).optional(),
  })),
})
const claimsSchema = z.object({
  claims: z.record(z.string(), z.array(z.object({ mainsnak: z.object({ datavalue: z.object({ value: z.object({ id: z.string() }) }).optional() }) }))),
})
const articleSchema = z.object({
  query: z.object({ pages: z.array(z.object({ revisions: z.array(z.object({ slots: z.object({ main: z.object({ content: z.string() }) }) })).optional() })) }),
})
const summarySchema = z.object({ type: z.string(), extract: z.string() })

/** Spelling variants made equal: case, accents, Arabic vowel marks and letter forms, punctuation. */
const fold = (text: string) => text.normalize('NFKD').toLowerCase().replace(/[\p{M}\u0640]/gu, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const foldName = (name: string) => fold(name.replace(/\s*\([^)]*\)$/, '')).replaceAll(' ', '')

/** Whether an article names the book. One word alone could be any word, so it must stand as a title: linked, quoted or in italics. */
export function mentions(article: string, title: string): boolean {
  const wanted = fold(title)
  if (!wanted) return false
  if (wanted.includes(' ')) return ` ${fold(article)} `.includes(` ${wanted} `)
  return article.split(/'{2,}|\[\[|\]\]|[|«»"“”()\n{}<>]/).some((piece) => fold(piece) === wanted)
}

/** One or two sentences, without characters that could turn the page's text around. */
export function shorten(extract: string, language: Locale): string {
  const clean = extract.replace(/[\p{Cc}\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]+/gu, ' ').replace(/\s+/g, ' ').replace(/ (?=[،؛,.;:])/g, '').trim()
  const [first = '', second = ''] = [...new Intl.Segmenter(language, { granularity: 'sentence' }).segment(clean)].map((s) => s.segment)
  return (first + second).trim().length <= MAX_LENGTH ? (first + second).trim() : firstWords(first, MAX_LENGTH)
}

/**
 * The person who wrote this book, introduced in the wanted language, or null. All of this must hold for exactly one person:
 * the name is one of theirs, letter for letter; they are a human and a writer; and their own article mentions this book.
 * Throws when Wikipedia cannot be asked, so that a failure is never remembered as "nobody".
 */
export async function findAuthor({ names, titles, language }: AuthorQuery): Promise<AuthorIntro | null> {
  const wanted = names.map(foldName).filter(Boolean)
  if (!wanted.length || !titles.length) return null
  const signal = AbortSignal.timeout(TIMEOUT)

  const searches = await Promise.all(names.map((name) => ask('www.wikidata.org', searchSchema, signal, {
    action: 'wbsearchentities', type: 'item', limit: '7', search: name, language: /\p{Script=Arabic}/u.test(name) ? 'ar' : 'en',
  })))
  const ids = [...new Set(searches.flatMap((s) => s.search.map((hit) => hit.id)))]
  if (!ids.length) return null

  const { entities } = await ask('www.wikidata.org', entitiesSchema, signal, {
    action: 'wbgetentities', ids: ids.join('|'), props: 'labels|aliases|sitelinks', languages: 'ar|en', sitefilter: 'arwiki|enwiki',
  })
  const people = Object.entries(entities).filter(([, { labels = {}, aliases = {}, sitelinks = {} }]) => {
    const articles = Object.values(sitelinks).map((link) => link.title)
    const theirs = [...Object.values(labels), ...Object.values(aliases).flat()].map((n) => n.value).concat(articles)
    return articles.length && theirs.some((n) => wanted.includes(foldName(n)))
  })

  const matches: { article?: string }[] = []
  for (const [id, { sitelinks = {} }] of people) {
    const [here, there] = language === 'ar' ? (['ar', 'en'] as const) : (['en', 'ar'] as const)
    const inArticle = async (l: Locale) => {
      const title = sitelinks[`${l}wiki`]?.title
      const text = title ? await readArticle(l, title, signal) : ''
      return titles.some((t) => mentions(text, t))
    }
    // Three at a time is the most Wikimedia asks for.
    const [kinds, jobs, mentioned] = await Promise.all([facts(id, 'P31', signal), facts(id, 'P106', signal), inArticle(here)])
    if (kinds.includes(HUMAN) && jobs.some((job) => WRITERS.has(job)) && (mentioned || await inArticle(there))) {
      matches.push({ article: sitelinks[`${here}wiki`]?.title })
    }
  }
  const article = matches.length === 1 ? matches[0]?.article : undefined
  if (!article) return null

  const host = `${language}.wikipedia.org`
  const path = encodeURIComponent(article.replaceAll(' ', '_'))
  const summary = summarySchema.parse(await load(`https://${host}/api/rest_v1/page/summary/${path}`, signal))
  const text = summary.type === 'standard' ? shorten(summary.extract, language) : ''
  return text ? { text, url: `https://${host}/wiki/${path}` } : null
}

/** What Wikidata says this is (P31), or does for a living (P106). */
async function facts(entity: string, property: 'P31' | 'P106', signal: AbortSignal): Promise<string[]> {
  const { claims } = await ask('www.wikidata.org', claimsSchema, signal, { action: 'wbgetclaims', entity, property, props: '' })
  return (claims[property] ?? []).flatMap(({ mainsnak }) => mainsnak.datavalue?.value.id ?? [])
}

async function readArticle(language: Locale, title: string, signal: AbortSignal): Promise<string> {
  const { query } = await ask(`${language}.wikipedia.org`, articleSchema, signal, {
    action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: title,
  })
  return query.pages[0]?.revisions?.[0]?.slots.main.content ?? ''
}

async function ask<T>(host: string, schema: z.ZodType<T>, signal: AbortSignal, query: Record<string, string>): Promise<T> {
  const url = `https://${host}/w/api.php?${new URLSearchParams({ ...query, format: 'json', formatversion: '2' })}`
  const answer = schema.safeParse(await load(url, signal))
  // Now and then it says 200 with an error inside. Asking once more is enough.
  return answer.success ? answer.data : schema.parse(await load(url, signal))
}

async function load(url: string, signal: AbortSignal): Promise<unknown> {
  // Wikimedia asks for a name and a way to reach us. Our public address is that; no one's email is.
  const response = await fetch(url, { headers: { 'User-Agent': `NADI/1.0 (${env.siteUrl})` }, signal, cache: 'no-store', redirect: 'error' })
  if (!response.ok) throw new Error(`Wikipedia answered ${response.status}`)
  return response.json()
}
