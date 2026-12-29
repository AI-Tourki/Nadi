import 'server-only'
import { cache } from 'react'
import { env } from '@/lib/env'
import { check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'

export const PERSON = 'id, display_name, avatar_updated_at' as const
type PersonRow = { id: string; display_name: string; avatar_updated_at: string | null }
export type Person = { id: string; name: string; avatarUrl: string | null }

export function toPerson(row: PersonRow): Person {
  return {
    id: row.id,
    name: row.display_name,
    // One fixed path per person; the version makes browsers fetch a replaced photo.
    avatarUrl: row.avatar_updated_at
      ? `${env.supabaseUrl}/storage/v1/object/public/avatars/${row.id}/avatar?v=${Date.parse(row.avatar_updated_at)}`
      : null,
  }
}

/** Null when the account was deleted. To ask who is signed in, use `currentProfile`. */
export async function findOwnProfile(db: Db, userId: string) {
  const row = check(await db.from('profiles')
    .select(`${PERSON}, bio, preferred_languages, show_shelves, show_progress, show_clubs`)
    .eq('id', userId).maybeSingle())
  if (!row) return null
  return {
    ...toPerson(row),
    bio: row.bio,
    preferredLanguages: row.preferred_languages,
    showShelves: row.show_shelves,
    showProgress: row.show_progress,
    showClubs: row.show_clubs,
  }
}

export type OwnProfile = NonNullable<Awaited<ReturnType<typeof findOwnProfile>>>

export const findPerson = cache(async (db: Db, id: string) =>
  check(await db.from('profiles').select(`${PERSON}, bio, preferred_languages`).eq('id', id).maybeSingle()))

/** A profile exactly as any visitor sees it, including its owner. Null when there is no such person. */
export async function getPublicProfile(db: Db, profileId: string) {
  const row = await findPerson(db, profileId)
  if (!row) return null

  const [hosted, joinedIds, shelf] = await Promise.all([
    db.from('clubs').select(CLUB_CARD).eq('host_id', profileId).order('created_at', { ascending: false }).then(unwrap),
    db.rpc('profile_clubs', { p_profile: profileId }).then(unwrap),
    db.rpc('profile_shelf', { p_profile: profileId }).then(unwrap),
  ])
  const [joined, books] = await Promise.all([
    joinedIds.length ? db.from('clubs').select(CLUB_CARD).in('id', joinedIds.map((c) => c.club_id)).then(unwrap) : [],
    shelf.length ? db.from('books').select(BOOK_CARD).in('id', shelf.map((s) => s.book_id)).then(unwrap) : [],
  ])
  const bookById = new Map(books.map((b) => [b.id, b]))
  return {
    ...toPerson(row),
    bio: row.bio,
    preferredLanguages: row.preferred_languages,
    hostedClubs: hosted,
    joinedClubs: joined,
    shelf: shelf.flatMap((s) => {
      const book = bookById.get(s.book_id)
      return book
        ? [{ book, status: s.status, sectionPosition: s.section_position as number | null, sectionCount: s.section_count as number | null }]
        : []
    }),
  }
}

export const COVER = 'language, cover_id, source, uploaded' as const
export const BOOK_CARD = `id, title_ar, title_en, author_ar, author_en, covers:book_covers(${COVER})` as const
const CLUB_CARD = `id, name, language, join_policy, archived_at, book:books(${BOOK_CARD})` as const
