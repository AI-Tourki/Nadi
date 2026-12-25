import 'server-only'
import { check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { BOOK_CARD } from './people'

const SHELF = 'id, book_id, status, current_section_id, current_label, started_at, finished_at' as const
export type ShelfStatus = 'want' | 'reading' | 'finished'

/** Adding twice returns the entry that is already there, unchanged. */
export async function addToShelf(db: Db, input: { bookId: string; status: ShelfStatus }) {
  const inserted = await db.from('shelf_entries').insert({ book_id: input.bookId, status: input.status }).select(SHELF).single()
  if (inserted.error?.code !== '23505') return unwrap(inserted)
  return unwrap(await db.from('shelf_entries').select(SHELF).eq('book_id', input.bookId).maybeSingle())
}

export async function setStatus(db: Db, input: { shelfEntryId: string; status: ShelfStatus }) {
  return unwrap(await db.from('shelf_entries').update({ status: input.status }).eq('id', input.shelfEntryId).select(SHELF).maybeSingle())
}

/** Setting a place means the book is being read, unless it is already finished. */
export async function setPlace(db: Db, input: { shelfEntryId: string; place: { sectionId: string } | { label: string } }) {
  const place = 'sectionId' in input.place
    ? { current_section_id: input.place.sectionId, current_label: null }
    : { current_section_id: null, current_label: input.place.label }
  check(await db.from('shelf_entries').update({ status: 'reading' }).eq('id', input.shelfEntryId).eq('status', 'want'))
  return unwrap(await db.from('shelf_entries').update(place).eq('id', input.shelfEntryId).select(SHELF).maybeSingle())
}

/** Deletes the book's journal too, so the interface confirms with the number of thoughts first. */
export async function removeFromShelf(db: Db, shelfEntryId: string) {
  check(await db.rpc('remove_from_shelf', { p_shelf_entry: shelfEntryId }))
}

/** The signed-in home: shelves with the latest thought of each book, and the reader's clubs. */
export async function getHome(db: Db, userId: string) {
  const [entries, memberships, hosted] = await Promise.all([
    db.from('shelf_entries')
      .select(`${SHELF}, updated_at, book:books(${BOOK_CARD}, book_sections(id, position, label_ar, label_en, label_reveals_plot)),
        entries:journal_entries(id, kind, body, section_label_ar, section_label_en, created_at)`)
      .eq('user_id', userId).order('updated_at', { ascending: false })
      .order('position', { referencedTable: 'books.book_sections' })
      .order('created_at', { referencedTable: 'journal_entries', ascending: false }).then(unwrap),
    db.from('club_members').select(`status, club:clubs(id, name, book:books(${BOOK_CARD}))`)
      .eq('user_id', userId).in('status', ['approved', 'pending']).then(unwrap),
    db.from('clubs').select(`id, name, book:books(${BOOK_CARD})`).eq('host_id', userId).then(unwrap),
  ])
  const shelf = entries.map(({ entries: journal, ...entry }) => ({
    ...entry,
    lastThought: journal.find((e) => e.kind === 'thought') ?? null,
    thoughtCount: journal.filter((e) => e.kind === 'thought').length,
    hasReflection: journal.some((e) => e.kind === 'reflection'),
  }))
  return {
    reading: shelf.filter((s) => s.status === 'reading'),
    want: shelf.filter((s) => s.status === 'want'),
    finished: shelf.filter((s) => s.status === 'finished'),
    /** Finished, with something written before the ending and no reflection yet. */
    awaitingReflection: shelf.filter((s) => s.status === 'finished' && s.lastThought && !s.hasReflection),
    clubs: [
      ...hosted.map((club) => ({ ...club, role: 'host' as const })),
      ...memberships.map((m) => ({ ...m.club, role: m.status === 'pending' ? 'pending' as const : 'member' as const })),
    ],
  }
}
