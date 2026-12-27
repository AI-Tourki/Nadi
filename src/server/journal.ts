import 'server-only'
import { check, toAppError, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { BOOK_CARD } from './people'

const ENTRY = 'id, kind, body, book_section_id, section_position, section_label_ar, section_label_en, reflects_on_id, original_deleted, created_at, updated_at' as const

/** Newest first, each with the clubs it was copied to. Only ever the caller's own: row level security sees to it. */
export async function listJournal(db: Db, shelfEntryId: string) {
  return unwrap(await db.from('journal_entries')
    .select(`${ENTRY}, copies:shared_entries(thread_id, thread:threads(club:clubs(id, name)))`)
    .eq('shelf_entry_id', shelfEntryId).order('created_at', { ascending: false }))
}

export type NewThought = {
  clientId: string
  shelfEntryId: string
  body: string
  /** A section of the book, or the reader's own name for the place. */
  place: { sectionId: string } | { label: string }
}

function placeColumns(place: NewThought['place']) {
  return 'sectionId' in place
    ? { book_section_id: place.sectionId }
    // The reader typed one label; it is shown as typed in both interfaces.
    : { book_section_id: null, section_label_ar: place.label, section_label_en: place.label }
}

export async function saveThought(db: Db, input: NewThought) {
  const inserted = await db.from('journal_entries')
    .insert({ client_id: input.clientId, shelf_entry_id: input.shelfEntryId, body: input.body, ...placeColumns(input.place) })
    .select(ENTRY).single()
  if (inserted.error?.code !== '23505') return unwrap(inserted)
  // The first attempt did save; its answer was lost on the way back.
  return unwrap(await db.from('journal_entries').select(ENTRY).eq('client_id', input.clientId).maybeSingle())
}

export async function updateThought(db: Db, input: { entryId: string; body: string; place?: NewThought['place'] }) {
  return unwrap(await db.from('journal_entries')
    .update({ body: input.body, ...(input.place && placeColumns(input.place)) })
    .eq('id', input.entryId).select(ENTRY).maybeSingle())
}

export async function deleteEntry(db: Db, entryId: string) {
  unwrap(await db.from('journal_entries').delete().eq('id', entryId).select('id').maybeSingle())
}

/** The finished-book page: every thought oldest first, the one to look back at, and the reflection if written. */
export async function getReflection(db: Db, bookId: string, chosenId?: string) {
  const shelf = check(await db.from('shelf_entries')
    .select(`id, status, finished_at, book:books(${BOOK_CARD}, book_sections(position))`).eq('book_id', bookId).maybeSingle())
  if (!shelf) return null
  const entries = unwrap(await db.from('journal_entries').select(ENTRY)
    .eq('shelf_entry_id', shelf.id).order('created_at').order('id'))
  const thoughts = entries.filter((e) => e.kind === 'thought')
  const reflection = entries.find((e) => e.kind === 'reflection') ?? null
  const linked = reflection ? thoughts.find((t) => t.id === reflection.reflects_on_id) ?? null : null
  const chosen = thoughts.find((t) => t.id === chosenId)
  return {
    shelf,
    thoughts,
    reflection,
    // A saved reflection keeps its own original. If that was deleted, do not pair it with another thought.
    original: chosen ?? (reflection ? linked : thoughts[0] ?? null),
  }
}

/** One reflection per finished book: saving again edits it, from any tab, however often it is submitted. */
export async function saveReflection(db: Db, input: { clientId: string; shelfEntryId: string; body: string; reflectsOnId: string | null }) {
  const update = () => db.from('journal_entries')
    .update({ body: input.body, ...(input.reflectsOnId && { reflects_on_id: input.reflectsOnId }) })
    .eq('shelf_entry_id', input.shelfEntryId).eq('kind', 'reflection').select(ENTRY).maybeSingle()

  const existing = check(await update())
  if (existing) return existing
  const inserted = await db.from('journal_entries').insert({
    client_id: input.clientId, shelf_entry_id: input.shelfEntryId, kind: 'reflection',
    body: input.body, reflects_on_id: input.reflectsOnId,
  }).select(ENTRY).single()
  if (inserted.error?.code === '23505') return unwrap(await update())
  if (inserted.error) throw toAppError(inserted.error)
  return inserted.data
}

/** One of the caller's own entries with its book, for the share page. */
export async function findEntry(db: Db, entryId: string) {
  return check(await db.from('journal_entries')
    .select(`${ENTRY}, shelf:shelf_entries(book:books(${BOOK_CARD}))`).eq('id', entryId).maybeSingle())
}
