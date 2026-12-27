import 'server-only'
import { z } from 'zod'
import { imageType } from '@/lib/image-type'
import { AppError } from '@/lib/result'

// The only code that talks to Open Library. It sends a title, an author or a cover number, and nothing about readers.

const TIMEOUT = 8_000
const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const MAX_REDIRECTS = 5
const FIELDS = [
  'key', // Without it, Open Library also leaves every work's editions empty.
  'title', 'author_name', 'first_publish_year', 'cover_i',
  'editions', 'editions.key', 'editions.title', 'editions.language', 'editions.cover_i', 'editions.publish_year',
].join(',')

function options(): RequestInit {
  const contact = process.env.OPEN_LIBRARY_CONTACT
  return {
    headers: { 'User-Agent': contact ? `NADI (${contact})` : 'NADI' },
    signal: AbortSignal.timeout(TIMEOUT), // Covers reading the body too.
    cache: 'no-store',
  }
}

const cover = z.number().int().nullish()
const key = z.string().regex(/^\/(books|works)\/OL\d+[MW]$/)
const responseSchema = z.object({
  docs: z.array(z.object({
    key,
    title: z.string(),
    author_name: z.array(z.string()).nullish(),
    first_publish_year: z.number().int().nullish(),
    cover_i: cover,
    editions: z.object({
      docs: z.array(z.object({
        key,
        title: z.string().nullish(),
        language: z.array(z.string()).nullish(),
        cover_i: cover,
        publish_year: z.array(z.number().int()).nullish(),
      })),
    }).nullish(),
  })),
})

export const candidateSchema = z.object({
  coverId: z.number().int().positive(),
  /** The edition's or work's page on Open Library, such as "books/OL34854536M". */
  source: z.string(),
  title: z.string(),
  author: z.string().nullable(),
  year: z.number().nullable(),
  /** Three-letter codes such as "ara". Empty when Open Library does not say which edition the cover is from. */
  languages: z.array(z.string()),
})
export type CoverCandidate = z.infer<typeof candidateSchema>

/** For each work, the cover of the edition that fits best, then the work's own when it differs. */
export function toCandidates(response: unknown): CoverCandidate[] {
  const found = responseSchema.parse(response).docs.flatMap((work): (Omit<CoverCandidate, 'coverId'> & { coverId?: number | null })[] => {
    const edition = work.editions?.docs[0]
    const author = work.author_name?.slice(0, 3).join(', ') || null
    return [
      { coverId: edition?.cover_i, source: (edition?.key ?? work.key).slice(1), title: edition?.title ?? work.title, author, year: edition?.publish_year?.[0] ?? null, languages: edition?.language ?? [] },
      { coverId: work.cover_i, source: work.key.slice(1), title: work.title, author, year: work.first_publish_year ?? null, languages: [] },
    ]
  })
  const byCover = new Map<number, CoverCandidate>()
  // Open Library uses -1 for a cover it has taken down.
  for (const c of found) if (c.coverId && c.coverId > 0 && !byCover.has(c.coverId)) byCover.set(c.coverId, { ...c, coverId: c.coverId })
  return [...byCover.values()].slice(0, 8)
}

export type CoverQuery = { title: string; author: string; language: 'ar' | 'en' }

/** Words only, in lower case: Open Library reads punctuation and AND, OR and NOT as search commands. */
const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

export async function searchOpenLibrary({ title, author, language }: CoverQuery): Promise<CoverCandidate[]> {
  // `q` also looks at the titles of editions. `title` does not, and misses translations filed under the original.
  // `lang` prefers editions in that language without leaving the others out.
  const query = new URLSearchParams({ q: words(`${title} ${author}`), lang: language, fields: FIELDS, limit: '6' })
  try {
    const response = await fetch(`https://openlibrary.org/search.json?${query}`, { ...options(), redirect: 'error' })
    if (!response.ok) throw new Error(`status ${response.status}`)
    return toCandidates(await response.json())
  } catch (error) {
    console.error('Open Library search failed', error)
    throw new AppError('covers_unavailable')
  }
}

const isTheirs = (url: URL) => url.protocol === 'https:' && !url.port
  && ['openlibrary.org', 'archive.org'].some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))

/** The large image, or null when there is none we are willing to pass on. */
export async function fetchCover(coverId: number) {
  try {
    const init = options() // One time limit for all the redirects together.
    let url = new URL(`https://covers.openlibrary.org/b/id/${coverId}-L.jpg?default=false`)
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const response = await fetch(url, { ...init, redirect: 'manual' })
      const location = response.headers.get('location')
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel()
        url = new URL(location, url)
        if (!isTheirs(url)) throw new Error(`redirected to ${url.origin}`)
        continue
      }
      if (response.status === 404) return null
      if (!response.ok) throw new Error(`status ${response.status}`)
      const bytes = await readAtMost(response, MAX_IMAGE_BYTES)
      const type = imageType(bytes)
      if (!type) throw new Error('not an image we show')
      return { bytes, type }
    }
    throw new Error('too many redirects')
  } catch (error) {
    console.error('Open Library cover failed', coverId, error)
    return null
  }
}

/** Counts what arrives: the declared length is only a claim. */
async function readAtMost(response: Response, max: number): Promise<Uint8Array<ArrayBuffer>> {
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  const reader = response.body?.getReader()
  for (let next = await reader?.read(); next?.value; next = await reader?.read()) {
    size += next.value.length
    if (size > max) {
      await reader?.cancel()
      throw new Error('image too large')
    }
    chunks.push(next.value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
