import 'server-only'
import { check, unwrap } from '@/lib/result'
import { isReached, sectionView } from '@/lib/spoilers'
import type { Db } from '@/lib/supabase/server'
import { getClubAccess } from './clubs'
import { PERSON, toPerson } from './people'
import { loadPlaces } from './places'
import type { Reader } from './reader'

/**
 * A direct link to a discussion. Access first, then spoilers:
 * - unavailable: no such thread here, or members only. The two are deliberately indistinguishable.
 * - gated: the reader may read it but has not reached its section. Carries the section and nothing else.
 */
export async function getThread(db: Db, clubId: string, threadId: string, reader: Reader, reveal = false) {
  const access = await getClubAccess(db, clubId, reader.userId)
  if (!access) return null
  const head = check(await db.from('threads').select('club_section_id, author_id').eq('id', threadId).eq('club_id', clubId).maybeSingle())
  if (!head) return { ...access, state: 'unavailable' as const }

  const { sections, place } = (await loadPlaces(db, reader, [clubId])).get(clubId) ?? { sections: [], place: null }
  const section = sections.find((s) => s.id === head.club_section_id)
  // Someone who wrote about a section has been there, whatever their saved place says.
  const reached = section !== undefined && (isReached(section.position, place) || (reader.userId !== null && head.author_id === reader.userId))
  const base = { ...access, place, section: section ? sectionView(section, place) : null, sections: sections.map((s) => sectionView(s, place)) }
  if (!reached && !reveal) return { ...base, state: 'gated' as const }

  const readsReplies = access.membership === 'host' || access.membership === 'approved'
  const [thread, replies, source] = await Promise.all([
    db.from('threads').select(`id, title, body, visibility, pinned_at, created_at, edited_at, removed_by, author:profiles!threads_author_id_fkey(${PERSON})`)
      .eq('id', threadId).maybeSingle().then(unwrap),
    readsReplies
      ? db.from('replies').select(`id, body, created_at, edited_at, removed_by, author:profiles!replies_author_id_fkey(${PERSON})`)
          .eq('thread_id', threadId).order('created_at').order('id').limit(500).then(unwrap)
      : null,
    reader.userId ? db.from('shared_entries').select('journal_entry_id').eq('thread_id', threadId).maybeSingle().then(check) : null,
  ])
  return {
    ...base,
    state: 'open' as const,
    revealed: !reached,
    thread: { ...thread, author: thread.author && toPerson(thread.author) },
    /** Null when replies are for members and this reader is not one. */
    replies: replies && replies.map((r) => ({ ...r, author: r.author && toPerson(r.author) })),
    /** Set only for the author, and only when the post began as a private thought. */
    fromJournalEntryId: source?.journal_entry_id ?? null,
  }
}
