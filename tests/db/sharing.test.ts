import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { unwrap } from '@/lib/result'
import { getActivity } from '@/server/activity'
import { getShareTargets } from '@/server/clubs'
import { listJournal, saveThought, updateThought } from '@/server/journal'
import { getThread } from '@/server/threads'
import { ANIMAL_FARM, bookSection, clubSection, join, LORD_OF_THE_RINGS, newClub, newUser, readingAt, tryReply, type TestUser } from './helpers'

describe('sharing a copy of a private thought', () => {
  let reader: TestUser, other: TestUser, host: TestUser
  let club: string, shelfId: string, noteId: string, threadId: string, section: string
  const share = (user: TestUser, clubId: string, clientId = randomUUID(), body = 'Shared words') =>
    user.db.rpc('share_entry', { p_client_id: clientId, p_entry: noteId, p_club: clubId, p_section: section, p_title: 'On the pigs', p_body: body })

  beforeAll(async () => {
    ;[reader, other, host] = await Promise.all([newUser('Reader'), newUser('Other'), newUser('Host')])
    club = await newClub(host)
    await Promise.all([join(reader, club), join(other, club)])
    shelfId = (await readingAt(reader, ANIMAL_FARM, 2)).id
    noteId = (await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelfId, body: 'Private words', place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })).id
    section = await clubSection(club, 2)
    const clientId = randomUUID()
    const [first, retry] = await Promise.all([share(reader, club, clientId), share(reader, club, clientId)])
    threadId = unwrap(first)
    expect(retry.data).toBe(threadId)
  })

  it('should offer the exact matching section and only clubs for this book', async () => {
    await join(reader, await newClub(host, { book: LORD_OF_THE_RINGS }))
    const targets = await getShareTargets(reader.db, reader.id, ANIMAL_FARM)
    expect(targets.map((t) => t.club.id)).toEqual([club])
    expect(targets[0]?.sections.find((s) => s.bookSectionId)?.id).toBeDefined()
    expect(targets[0]?.sections.find((s) => s.position === 2)?.bookSectionId).toBe(await bookSection(ANIMAL_FARM, 2))
  })

  it('should leave the copy unchanged when the private original is edited', async () => {
    await updateThought(reader.db, { entryId: noteId, body: 'New private words' })
    const seen = await other.db.from('threads').select('body').eq('id', threadId).single()
    expect(seen.data?.body).toBe('Shared words')
  })

  it('should tell only the author that the post came from a note', async () => {
    expect((await other.db.from('shared_entries').select('*')).data).toEqual([])
    expect((await host.db.from('shared_entries').select('*')).data).toEqual([])
    expect(await getThread(host.db, club, threadId, host.reader, true)).toMatchObject({ state: 'open', fromJournalEntryId: null })
    expect(await getThread(reader.db, club, threadId, reader.reader)).toMatchObject({ state: 'open', fromJournalEntryId: noteId })
    expect((await listJournal(reader.db, shelfId))[0]?.copies[0]?.thread.club.id).toBe(club)
  })

  it('should bring a reply back to the author, to read later', async () => {
    expect((await tryReply(other, threadId, 'I reached it weeks later.')).error).toBeNull()
    const [notice] = await getActivity(reader.db, reader.reader)
    expect(notice).toMatchObject({ kind: 'reply', threadId, read: false })
    expect(JSON.stringify(notice)).not.toContain('weeks later')
    expect(await getThread(reader.db, club, threadId, reader.reader)).toMatchObject({ replies: [{ body: 'I reached it weeks later.' }] })
  })

  it('should refuse someone else\'s note, another book\'s club, and a club the reader is not in', async () => {
    expect((await share(other, club)).error?.message).toBe('not_found')
    expect((await share(reader, await newClub(host, { book: LORD_OF_THE_RINGS }))).error?.message).toBe('different_book')
    expect((await share(reader, await newClub(host))).error?.message).toBe('not_allowed')
  })

  it('should let the author remove the copy, even after leaving, and keep the note', async () => {
    await reader.db.rpc('leave_club', { p_club: club })
    expect((await other.db.rpc('remove_own_post', { p_thread: threadId })).error?.message).toBe('not_allowed')
    expect((await reader.db.rpc('remove_own_post', { p_thread: threadId })).error).toBeNull()
    // Someone else replied, so a wordless, nameless placeholder holds their reply.
    const left = await other.db.from('threads').select('title, body, author_id, removed_by').eq('id', threadId).single()
    expect(left.data).toEqual({ title: null, body: null, author_id: null, removed_by: 'author' })
    expect((await other.db.from('replies').select('body').eq('thread_id', threadId)).data).toHaveLength(1)
    expect((await listJournal(reader.db, shelfId))[0]).toMatchObject({ body: 'New private words', copies: [] })
  })
})
