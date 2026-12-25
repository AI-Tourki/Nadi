import { beforeAll, describe, expect, it } from 'vitest'
import { getActivity } from '@/server/activity'
import { getClubPage } from '@/server/clubs'
import { setClubPlace } from '@/server/places'
import { getHome, recordVisit, setStatus } from '@/server/shelf'
import { getThread } from '@/server/threads'
import { ANIMAL_FARM, clubSection, connect, join, newClub, newThread, newUser, readingAt, tryReply, type TestUser } from './helpers'

const SECRET = 'SPOILER-WINDMILL'

describe('"new discussion up to your place" on the home page', () => {
  it('should count only other people\'s discussions, within the reader\'s place, since the last visit', async () => {
    const [host, reader] = await Promise.all([newUser('Host'), newUser('Reader')])
    const club = await newClub(host)
    await join(reader, club)
    await readingAt(reader, ANIMAL_FARM, 1)
    const hasNews = async () => (await getHome(reader.db, reader.id)).clubs.find((c) => c.id === club)?.hasNews
    await newThread(host, club, 2) // a hint that something exists later would itself be a spoiler
    await newThread(reader, club, 1)
    expect(await hasNews()).toBe(false)
    await newThread(host, club, 1)
    expect(await hasNews()).toBe(true)
    await recordVisit(reader.db, club)
    expect(await hasNews()).toBe(false)
    expect((await host.db.from('club_visits').select('*')).data).toEqual([])
  })
})

describe('a reader at Chapter 1', () => {
  let host: TestUser, reader: TestUser
  let club: string, later: string, opening: string
  beforeAll(async () => {
    ;[host, reader] = await Promise.all([newUser('Hostname'), newUser('Reader')])
    club = await newClub(host)
    await join(reader, club)
    opening = await newThread(host, club, 0, { title: 'Hello' })
    later = await newThread(host, club, 2, { title: `${SECRET} title`, body: `${SECRET} body`, visibility: 'public' })
    await tryReply(host, later, `${SECRET} reply`)
  })

  it('should start with spoiler-free sections only when the place is unknown', async () => {
    const page = await getClubPage(reader.db, club, reader.reader)
    expect(page?.place).toBeNull()
    expect(page?.threads.map((t) => t.id)).toEqual([opening])
  })

  it('should receive nothing of Chapter 2 from the club page', async () => {
    await readingAt(reader, ANIMAL_FARM, 1)
    const page = await getClubPage(reader.db, club, reader.reader)
    expect(page?.place).toBe(1)
    expect(JSON.stringify(page)).not.toContain(SECRET)
    expect(JSON.stringify(page)).not.toContain(later)
  })

  it('should receive a choice, not the content, from a direct link', async () => {
    const gated = await getThread(reader.db, club, later, reader.reader)
    expect(gated).toMatchObject({ state: 'gated', section: { position: 2 } })
    expect(gated).not.toHaveProperty('thread')
    expect(JSON.stringify(gated)).not.toContain(SECRET)
    const revealed = await getThread(reader.db, club, later, reader.reader, true)
    expect(revealed).toMatchObject({ state: 'open', revealed: true, thread: { body: `${SECRET} body` }, place: 1 })
  })

  it('should reveal one section on request without moving the reader\'s place', async () => {
    const page = await getClubPage(reader.db, club, reader.reader, { revealSectionId: await clubSection(club, 2) })
    expect(page?.threads.map((t) => t.id)).toContain(later)
    expect((await getClubPage(reader.db, club, reader.reader))?.threads.map((t) => t.id)).toEqual([opening])
  })

  it('should get activity without quotes, and marked as beyond their place', async () => {
    // Replying from beyond their place, then being answered there.
    await tryReply(reader, later, 'I peeked')
    await tryReply(host, later, `${SECRET} answer`)
    const [notice] = await getActivity(reader.db, reader.reader)
    expect(notice).toMatchObject({ kind: 'thread_reply', threadId: later, beyondPlace: true, section: { position: 2 } })
    expect(JSON.stringify(notice)).not.toContain(SECRET)
    expect(JSON.stringify(notice)).not.toContain('Hostname')
    const raw = await reader.db.from('notifications').select('*')
    expect(JSON.stringify(raw.data)).not.toContain(SECRET)
  })

  it('should see Chapter 2 on reaching it, by the club answer or by finishing', async () => {
    await setClubPlace(reader.db, reader.id, { clubId: club, sectionId: await clubSection(club, 2) })
    expect(await getThread(reader.db, club, later, reader.reader)).toMatchObject({ state: 'open', revealed: false })
    await setClubPlace(reader.db, reader.id, { clubId: club, sectionId: await clubSection(club, 1) })
    expect(await getThread(reader.db, club, later, reader.reader)).toMatchObject({ state: 'gated' })
    const shelf = await readingAt(reader, ANIMAL_FARM, 1)
    await setStatus(reader.db, { shelfEntryId: shelf.id, status: 'finished' })
    expect(await getThread(reader.db, club, later, reader.reader)).toMatchObject({ state: 'open', revealed: false })
  })

  it('should gate public previews for guests by their own answer, and never show them replies', async () => {
    const guest = (place?: string) => ({ userId: null, guestPlaces: place ? { [club]: place } : {} })
    const db = connect()
    expect(JSON.stringify(await getClubPage(db, club, guest()))).not.toContain(SECRET)
    expect(await getThread(db, club, later, guest())).toMatchObject({ state: 'gated' })
    const page = await getClubPage(db, club, guest(await clubSection(club, 2)))
    expect(page?.threads).toMatchObject([{ id: later, replyCount: null }])
    expect(await getThread(db, club, later, guest(), true)).toMatchObject({ state: 'open', replies: null })
    // Revealing spoilers is not joining: the members-only thread stays out of reach.
    expect(await getThread(db, club, opening, guest(), true)).toMatchObject({ state: 'unavailable' })
  })
})
