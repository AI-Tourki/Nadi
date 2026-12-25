import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { deleteAccount, getDeletionPreview } from '@/server/account'
import { saveThought } from '@/server/journal'
import { ANIMAL_FARM, connect, deleteAuthUser, join, newClub, newThread, newUser, readingAt, tryReply } from './helpers'

describe('deleting an account', () => {
  it('should erase the person, keep other people\'s words, and survive an interruption', async () => {
    const [leaver, friend] = await Promise.all([newUser('Leaver'), newUser('Friend')])
    const shelf = await readingAt(leaver, ANIMAL_FARM, 2)
    await saveThought(leaver.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'mine', place: { label: 'x' } })
    const emptyClub = await newClub(leaver)
    const sharedClub = await newClub(leaver)
    const quietClub = await newClub(leaver) // someone joined and never wrote anything
    const friendsClub = await newClub(friend)
    await Promise.all([join(friend, sharedClub), join(friend, quietClub), join(leaver, friendsClub)])
    const answered = await newThread(leaver, sharedClub, 0, { body: 'Leaver words' })
    await tryReply(friend, answered, 'Friend words')
    const unanswered = await newThread(leaver, friendsClub, 0)
    const friendThread = await newThread(friend, sharedClub, 0, { body: 'Friend thread' })
    await tryReply(leaver, friendThread, 'last word')

    const preview = await getDeletionPreview(leaver.db)
    expect(Object.fromEntries(preview.map((c) => [c.club_id, [c.outcome, c.other_members]]))).toEqual({
      [emptyClub]: ['deleted', 0], [sharedClub]: ['archived', 1], [quietClub]: ['archived', 1],
    })

    // The host's auth user cannot vanish and take a living club along.
    await expect(deleteAuthUser(leaver.id)).rejects.toBeTruthy()

    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(deleteAccount(leaver.db, leaver.id, () => Promise.reject(new Error('network')))).rejects.toThrow('deletion_interrupted')
    log.mockRestore()
    await deleteAccount(leaver.db, leaver.id, deleteAuthUser)

    expect((await friend.db.from('profiles').select('id').eq('id', leaver.id)).data).toEqual([])
    expect((await connect().from('clubs').select('id, host_id, archived_at').in('id', [emptyClub, sharedClub])).data)
      .toEqual([{ id: sharedClub, host_id: null, archived_at: expect.any(String) }])
    expect((await friend.db.from('threads').select('body, author_id').eq('id', answered).single()).data).toEqual({ body: null, author_id: null })
    expect((await friend.db.from('replies').select('body').eq('thread_id', answered)).data).toEqual([{ body: 'Friend words' }])
    expect((await friend.db.from('threads').select('body').eq('id', friendThread).single()).data?.body).toBe('Friend thread')
    expect((await friend.db.from('replies').select('id').eq('thread_id', friendThread)).data).toEqual([])
    expect((await friend.db.from('threads').select('id').eq('id', unanswered)).data).toEqual([])

    // Archived: readable, closed.
    expect((await tryReply(friend, friendThread)).error?.message).toBe('not_allowed')
    expect((await (await newUser('Late')).db.rpc('join_club', { p_club: sharedClub })).error?.message).toBe('club_archived')
    expect((await friend.db.from('notifications').select('kind').eq('club_id', sharedClub).eq('kind', 'club_archived')).data).toHaveLength(1)

    // The old token is still unexpired, and opens nothing.
    expect((await leaver.db.from('journal_entries').select('*')).data).toEqual([])
    expect((await leaver.db.rpc('join_club', { p_club: friendsClub })).error?.message).toBe('not_signed_in')
    expect((await connect().auth.signInWithPassword({ email: leaver.email, password: leaver.password })).error?.code).toBe('invalid_credentials')
  })
})
