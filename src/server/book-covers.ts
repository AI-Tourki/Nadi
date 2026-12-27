import 'server-only'
import { setTimeout } from 'node:timers/promises'
import { unstable_cache } from 'next/cache'
import { AppError, check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { bookText } from '@/lib/text'
import { getBookFacts } from './books'
import { searchOpenLibrary, type CoverCandidate, type CoverQuery } from './open-library'

type Slot = { bookId: string; language: 'ar' | 'en' }

/** One search, remembered for a day. The reader's limit and NADI's one search a second apply only when we really ask. */
function search(db: Db, bookId: string, query: CoverQuery): Promise<CoverCandidate[]> {
  return unstable_cache(async () => {
    await setTimeout(unwrap(await db.rpc('start_cover_search', { p_book: bookId })))
    return searchOpenLibrary(query)
  }, ['open-library', JSON.stringify(query)], { revalidate: 60 * 60 * 24 })()
}

/** Covers that may belong to this book, for the reader who added it. Refuses anyone else. */
export async function findCoverCandidates(db: Db, { bookId, language }: Slot): Promise<CoverCandidate[]> {
  const removed = check<number[] | null>(await db.rpc('removed_covers', { p_book: bookId }))
  const book = removed && await getBookFacts(db, bookId)
  if (!book) throw new AppError('not_allowed')
  const { title, author } = bookText(book, language)
  let found = await search(db, bookId, { title, author, language })
  // Open Library often has an Arabic title under an author written only in Latin letters.
  if (!found.length && author) found = await search(db, bookId, { title, author: '', language })
  return found.filter((c) => !removed.includes(c.coverId))
}

/** Takes only a cover our own search found for this book, never any number the browser sends. */
export async function chooseCover(db: Db, { coverId, ...slot }: Slot & { coverId: number }): Promise<void> {
  const candidates = await findCoverCandidates(db, slot)
  if (!candidates.some((c) => c.coverId === coverId)) throw new AppError('invalid_input')
  check(await db.rpc('set_book_cover', { p_book: slot.bookId, p_language: slot.language, p_cover_id: coverId }))
}
