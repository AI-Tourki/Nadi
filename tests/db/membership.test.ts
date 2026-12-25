import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { getClubAccess, getHostPage } from '@/server/clubs'
import { getThread } from '@/server/threads'
import { ANIMAL_FARM, clubSection, connect, join, manage, newClub, newThread, newUser, tryReply, tryThread, type TestUser } from './helpers'

describe('an approval club where selected members post', () => {
  let host: TestUser, reader: TestUser, outsider: TestUser
  let club: string, section: string, thread: string
  const code = async (attempt: PromiseLike<{ error: { message: string } | null }>) => (await attempt).error?.message ?? 'allowed'

  beforeAll(async () => {
    ;[host, reader, outsider] = await Promise.all([newUser('Host'), newUser('Reader'), newUser('Outsider')])
    club = await newClub(host, { join: 'approval', start: 'selected', reply: 'selected' })
    section = await clubSection(club, 0)
    thread = await newThread(host, club, 0, { title: 'Members only', body: 'Restricted words' })
  })

  it('should hold a request as pending, however often it is sent', async () => {
    expect(await Promise.all([join(reader, club), join(reader, club)])).toEqual(['pending', 'pending'])
    const page = await getHostPage(host.db, club, host.reader)
    expect(page?.requests.map((r) => r.id)).toEqual([reader.id])
  })

  it('should keep restricted posts from pending people, non-members and guests who ask directly', async () => {
    for (const db of [reader.db, outsider.db, connect()]) {
      expect((await db.from('threads').select('id, title, body').eq('club_id', club)).data).toEqual([])
    }
    expect(await getThread(outsider.db, club, thread, outsider.reader, true)).toMatchObject({ state: 'unavailable' })
    expect((await outsider.db.from('replies').select('*').eq('thread_id', thread)).data).toEqual([])
    expect((await connect().from('replies').select('*')).error?.code).toBe('42501')
  })

  it('should stop a pending person from posting, or approving or promoting themselves', async () => {
    expect(await code(tryThread(reader, club, section))).toBe('not_allowed')
    expect(await code(tryReply(reader, thread))).toBe('not_allowed')
    for (const action of ['approve', 'select']) expect(await code(manage(reader, club, reader, action))).toBe('not_allowed')
    expect((await reader.db.from('club_members').update({ status: 'approved' } as never).eq('club_id', club)).error?.code).toBe('42501')
    expect((await reader.db.from('club_members').insert({ club_id: club, user_id: reader.id, status: 'approved' } as never)).error?.code).toBe('42501')
    expect((await reader.db.from('clubs').update({ host_id: reader.id } as never).eq('id', club)).error?.code).toBe('42501')
    expect((await reader.db.from('clubs').update({ join_policy: 'open' }).eq('id', club).select('id')).data).toEqual([])
  })

  it('should let an approved member read at once, but not post while read-only', async () => {
    expect((await manage(host, club, reader, 'approve')).error).toBeNull()
    expect((await reader.db.from('threads').select('body').eq('id', thread).single()).data?.body).toBe('Restricted words')
    expect(await getClubAccess(reader.db, club, reader.id)).toMatchObject({ membership: 'approved', canStart: false, canReply: false })
    expect(await code(tryThread(reader, club, section))).toBe('not_allowed')
    expect(await code(tryReply(reader, thread))).toBe('not_allowed')
    const direct = { club_id: club, club_section_id: section, author_id: reader.id, body: 'x', client_id: randomUUID() }
    expect((await reader.db.from('threads').insert(direct as never)).error?.code).toBe('42501')
    expect((await reader.db.from('replies').insert({ thread_id: thread, author_id: reader.id, body: 'x', client_id: randomUUID() } as never)).error?.code).toBe('42501')
  })

  it('should apply permission changes immediately, in both directions', async () => {
    await manage(host, club, reader, 'select')
    expect(await code(tryThread(reader, club, section))).toBe('allowed')
    await manage(host, club, reader, 'deselect')
    expect(await code(tryThread(reader, club, section))).toBe('not_allowed')
    await host.db.from('clubs').update({ reply_policy: 'members' }).eq('id', club)
    expect(await code(tryReply(reader, thread))).toBe('allowed')
    await host.db.from('clubs').update({ reply_policy: 'selected' }).eq('id', club)
    expect(await code(tryReply(reader, thread))).toBe('not_allowed')
    // Losing permission also closes editing.
    expect((await reader.db.from('replies').update({ body: 'edited' }).eq('author_id', reader.id).select('id')).data).toEqual([])
  })

  it('should not show members or their progress to anyone but themselves and the host\'s member list', async () => {
    await reader.db.from('club_progress').insert({ club_id: club, club_section_id: section })
    expect((await outsider.db.from('club_members').select('*').eq('club_id', club)).data).toEqual([])
    expect((await host.db.from('club_progress').select('*').eq('club_id', club)).data).toEqual([])
    expect((await connect().from('club_members').select('*')).error?.code).toBe('42501')
  })

  it('should give a host no power over another host\'s club', async () => {
    const elsewhere = await newClub(outsider)
    await join(reader, elsewhere)
    const theirs = await newThread(outsider, elsewhere, 0)
    expect(await code(manage(host, elsewhere, reader, 'remove'))).toBe('not_allowed')
    expect(await code(host.db.rpc('pin_thread', { p_thread: theirs, p_pinned: true }))).toBe('not_allowed')
    expect(await code(host.db.rpc('add_club_section', { p_club: elsewhere, p_after: await clubSection(elsewhere, 1), p_label_ar: 'x', p_label_en: '' }))).toBe('not_allowed')
    expect((await host.db.from('clubs').update({ name: 'Mine now' }).eq('id', elsewhere).select('id')).data).toEqual([])
    await expect(getHostPage(host.db, elsewhere, host.reader)).rejects.toThrow('not_allowed')
  })

  it('should shut out a removed member for good', async () => {
    await manage(host, club, reader, 'remove')
    expect((await reader.db.from('threads').select('id').eq('id', thread)).data).toEqual([])
    await reader.db.rpc('leave_club', { p_club: club })
    await host.db.from('clubs').update({ join_policy: 'open' }).eq('id', club)
    expect(await code(reader.db.rpc('join_club', { p_club: club }))).toBe('membership_removed')
  })
})

describe('creating a club', () => {
  it('should create one club when the form is submitted twice', async () => {
    const host = await newUser('Host')
    const input = {
      p_client_id: randomUUID(), p_book: ANIMAL_FARM, p_name: 'Once', p_language: 'en', p_description: '', p_rules: 'x',
      p_join_policy: 'open', p_start_policy: 'members', p_reply_policy: 'members',
    }
    const [a, b] = await Promise.all([host.db.rpc('create_club', input), host.db.rpc('create_club', input)])
    expect(a.data).toBe(b.data)
    expect((await host.db.from('clubs').select('id').eq('host_id', host.id)).data).toHaveLength(1)
    // The host already belongs; joining does not add a second, weaker membership.
    expect(await join(host, a.data as string)).toBe('approved')
    expect((await host.db.from('club_members').select('user_id')).data).toEqual([])
  })

  it('should accept the host\'s own stops, map the exact ones, and slot in a new one', async () => {
    const host = await newUser('Host')
    const { data: match } = await connect().from('book_sections').select('id').eq('book_id', ANIMAL_FARM).eq('position', 5).single()
    const created = await host.db.rpc('create_club', {
      p_client_id: randomUUID(), p_book: ANIMAL_FARM, p_name: 'Halves', p_language: 'en', p_description: '', p_rules: 'x',
      p_join_policy: 'open', p_start_policy: 'members', p_reply_policy: 'members',
      p_sections: [{ label_en: 'First half', book_section_id: match?.id ?? null }, { label_en: 'The end' }],
    })
    const club = created.data as string
    await host.db.rpc('add_club_section', { p_club: club, p_after: await clubSection(club, 1), p_label_ar: '', p_label_en: 'A pause' })
    const { data } = await connect().from('club_sections').select('position, label_en, book_section_id').eq('club_id', club).order('position')
    expect(data?.map((s) => s.label_en)).toEqual(['Before you start', 'First half', 'A pause', 'The end'])
    expect(data?.[1]?.book_section_id).toBe(match?.id)
  })
})
