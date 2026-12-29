import 'server-only'
import { unstable_cache } from 'next/cache'
import type { BookFacts } from '@/lib/text'
import type { Locale } from '@/i18n/routing'
import { findAuthor, type AuthorIntro } from './wikipedia'

const WEEK = 60 * 60 * 24 * 7
const PAUSE = 60_000

// Public words about public people, the same for every reader, so they may be shared. "Nobody found" is kept too; a failure is not.
const remembered = unstable_cache(findAuthor, ['author-intro-1'], { revalidate: WEEK })
let quietUntil = 0

/** A short introduction from Wikipedia, or null when there is no sure match or Wikipedia is not answering. */
export async function authorIntro(book: Omit<BookFacts, 'covers'>, language: Locale): Promise<AuthorIntro | null> {
  const given = (...texts: (string | null)[]) => [...new Set(texts.filter((x): x is string => Boolean(x?.trim())))]
  const names = given(book.author_ar, book.author_en)
  // While Wikipedia is down, one reader a minute waits to find out, not all of them.
  if (!names.length || Date.now() < quietUntil) return null
  try {
    return await remembered({ names, titles: given(book.title_ar, book.title_en), language })
  } catch (error) {
    quietUntil = Date.now() + PAUSE
    console.error('No author introduction', error)
    return null
  }
}
