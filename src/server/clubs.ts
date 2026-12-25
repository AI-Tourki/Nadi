import 'server-only'
import { cache } from 'react'
import { AppError, check, unwrap } from '@/lib/result'
import { isReached, sectionView } from '@/lib/spoilers'
import type { Db } from '@/lib/supabase/server'
import { BOOK_CARD, PERSON, toPerson, type Person } from './people'
import { loadPlaces } from './places'
import type { Reader } from './reader'

const CLUB = `id, name, description, rules, language, join_policy, start_policy, reply_policy, archived_at, created_at,
  book:books!inner(${BOOK_CARD}), host:profiles!clubs_host_id_fkey(${PERSON})` as const

export async function searchClubs(db: Db, filter: { query?: string; language?: 'ar' | 'en'; bookId?: string; offset?: number }) {
  const found = unwrap(await db.rpc('search_clubs', {
    p_query: filter.query, p_language: filter.language, p_book: filter.bookId, p_offset: filter.offset,
  }))
  const ids = found.map((c) => c.id)
  if (!ids.length) return []
  const [clubs, counts] = await Promise.all([
    db.from('clubs').select(CLUB).in('id', ids).then(unwrap),
    memberCounts(db, ids),
  ])
  return ids.flatMap((id) => {
    const club = clubs.find((c) => c.id === id)
    return club ? [{ ...club, host: club.host && toPerson(club.host), memberCount: counts.get(id) ?? 0 }] : []
  })
}

async function memberCounts(db: Db, ids: string[]) {
  const rows = unwrap(await db.rpc('club_member_counts', { p_clubs: ids }))
  return new Map(rows.map((r) => [r.club_id, r.members]))
}

export type Membership = 'guest' | 'none' | 'pending' | 'approved' | 'removed' | 'host'

/** Facts about a club and what this reader may do in it. The database enforces the same rules on every write. */
export const getClubAccess = cache(async (db: Db, clubId: string, userId: string | null) => {
  const club = check(await db.from('clubs').select(CLUB).eq('id', clubId).maybeSingle())
  if (!club) return null
  const row = userId
    ? check(await db.from('club_members').select('status, is_selected').eq('club_id', clubId).eq('user_id', userId).maybeSingle())
    : null
  const membership: Membership = !userId ? 'guest'
    : club.host?.id === userId ? 'host'
    : (row?.status as 'pending' | 'approved' | 'removed' | undefined) ?? 'none'
  const mayPost = (policy: string) => !club.archived_at
    && (membership === 'host' || (membership === 'approved' && (policy === 'members' || row?.is_selected === true)))
  return {
    club: { ...club, host: club.host && toPerson(club.host) },
    membership,
    canStart: mayPost(club.start_policy),
    canReply: mayPost(club.reply_policy),
  }
})

export type ThreadSummary = {
  id: string
  sectionId: string
  title: string | null
  excerpt: string | null
  author: Person | null
  visibility: string
  pinned: boolean
  removedBy: string | null
  /** Null for people who may not read replies. */
  replyCount: number | null
  createdAt: string
}

/**
 * The club page. Threads are fetched only for sections the reader has reached, plus one they chose to reveal,
 * so nothing about a later discussion, not even that it exists, leaves the database.
 */
export async function getClubPage(db: Db, clubId: string, reader: Reader, options: { revealSectionId?: string; limit?: number } = {}) {
  const access = await getClubAccess(db, clubId, reader.userId)
  if (!access) return null
  const { sections, place } = (await loadPlaces(db, reader, [clubId])).get(clubId) ?? { sections: [], place: null }
  const open = sections.filter((s) => isReached(s.position, place) || s.id === options.revealSectionId).map((s) => s.id)
  const [threads, counts] = await Promise.all([
    listThreads(db, clubId, open, reader.userId, access.membership === 'host' || access.membership === 'approved', options.limit ?? 50),
    memberCounts(db, [clubId]),
  ])
  return {
    ...access,
    memberCount: counts.get(clubId) ?? 0,
    place,
    sections: sections.map((s) => sectionView(s, place)),
    threads,
  }
}

async function listThreads(db: Db, clubId: string, sectionIds: string[], userId: string | null, readsReplies: boolean, limit: number): Promise<ThreadSummary[]> {
  const rows = unwrap(await db.from('threads')
    .select(`id, club_section_id, title, body, visibility, pinned_at, removed_by, created_at, author:profiles!threads_author_id_fkey(${PERSON})`)
    .eq('club_id', clubId)
    // Ids from our own tables and a verified token, never from the request. A person's own posts always show.
    .or(`club_section_id.in.(${sectionIds.join(',')})${userId ? `,author_id.eq.${userId}` : ''}`)
    .order('pinned_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(limit))
  // Separate query: guests have no access to the replies table at all.
  const replies = readsReplies && rows.length
    ? unwrap(await db.from('threads').select('id, replies(count)').in('id', rows.map((r) => r.id)).is('replies.removed_at', null))
    : []
  const countById = new Map(replies.map((r) => [r.id, r.replies[0]?.count ?? 0]))
  return rows.map((r) => ({
    id: r.id,
    sectionId: r.club_section_id,
    title: r.title,
    excerpt: r.body && r.body.length > 240 ? `${r.body.slice(0, 240).trimEnd()}…` : r.body,
    author: r.author && toPerson(r.author),
    visibility: r.visibility,
    pinned: r.pinned_at !== null,
    removedBy: r.removed_by,
    replyCount: readsReplies ? countById.get(r.id) ?? 0 : null,
    createdAt: r.created_at,
  }))
}

/** Clubs of one book where the reader may start a discussion, for the share page. */
export async function getShareTargets(db: Db, userId: string, bookId: string) {
  const [hosted, joined] = await Promise.all([
    db.from('clubs').select('id').eq('host_id', userId).eq('book_id', bookId).then(unwrap),
    db.from('club_members').select('club_id, clubs!inner(book_id)').eq('user_id', userId).eq('status', 'approved')
      .eq('clubs.book_id', bookId).then(unwrap),
  ])
  const ids = [...hosted.map((c) => c.id), ...joined.map((m) => m.club_id)]
  const [access, places] = await Promise.all([
    Promise.all(ids.map((id) => getClubAccess(db, id, userId))),
    loadPlaces(db, { userId, guestPlaces: {} }, ids),
  ])
  return access.flatMap((a) => {
    const place = a && places.get(a.club.id)
    if (!a?.canStart || !place) return []
    return [{
      club: a.club,
      sections: place.sections.map((s) => ({ ...sectionView(s, place.place), bookSectionId: s.book_section_id })),
    }]
  })
}

/** Everything the host page needs. Refuses anyone else, though the queries would return them nothing anyway. */
export async function getHostPage(db: Db, clubId: string, reader: Reader) {
  const access = await getClubAccess(db, clubId, reader.userId)
  if (!access) return null
  if (access.membership !== 'host') throw new AppError('not_allowed')
  const [members, reports, places] = await Promise.all([
    db.from('club_members').select(`status, is_selected, created_at, person:profiles!club_members_user_id_fkey(${PERSON})`)
      .eq('club_id', clubId).order('created_at').then(unwrap),
    db.from('reports').select(`id, reason, details, created_at, thread_id, reply_id, reporter:profiles!reports_reporter_id_fkey(${PERSON}),
      thread:threads(club_section_id)`).eq('club_id', clubId).is('resolved_at', null).order('created_at').then(unwrap),
    loadPlaces(db, reader, [clubId]),
  ])
  const { sections, place } = places.get(clubId) ?? { sections: [], place: null }
  const people = members.map((m) => ({ ...toPerson(m.person), status: m.status, isSelected: m.is_selected }))
  return {
    club: access.club,
    requests: people.filter((p) => p.status === 'pending'),
    members: people.filter((p) => p.status === 'approved'),
    removed: people.filter((p) => p.status === 'removed'),
    sections: sections.map((s) => sectionView(s, place)),
    // Hosts read too. Post text is not included here; getReportedPost returns it when asked.
    reports: reports.map((r) => ({
      id: r.id, reason: r.reason, details: r.details, createdAt: r.created_at,
      threadId: r.thread_id, replyId: r.reply_id,
      reporter: r.reporter && toPerson(r.reporter),
      sectionId: r.thread.club_section_id,
      beyondPlace: !isReached(sections.find((s) => s.id === r.thread.club_section_id)?.position ?? Infinity, place),
    })),
  }
}

/** The reported text. Null when it is beyond the host's own place and they have not asked to see it. */
export async function getReportedPost(db: Db, reader: Reader, reportId: string, reveal: boolean) {
  const report = unwrap(await db.from('reports').select('club_id, thread_id, reply_id, thread:threads(club_section_id)').eq('id', reportId).maybeSingle())
  const { sections, place } = (await loadPlaces(db, reader, [report.club_id])).get(report.club_id) ?? { sections: [], place: null }
  const position = sections.find((s) => s.id === report.thread.club_section_id)?.position ?? Infinity
  if (!reveal && !isReached(position, place)) return null
  const row = report.reply_id
    ? { title: null, ...unwrap(await db.from('replies').select(`body, author:profiles!replies_author_id_fkey(${PERSON})`).eq('id', report.reply_id).maybeSingle()) }
    : unwrap(await db.from('threads').select(`title, body, author:profiles!threads_author_id_fkey(${PERSON})`).eq('id', report.thread_id).maybeSingle())
  return { title: row.title, body: row.body, author: row.author && toPerson(row.author) }
}
