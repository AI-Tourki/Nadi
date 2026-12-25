import { beforeAll, describe, expect, it } from 'vitest'
import { getActivity } from '@/server/activity'
import { getHostPage, getReportedPost } from '@/server/clubs'
import { clubSection, connect, join, newClub, newThread, newUser, tryReply, type TestUser } from './helpers'

describe('reports and moderation', () => {
  let host: TestUser, author: TestUser, member: TestUser, outsider: TestUser
  let club: string
  beforeAll(async () => {
    ;[host, author, member, outsider] = await Promise.all(['Host', 'Author', 'Member', 'Outsider'].map(newUser)) as [TestUser, TestUser, TestUser, TestUser]
    club = await newClub(host)
    await Promise.all([join(author, club), join(member, club)])
  })
  const report = (user: TestUser, thread: string, reason = 'spoiler', reply?: string) =>
    user.db.rpc('report_post', { p_thread: thread, p_reason: reason, p_details: 'please look', ...(reply && { p_reply: reply }) })
  const openReport = async (thread: string) =>
    (await getHostPage(host.db, club, host.reader))?.reports.find((r) => r.threadId === thread)
  const resolve = (user: TestUser, id: string, resolution: string, section?: string) =>
    user.db.rpc('resolve_report', { p_report: id, p_resolution: resolution, ...(section && { p_section: section }) })

  it('should show a report to its sender and the host only, once per person', async () => {
    const thread = await newThread(author, club, 1)
    await report(member, thread)
    await report(member, thread)
    expect((await host.db.from('reports').select('id').eq('thread_id', thread)).data).toHaveLength(1)
    expect((await member.db.from('reports').select('id').eq('thread_id', thread)).data).toHaveLength(1)
    for (const person of [author, outsider]) expect((await person.db.from('reports').select('id')).data).toEqual([])
    expect((await connect().from('reports').select('id')).error?.code).toBe('42501')
    expect(await openReport(thread)).toMatchObject({ reason: 'spoiler', reporter: { name: 'Member' }, beyondPlace: true })
  })

  it('should not let a non-member report, and so probe, a members-only post', async () => {
    expect((await report(outsider, await newThread(author, club, 0))).error?.message).toBe('not_found')
  })

  it('should let only this club\'s host resolve a report', async () => {
    const thread = await newThread(author, club, 0)
    await report(member, thread)
    const id = (await openReport(thread))?.id ?? ''
    await newClub(outsider) // a host, but of another club
    for (const person of [author, member, outsider]) expect((await resolve(person, id, 'removed')).error?.message).toBe('not_allowed')
    expect((await member.db.from('reports').update({ resolution: 'kept' } as never).eq('id', id)).error?.code).toBe('42501')
    expect((await resolve(host, id, 'kept')).error).toBeNull()
    expect((await author.db.from('threads').select('body').eq('id', thread).single()).data?.body).toBe('A post')
    expect((await getActivity(member.db, member.reader))[0]?.kind).toBe('report_resolved')
  })

  it('should move a mis-tagged spoiler later, never earlier', async () => {
    const thread = await newThread(author, club, 2)
    await report(member, thread)
    const id = (await openReport(thread))?.id ?? ''
    expect((await resolve(host, id, 'moved', await clubSection(club, 1))).error?.message).toBe('invalid_section')
    expect((await resolve(host, id, 'moved', await clubSection(await newClub(host), 5))).error?.message).toBe('invalid_section')
    expect((await resolve(host, id, 'moved', await clubSection(club, 5))).error).toBeNull()
    expect((await host.db.from('threads').select('club_section_id').eq('id', thread).single()).data?.club_section_id).toBe(await clubSection(club, 5))
    expect((await getActivity(author.db, author.reader))[0]?.kind).toBe('post_moved')
  })

  it('should erase a removed reply and keep everyone else\'s', async () => {
    const thread = await newThread(host, club, 0)
    const bad = (await tryReply(author, thread, 'nasty')).data as string
    await tryReply(member, thread, 'kind')
    await report(member, thread, 'inappropriate', bad)
    const id = (await openReport(thread))?.id ?? ''
    expect(await getReportedPost(host.db, host.reader, id, false)).toMatchObject({ body: 'nasty', author: { name: 'Author' } })
    await resolve(host, id, 'removed')
    const { data } = await member.db.from('replies').select('body, author_id, removed_by').eq('thread_id', thread).order('created_at')
    expect(data).toMatchObject([{ body: null, author_id: null, removed_by: 'host' }, { body: 'kind' }])
    expect((await tryReply(author, thread, 'again')).error).toBeNull()
  })

  it('should hold back reported text beyond the host\'s own place until asked', async () => {
    const thread = await newThread(author, club, 7, { body: 'The ending' })
    await report(member, thread)
    const id = (await openReport(thread))?.id ?? ''
    expect(await getReportedPost(host.db, host.reader, id, false)).toBeNull()
    expect(await getReportedPost(host.db, host.reader, id, true)).toMatchObject({ body: 'The ending' })
  })

  it('should pin for the host only', async () => {
    const thread = await newThread(author, club, 0)
    expect((await author.db.rpc('pin_thread', { p_thread: thread, p_pinned: true })).error?.message).toBe('not_allowed')
    expect((await host.db.rpc('pin_thread', { p_thread: thread, p_pinned: true })).error).toBeNull()
  })
})
