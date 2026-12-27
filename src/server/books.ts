import 'server-only'
import { cache } from 'react'
import { check, unwrap } from '@/lib/result'
import { sectionView } from '@/lib/spoilers'
import type { Db } from '@/lib/supabase/server'
import { listJournal } from './journal'
import { BOOK_CARD } from './people'

export async function searchBooks(db: Db, query: string, offset = 0) {
  return unwrap(await db.rpc('search_books', { p_query: query, p_offset: offset }))
}

/** Close titles to show before a book is added. The person can still add theirs. */
export async function similarBooks(db: Db, titles: { titleAr: string; titleEn: string }) {
  return unwrap(await db.rpc('similar_books', { p_title_ar: titles.titleAr, p_title_en: titles.titleEn }))
}

/** Title and author only. Safe for page metadata. */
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
