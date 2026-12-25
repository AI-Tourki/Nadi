import 'server-only'
import { unwrap } from '@/lib/result'
import { isReached, sectionView } from '@/lib/spoilers'
import type { Db } from '@/lib/supabase/server'
import { PERSON, toPerson } from './people'
import { loadPlaces } from './places'
import type { Reader } from './reader'

/** Newest first. Says what happened and in which section, never a title, an excerpt or who wrote it. */
export async function getActivity(db: Db, reader: Reader, limit = 50) {
  if (!reader.userId) return []
  const rows = unwrap(await db.from('notifications')
    .select(`id, kind, club_id, thread_id, read_at, created_at, club:clubs(id, name), thread:threads(club_section_id),
      actor:profiles!notifications_actor_id_fkey(${PERSON})`)
    .eq('user_id', reader.userId).order('created_at', { ascending: false }).order('id').limit(limit))
  const places = await loadPlaces(db, reader, rows.filter((r) => r.thread).map((r) => r.club_id))
  return rows.map((r) => {
    const { sections, place } = places.get(r.club_id) ?? { sections: [], place: null }
    const section = sections.find((s) => s.id === r.thread?.club_section_id)
    return {
      id: r.id,
      kind: r.kind,
      club: r.club,
      threadId: r.thread ? r.thread_id : null, // null once the reader can no longer open it
      section: section ? sectionView(section, place) : null,
      beyondPlace: section ? !isReached(section.position, place) : false,
      person: r.actor && toPerson(r.actor),
      read: r.read_at !== null,
      createdAt: r.created_at,
    }
  })
}

export async function countUnread(db: Db, userId: string): Promise<number> {
  const { count, error } = await db.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).is('read_at', null)
  // A badge is not worth failing the page for.
  if (error) console.error('Could not count unread activity', error.message)
  return count ?? 0
}
