import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authorIntro } from '@/server/author'
import { findAuthor, mentions, shorten } from '@/server/wikipedia'

vi.mock('@/lib/env', () => ({ env: { siteUrl: 'https://nadi.example' } }))
vi.mock('next/cache', () => ({ unstable_cache: (work: unknown) => work }))

type Person = { names: string[]; kind?: string; work?: string; en?: string; ar?: string }
const net = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const is = (id: string) => [{ mainsnak: { datavalue: { value: { id } } } }]
const orwell: Person = { names: ['George Orwell', 'جورج أورويل'], en: 'George Orwell', ar: 'جورج أورويل' }
const query = { names: ['George Orwell'], titles: ['Animal Farm'], language: 'en' as const }

/** Wikipedia as these people would make it. Every article mentions Animal Farm unless told otherwise. */
function world(people: Person[], { article = "He wrote ''[[Animal Farm]]''.", summary = { type: 'standard', extract: 'An English novelist. He kept goats.' } as unknown } = {}) {
  net.mockImplementation(async (address) => {
    const url = new URL(address)
    switch (url.searchParams.get('action')) {
      case 'wbsearchentities': return Response.json({ search: people.map((_, i) => ({ id: `Q${i + 1}` })) })
      case 'wbgetentities': return Response.json({ entities: Object.fromEntries(people.map((p, i) => [`Q${i + 1}`, {
        labels: { en: { value: p.names[0] } }, aliases: { ar: p.names.slice(1).map((value) => ({ value })) },
        sitelinks: { ...(p.en && { enwiki: { title: p.en } }), ...(p.ar && { arwiki: { title: p.ar } }) },
      }])) })
      case 'wbgetclaims': {
        const p = people[Number(url.searchParams.get('entity')?.slice(1)) - 1]
        return Response.json({ claims: url.searchParams.get('property') === 'P31' ? { P31: is(p?.kind ?? 'Q5') } : { P106: is(p?.work ?? 'Q36180') } })
      }
      case 'query': return Response.json({ query: { pages: [{ revisions: [{ slots: { main: { content: article } } }] }] } })
      default: return Response.json(summary)
    }
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', net.mockReset())
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('finding the author', () => {
  it('should introduce the person whose name matches and whose article mentions the book', async () => {
    world([orwell])
    expect(await findAuthor(query)).toEqual({ text: 'An English novelist. He kept goats.', url: 'https://en.wikipedia.org/wiki/George_Orwell' })
    expect((await findAuthor({ ...query, names: ['جُورج اورويل'], language: 'ar' }))?.url).toBe(`https://ar.wikipedia.org/wiki/${encodeURIComponent('جورج_أورويل')}`)
  })
  it('should send names only, to Wikimedia only, and say who is asking without an email address', async () => {
    world([orwell])
    await findAuthor({ ...query, titles: ['Animal Farm', 'مزرعة الحيوان'] })
    for (const [url, init] of net.mock.calls) {
      expect(new URL(url).hostname).toMatch(/^(www\.wikidata|en\.wikipedia|ar\.wikipedia)\.org$/)
      expect(decodeURIComponent(url)).not.toMatch(/Animal|Farm|الحيوان/)
      expect(init).toMatchObject({ redirect: 'error', headers: { 'User-Agent': 'NADI/1.0 (https://nadi.example)' } })
    }
  })
  it.each<[string, Person[], Parameters<typeof world>[1]?]>([
    ['nobody has the name', []],
    ['the name is only similar', [{ names: ['George Orwell Junior'], en: 'George Orwell Junior' }]],
    ['it is not a person', [{ ...orwell, kind: 'Q215380' }]],
    ['the person is not a writer', [{ ...orwell, work: 'Q11338576' }]],
    ['their article never mentions the book', [orwell], { article: 'He wrote [[Emma]]. Animals on a farm.' }],
    ['two people fit', [orwell, { ...orwell, en: 'George Orwell (poet)' }]],
    ['the other person who fits has no article in this language', [orwell, { ...orwell, en: undefined }]],
    ['there is no article in this language', [{ ...orwell, en: undefined }]],
    ['the page is a disambiguation page', [orwell], { summary: { type: 'disambiguation', extract: 'George Orwell may refer to several people.' } }],
    ['the introduction is empty', [orwell], { summary: { type: 'standard', extract: ' ' } }],
  ])('should say nothing when %s', async (_, people, options) => {
    world(people, options)
    expect(await findAuthor(query)).toBeNull()
  })
  it('should fail, and not say "nobody", when Wikipedia is down, answers an error or takes too long', async () => {
    net.mockResolvedValue(new Response('busy', { status: 503 }))
    await expect(findAuthor(query)).rejects.toThrow('503')
    net.mockResolvedValue(Response.json({ error: { code: 'too-busy' } }))
    await expect(findAuthor(query)).rejects.toThrow()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(AbortSignal.abort(new Error('too long')))
    net.mockImplementation(async (_, init) => { init.signal?.throwIfAborted(); return new Response() })
    await expect(findAuthor(query)).rejects.toThrow('too long')
  })
  it('should ask once more when an answer comes with an error inside', async () => {
    world([orwell])
    net.mockResolvedValueOnce(Response.json({ error: { code: 'too-busy' } }))
    expect((await findAuthor(query))?.url).toBe('https://en.wikipedia.org/wiki/George_Orwell')
  })
  it('should read the article in the other language when this one does not mention the book', async () => {
    world([orwell])
    const answer = net.getMockImplementation()!
    net.mockImplementation(async (url, init) => url.startsWith('https://en.wikipedia.org/w/') ? Response.json({ query: { pages: [{}] } }) : answer(url, init))
    expect((await findAuthor(query))?.url).toBe('https://en.wikipedia.org/wiki/George_Orwell')
  })
  it('should build the link itself, whatever the article is called', async () => {
    world([{ ...orwell, en: '//evil.example/?a=1#" onclick="x' }])
    expect(new URL((await findAuthor(query))?.url ?? '').origin).toBe('https://en.wikipedia.org')
  })
})

it('should accept a one-word title only where it stands as a title', () => {
  expect(mentions('It is a story of love and loss.', 'Love')).toBe(false)
  for (const article of ["wrote ''Love'' in 1999", 'wrote [[Love (novel)|Love]]', 'رواية «عزازيل» للكاتب']) expect(mentions(article, article.includes('Love') ? 'Love' : 'عزازيل')).toBe(true)
  expect(mentions('anything', '!!!')).toBe(false)
})

it('should keep to two sentences and drop characters that turn text around', () => {
  expect(shorten('One.\u202E Two. Three.', 'en')).toBe('One. Two.')
  expect(shorten(`${'word '.repeat(100)}end. Two.`, 'en')).toMatch(/^(word )+word…$/)
  expect(shorten('محمد سمير ندا ، هو كاتب. ثانية. ثالثة.', 'ar')).toBe('محمد سمير ندا، هو كاتب. ثانية.')
})

it('should show nothing and stop asking for a minute after a failure', async () => {
  vi.useFakeTimers()
  const book = { id: 'x', title_ar: null, title_en: 'Animal Farm', author_ar: null, author_en: 'George Orwell' }
  net.mockRejectedValue(new TypeError('fetch failed'))
  expect(await authorIntro(book, 'en')).toBeNull()
  world([orwell])
  const asked = net.mock.calls.length
  expect(await authorIntro(book, 'en')).toBeNull()
  expect(net).toHaveBeenCalledTimes(asked)
  vi.advanceTimersByTime(61_000)
  expect((await authorIntro(book, 'en'))?.url).toBe('https://en.wikipedia.org/wiki/George_Orwell')
  expect(await authorIntro({ ...book, author_en: null }, 'en')).toBeNull()
})
