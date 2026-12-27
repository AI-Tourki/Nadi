import 'server-only'
import { isReached, sectionView } from '@/lib/spoilers'
import { AppError, check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { BOOK_CARD } from './people'
import { loadPlaces } from './places'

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
  const updated = await db.from('shelf_entries').update(place).eq('id', input.shelfEntryId).select(SHELF).maybeSingle()
  if (updated.error?.code === '23503') throw new AppError('invalid_section') // The book's sections were replaced meanwhile.
  return unwrap(updated)
}

/** Where the shelf stands now. A saved thought can move it; see the thought_moves_place trigger. */
export async function getPlace(db: Db, shelfEntryId: string) {
  return unwrap(await db.from('shelf_entries').select('current_section_id, current_label').eq('id', shelfEntryId).maybeSingle())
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
  const clubs = [
    ...hosted.map((club) => ({ ...club, role: 'host' as const })),
    ...memberships.map((m) => ({ ...m.club, role: m.status === 'pending' ? 'pending' as const : 'member' as const })),
  ]
  const withNews = await clubsWithNews(db, userId, clubs.filter((c) => c.role !== 'pending').map((c) => c.id))
  const shelf = entries.map(({ entries: journal, book: { book_sections, ...book }, ...entry }) => ({
    ...entry,
    book,
    sections: book_sections.map((s) => sectionView(s, book_sections.find((c) => c.id === entry.current_section_id)?.position ?? null)),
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
    clubs: clubs.map((c) => ({ ...c, hasNews: withNews.has(c.id) })),
  }
}

/** Clubs with a discussion by someone else, within the reader's place, since they last looked. */
async function clubsWithNews(db: Db, userId: string, clubIds: string[]): Promise<Set<string>> {
  if (!clubIds.length) return new Set()
  const [places, visits, threads] = await Promise.all([
    loadPlaces(db, { userId, guestPlaces: {} }, clubIds),
    db.from('club_visits').select('club_id, visited_at').then(unwrap),
    db.from('threads').select('club_id, club_section_id, created_at').in('club_id', clubIds).neq('author_id', userId)
      .order('created_at', { ascending: false }).limit(200).then(unwrap),
  ])
  const visitedAt = new Map(visits.map((v) => [v.club_id, Date.parse(v.visited_at)]))
  return new Set(threads.filter((t) => {
    const { sections, place } = places.get(t.club_id) ?? { sections: [], place: null }
    const section = sections.find((s) => s.id === t.club_section_id)
    return section && isReached(section.position, place) && Date.parse(t.created_at) > (visitedAt.get(t.club_id) ?? 0)
  }).map((t) => t.club_id))
}

/** Remembers that a member has just looked. Does nothing for anyone else. */
export async function recordVisit(db: Db, clubId: string) {
  check(await db.rpc('record_club_visit', { p_club: clubId }))
}
