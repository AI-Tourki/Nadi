import 'server-only'
import { cache } from 'react'
import { AppError, check, unwrap } from '@/lib/result'
import { sectionView } from '@/lib/spoilers'
import type { Db } from '@/lib/supabase/server'
import { listJournal } from './journal'
import { BOOK_CARD, COVER } from './people'

/** For books from a database function, which cannot carry their covers along. One request for the whole list. */
async function withCovers<T extends { id: string }>(db: Db, books: T[]) {
  const covers = books.length
    ? unwrap(await db.from('book_covers').select(`book_id, ${COVER}`).in('book_id', books.map((b) => b.id)))
    : []
  return books.map((book) => ({ ...book, covers: covers.filter((c) => c.book_id === book.id) }))
}

export async function searchBooks(db: Db, query: string, offset = 0) {
  return withCovers(db, unwrap(await db.rpc('search_books', { p_query: query, p_offset: offset })))
}

/** Close titles to show before a book is added. The person can still add theirs. */
export async function similarBooks(db: Db, titles: { titleAr: string; titleEn: string }) {
  return withCovers(db, unwrap(await db.rpc('similar_books', { p_title_ar: titles.titleAr, p_title_en: titles.titleEn })))
}

/** Title, author and covers only. Safe for page metadata. */
export const getBookFacts = cache(async (db: Db, bookId: string) =>
  check(await db.from('books').select(BOOK_CARD).eq('id', bookId).maybeSingle()))

/** A book page: public facts, plus the caller's own shelf entry and journal. Null when there is no such book. */
export async function getBook(db: Db, bookId: string, userId: string | null) {
  const book = check(await db.from('books')
    .select(`${BOOK_CARD}, book_sections(id, position, label_ar, label_en, label_reveals_plot)`)
    .eq('id', bookId).order('position', { referencedTable: 'book_sections' }).maybeSingle())
  if (!book) return null

  const shelf = userId
    ? check(await db.from('shelf_entries')
        .select('id, status, current_section_id, current_label, started_at, finished_at')
        .eq('book_id', bookId).eq('user_id', userId).maybeSingle())
    : null
  const { book_sections, ...facts } = book
  const place = shelf?.status === 'finished'
    ? Infinity
    : book_sections.find((s) => s.id === shelf?.current_section_id)?.position ?? null
  return {
    book: facts,
    sections: book_sections.map((s) => sectionView(s, place)),
    shelf,
    journal: shelf ? await listJournal(db, shelf.id) : [],
  }
}

/**
 * Whether this reader may set the book's sections: null when they did not add the book, false once a reader's place, a
 * thought or a club is tied to one of them.
 */
export async function sectionsOpen(db: Db, bookId: string): Promise<boolean | null> {
  return check<boolean | null>(await db.rpc('book_sections_open', { p_book: bookId }))
}

/** The sections as they were typed, for correcting them. Only for the reader who typed them, hidden names included. */
export async function getSectionsToEdit(db: Db, bookId: string) {
  const open = await sectionsOpen(db, bookId)
  if (!open) throw new AppError(open === false ? 'sections_in_use' : 'not_allowed')
  return unwrap(await db.from('book_sections').select('label_ar, label_en, label_reveals_plot').eq('book_id', bookId).gt('position', 0).order('position'))
}
