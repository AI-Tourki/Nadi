import 'server-only'
import { setTimeout } from 'node:timers/promises'
import { z } from 'zod'
import { hasKeptCover } from '@/lib/covers'
import { COVER_MAX_BYTES } from '@/lib/image-type'
import { AppError, check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { bookText } from '@/lib/text'
import { getBookFacts } from './books'
import { cleanCopy } from './clean-image'
import { candidateSchema, searchOpenLibrary, type CoverCandidate, type CoverQuery } from './open-library'

type Slot = { bookId: string; language: 'ar' | 'en' }

/** Covers removed from a book this reader added. Null when they did not add it, and so may not choose at all. */
async function removedCovers(db: Db, bookId: string) {
  return check<number[] | null>(await db.rpc('removed_covers', { p_book: bookId }))
}

/** Waits for NADI's turn, which also counts towards the reader's own limit. */
async function search(db: Db, bookId: string, query: CoverQuery) {
  await setTimeout(unwrap(await db.rpc('start_cover_search', { p_book: bookId })))
  return searchOpenLibrary(query)
}

/**
 * What a search in the last day found for this book, or null. Kept in the database and not in Next's cache, which
 * does not share entries between an action and a route handler.
 */
export async function savedCandidates(db: Db, { bookId, language }: Slot): Promise<CoverCandidate[] | null> {
  const [removed, saved] = await Promise.all([
    removedCovers(db, bookId),
    db.rpc('saved_cover_search', { p_book: bookId, p_language: language }).then(check),
  ])
  if (!removed) throw new AppError('not_allowed')
  return saved === null ? null : z.array(candidateSchema).parse(saved).filter((c) => !removed.includes(c.coverId))
}

/** Covers that may belong to this book, for the reader who added it. Refuses anyone else. */
export async function findCoverCandidates(db: Db, slot: Slot): Promise<CoverCandidate[]> {
  const { bookId, language } = slot
  const [saved, book] = await Promise.all([savedCandidates(db, slot), getBookFacts(db, bookId)])
  if (!book) throw new AppError('not_found')
  if (hasKeptCover(book)) throw new AppError('not_allowed')
  if (saved) return saved
  const { title, author } = bookText(book, language)
  let found = await search(db, bookId, { title, author, language })
  // Open Library often has an Arabic title under an author written only in Latin letters.
  if (!found.length && author) found = await search(db, bookId, { title, author: '', language })
  check(await db.rpc('save_cover_search', { p_book: bookId, p_language: language, p_found: found }))
  return (await savedCandidates(db, slot)) ?? []
}

const STORED_MAX_BYTES = 150 * 1024 // The database takes no more.

/** The reader's own picture, for a book they added. Replaces any earlier choice for this language. */
export async function uploadCover(db: Db, { bookId, language, picture }: Slot & { picture: Blob }): Promise<void> {
  if (picture.size > COVER_MAX_BYTES) throw new AppError('photo_too_large')
  const book = await getBookFacts(db, bookId)
  if (!book) throw new AppError('not_found')
  if (hasKeptCover(book)) throw new AppError('not_allowed')
  // Before opening the picture, which takes far more work than refusing it.
  if (!await removedCovers(db, bookId)) throw new AppError('not_allowed')
  const bytes = new Uint8Array(await picture.arrayBuffer())
  // Twice the widest place a cover is shown. Only a very busy picture needs the later tries.
  for (const [width, height, quality] of [[600, 900, 80], [600, 900, 50], [400, 600, 30], [300, 450, 20]] as const) {
    const clean = await cleanCopy(bytes, width, height, { quality, solid: true })
    if (clean.length > STORED_MAX_BYTES) continue
    check(await db.rpc('upload_book_cover', { p_book: bookId, p_language: language, p_picture: clean.toString('base64') }))
    return
  }
  throw new AppError('photo_too_large')
}

/** Takes back this reader's own choice. A cover the owner removed is out of reach. */
export async function undoCover(db: Db, { bookId, language }: Slot): Promise<void> {
  check(await db.rpc('undo_book_cover', { p_book: bookId, p_language: language }))
}

/** Replaces any earlier choice for this language. Takes only a cover our own search found for this book, never any number the browser sends. */
export async function chooseCover(db: Db, { coverId, ...slot }: Slot & { coverId: number }): Promise<void> {
  const chosen = (await savedCandidates(db, slot))?.find((c) => c.coverId === coverId)
  // Taken down while the reader had the list open: say that, and not merely that it failed.
  if (!chosen) throw new AppError((await removedCovers(db, slot.bookId))?.includes(coverId) ? 'cover_removed' : 'invalid_input')
  check(await db.rpc('set_book_cover', {
    p_book: slot.bookId, p_language: slot.language, p_cover_id: coverId, p_source: chosen.source,
  }))
}
