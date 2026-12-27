import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { saveThought } from '@/server/journal'
import { ANIMAL_FARM, clubSection, connect, join, newClub, newThread, newUser, readingAt, tryReply, type TestUser } from './helpers'

/**
 * One row of every private kind exists, all between an owner, a club host and a member. Then someone unconnected
 * asks for each table directly. A new table belongs in one of these lists.
 */
const ownerOnly = ['shelf_entries', 'journal_entries', 'club_progress', 'shared_entries', 'notifications', 'reports', 'club_members', 'replies', 'club_visits'] as const
const everyTable = [...ownerOnly, 'threads', 'profiles', 'books', 'book_sections', 'clubs', 'club_sections', 'book_covers'] as const

describe('direct requests by someone unconnected', () => {
  let owner: TestUser, stranger: TestUser
  beforeAll(async () => {
    const [a, b, host] = await Promise.all([newUser('Owner'), newUser('Stranger'), newUser('Host')])
    owner = a
    stranger = b
    const club = await newClub(host)
    await join(owner, club)
    const shelf = await readingAt(owner, ANIMAL_FARM, 1)
    const note = await saveThought(owner.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'x', place: { label: 'x' } })
    await owner.db.from('club_progress').insert({ club_id: club, club_section_id: await clubSection(club, 1) })
    const shared = await owner.db.rpc('share_entry', { p_client_id: randomUUID(), p_entry: note.id, p_club: club, p_section: await clubSection(club, 1), p_title: 'x', p_body: 'x' })
    await tryReply(owner, await newThread(host, club, 0))
    await tryReply(host, shared.data as string)
    await owner.db.rpc('record_club_visit', { p_club: club })
    await owner.db.rpc('report_post', { p_thread: shared.data as string, p_reason: 'other' })
  })

  // Threads are covered in membership.test.ts: other people's public ones are meant to be visible here.
  it.each(ownerOnly)('should return no %s', async (table) => {
    // The rows are really there: their owner can read them.
    expect((await owner.db.from(table).select('*')).data?.length).toBeGreaterThan(0)
    expect((await stranger.db.from(table).select('*')).data).toEqual([])
    expect((await connect().from(table).select('*')).error?.code).toBe('42501')
  })

  it.each(everyTable)('should let a guest write nothing to %s', async (table) => {
    const db = connect()
    const filter = table === 'club_members' || table === 'club_progress' || table === 'club_visits' ? 'club_id' : table === 'shared_entries' ? 'thread_id' : table === 'book_covers' ? 'book_id' : 'id'
    expect((await db.from(table).insert({} as never)).error?.code).toBe('42501')
    expect((await db.from(table).delete().eq(filter as never, randomUUID() as never)).error?.code).toBe('42501')
  })

  it.each([
    'create_book', 'set_book_sections', 'book_sections_open', 'similar_books', 'create_club', 'add_club_section', 'join_club', 'leave_club', 'manage_member',
    'create_thread', 'share_entry', 'create_reply', 'pin_thread', 'remove_own_post', 'report_post', 'resolve_report', 'remove_from_shelf',
    'account_deletion_preview', 'prepare_account_deletion', 'record_club_visit',
    'removed_covers', 'start_cover_search', 'set_book_cover', 'undo_book_cover', 'saved_cover_search', 'save_cover_search',
  ])('should let a guest call %s only to be refused', async (name) => {
    const id = randomUUID()
    const args: Record<string, object> = {
      create_book: { p_client_id: id, p_title_ar: 'x', p_title_en: 'x', p_author_ar: 'x', p_author_en: 'x' },
      set_book_sections: { p_book: id, p_sections: [] }, book_sections_open: { p_book: id }, similar_books: { p_title_ar: 'x', p_title_en: 'x' },
      create_club: { p_client_id: id, p_book: id, p_name: 'x', p_language: 'ar', p_description: '', p_rules: 'x', p_join_policy: 'open', p_start_policy: 'members', p_reply_policy: 'members' },
      add_club_section: { p_club: id, p_after: id, p_label_ar: 'x', p_label_en: 'x' },
      join_club: { p_club: id }, leave_club: { p_club: id }, manage_member: { p_club: id, p_user: id, p_action: 'approve' },
      create_thread: { p_client_id: id, p_club: id, p_section: id, p_title: 'x', p_body: 'x' },
      share_entry: { p_client_id: id, p_entry: id, p_club: id, p_section: id, p_title: 'x', p_body: 'x' },
      create_reply: { p_client_id: id, p_thread: id, p_body: 'x' }, pin_thread: { p_thread: id, p_pinned: true },
      remove_own_post: { p_thread: id }, report_post: { p_thread: id, p_reason: 'other' }, resolve_report: { p_report: id, p_resolution: 'kept' },
      remove_from_shelf: { p_shelf_entry: id }, record_club_visit: { p_club: id },
      removed_covers: { p_book: id }, start_cover_search: { p_book: id },
      undo_book_cover: { p_book: id, p_language: 'ar' }, saved_cover_search: { p_book: id, p_language: 'ar' }, save_cover_search: { p_book: id, p_language: 'ar', p_found: [] }, set_book_cover: { p_book: id, p_language: 'ar', p_cover_id: 1, p_source: 'books/OL1M' },
    }
    expect((await connect().rpc(name as never, args[name] as never)).error).toMatchObject({ code: '42501' })
  })

  it('should not expose the private schema', async () => {
    expect((await stranger.db.schema('private' as 'public').from('rate_events' as 'books').select('*')).error).not.toBeNull()
    expect((await stranger.db.rpc('normalize_search' as never, { p_text: 'x' } as never)).error).not.toBeNull()
  })

  it('should let nobody mark, read or redirect another person\'s activity', async () => {
    const { data } = await owner.db.from('notifications').select('id')
    const id = data?.[0]?.id ?? ''
    expect((await stranger.db.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id).select('id')).data).toEqual([])
    expect((await owner.db.from('notifications').update({ user_id: stranger.id } as never).eq('id', id)).error?.code).toBe('42501')
  })
})
