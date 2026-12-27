import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { getBook, searchBooks } from '@/server/books'
import { deleteEntry, getReflection, listJournal, saveReflection, saveThought, updateThought } from '@/server/journal'
import { getClubPage } from '@/server/clubs'
import { setClubPlace } from '@/server/places'
import { addToShelf, getHome, getPlace, removeFromShelf, setPlace, setStatus } from '@/server/shelf'
import { ANIMAL_FARM, bookSection, clubSection, connect, join, newClub, newThread, newUser, PRAYER_OF_ANXIETY, readingAt, signIn, type TestUser } from './helpers'

const EARLY = 'I trust the pigs so far. I wonder if I’ll change my mind.'

describe('the private journal', () => {
  let reader: TestUser, other: TestUser, host: TestUser
  let shelfId: string, noteId: string

  beforeAll(async () => {
    ;[reader, other, host] = await Promise.all([newUser('Reader'), newUser('Other'), newUser('Host')])
    // Brief 6.1: find the book, shelve it, save a Chapter 2 thought.
    const [book] = await searchBooks(reader.db, 'animal farm')
    expect(book?.id).toBe(ANIMAL_FARM)
    shelfId = (await readingAt(reader, ANIMAL_FARM, 2)).id
    noteId = (await saveThought(reader.db, {
      clientId: randomUUID(), shelfEntryId: shelfId, body: EARLY, place: { sectionId: await bookSection(ANIMAL_FARM, 2) },
    })).id
    // The host and the other reader share a club with the reader: the closest anyone else gets.
    const club = await newClub(host)
    await Promise.all([join(reader, club), join(other, club)])
  })

  it('should keep the thought and its position when the reader returns in a new session', async () => {
    const later = await signIn(reader.email, reader.password)
    const [entry] = await listJournal(later, shelfId)
    expect(entry).toMatchObject({ id: noteId, body: EARLY, section_position: 2, section_label_en: 'Chapter 2', section_label_ar: 'الفصل 2' })
    const home = await getHome(later, reader.id)
    expect(home.reading[0]).toMatchObject({ book_id: ANIMAL_FARM, thoughtCount: 1, lastThought: { body: EARLY } })
  })

  it('should return nothing to another reader or a club host who asks for it directly', async () => {
    for (const person of [other, host]) {
      expect((await person.db.from('journal_entries').select('*')).data).toEqual([])
      expect((await person.db.from('journal_entries').select('*').eq('id', noteId)).data).toEqual([])
      expect((await person.db.from('shelf_entries').select('*').eq('id', shelfId)).data).toEqual([])
      expect(await getReflection(person.db, ANIMAL_FARM)).toBeNull()
      expect((await getBook(person.db, ANIMAL_FARM, person.id))?.journal).toEqual([])
      expect((await getBook(person.db, ANIMAL_FARM, reader.id))?.journal).toEqual([])
    }
    expect((await connect().from('journal_entries').select('*')).error?.code).toBe('42501')
  })

  it('should not reach the note through an embedded relation either', async () => {
    const { data } = await host.db.from('profiles').select('id, journal_entries(body), shelf_entries(status)').eq('id', reader.id).single()
    expect(data).toMatchObject({ journal_entries: [], shelf_entries: [] })
  })

  it('should ignore another reader who tries to change, delete or write into it', async () => {
    expect((await other.db.from('journal_entries').update({ body: 'hacked' }).eq('id', noteId).select('id')).data).toEqual([])
    expect((await other.db.from('journal_entries').delete().eq('id', noteId).select('id')).data).toEqual([])
    const planted = await other.db.from('journal_entries').insert({ client_id: randomUUID(), shelf_entry_id: shelfId, body: 'planted', section_label_en: 'x' })
    expect(planted.error?.message).toBe('not_found')
    const spoofed = await other.db.from('journal_entries').insert({ client_id: randomUUID(), shelf_entry_id: shelfId, user_id: reader.id, body: 'x' })
    expect(spoofed.error?.code).toBe('42501')
    expect((await listJournal(reader.db, shelfId)).map((e) => e.body)).toEqual([EARLY])
  })
})

describe('writing thoughts', () => {
  let reader: TestUser
  let shelfId: string
  beforeAll(async () => {
    reader = await newUser('Writer')
    shelfId = (await addToShelf(reader.db, { bookId: PRAYER_OF_ANXIETY, status: 'reading' })).id
  })

  it('should save once when the same submission arrives twice', async () => {
    const input = { clientId: randomUUID(), shelfEntryId: shelfId, body: 'مرة واحدة', place: { label: 'القسم الافتتاحي' } }
    const [first, second] = await Promise.all([saveThought(reader.db, input), saveThought(reader.db, input)])
    expect(second.id).toBe(first.id)
    expect(first).toMatchObject({ section_label_ar: 'القسم الافتتاحي', section_position: null })
    await deleteEntry(reader.db, first.id)
    expect(await listJournal(reader.db, shelfId)).toEqual([])
  })

  it('should refuse a section of a different book', async () => {
    const place = { sectionId: await bookSection(ANIMAL_FARM, 2) }
    await expect(saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelfId, body: 'x', place })).rejects.toThrow('invalid_section')
    await expect(setPlace(reader.db, { shelfEntryId: shelfId, place })).rejects.toThrow('invalid_section')
  })

  it('should move an entry only when the reader changes its place', async () => {
    const shelf = await readingAt(reader, ANIMAL_FARM, 1)
    const entry = await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'a', place: { sectionId: await bookSection(ANIMAL_FARM, 1) } })
    expect(await updateThought(reader.db, { entryId: entry.id, body: 'b' })).toMatchObject({ body: 'b', section_label_en: 'Chapter 1', section_position: 1 })
    expect(await updateThought(reader.db, { entryId: entry.id, body: 'b', place: { sectionId: await bookSection(ANIMAL_FARM, 3) } }))
      .toMatchObject({ section_label_en: 'Chapter 3', section_position: 3 })
    expect(await updateThought(reader.db, { entryId: entry.id, body: 'b', place: { label: 'My edition, page one' } }))
      .toMatchObject({ section_label_en: 'My edition, page one', section_position: null, book_section_id: null })
  })

  it('should keep one shelf entry when a book is added twice, and delete its journal only when removed', async () => {
    const again = await addToShelf(reader.db, { bookId: ANIMAL_FARM, status: 'want' })
    expect(again.status).toBe('reading')
    // A plain delete must not take the notes with it.
    expect((await reader.db.from('shelf_entries').delete().eq('id', again.id)).error?.code).toBe('23503')
    await removeFromShelf(reader.db, again.id)
    expect((await reader.db.from('shelf_entries').select('id').eq('id', again.id)).data).toEqual([])
  })
})

describe('where a saved thought leaves the reader', () => {
  const setUp = async (name: string) => {
    const reader = await newUser(name)
    const shelf = await addToShelf(reader.db, { bookId: ANIMAL_FARM, status: 'reading' })
    const write = async (position: number, clientId = randomUUID()) => saveThought(reader.db, {
      clientId, shelfEntryId: shelf.id, body: `at ${position}`, place: { sectionId: await bookSection(ANIMAL_FARM, position) },
    })
    const writeAt = (label: string) => saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'x', place: { label } })
    const place = () => getPlace(reader.db, shelf.id)
    const at = async (position: number) => ({ current_section_id: await bookSection(ANIMAL_FARM, position), current_label: null })
    return { reader, shelf, write, writeAt, place, at }
  }

  it('should set the place when there was none, and move it forward but never back', async () => {
    const { write, place, at } = await setUp('Mover')
    await write(2)
    expect(await place()).toEqual(await at(2))
    await write(5)
    expect(await place()).toEqual(await at(5))
    await write(3)
    expect(await place()).toEqual(await at(5))
  })

  it('should not move the place again when a lost save is retried after the reader corrected it', async () => {
    const { reader, shelf, write, place, at } = await setUp('Corrector')
    const clientId = randomUUID()
    await write(6, clientId)
    await setPlace(reader.db, { shelfEntryId: shelf.id, place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
    await write(6, clientId)
    expect(await place()).toEqual(await at(2))
  })

  it('should leave a finished book and a book still waiting to be read alone', async () => {
    const { reader, shelf, write, place, at } = await setUp('Finished')
    await write(2)
    await setStatus(reader.db, { shelfEntryId: shelf.id, status: 'finished' })
    await write(9)
    expect(await place()).toEqual(await at(2))
    await setStatus(reader.db, { shelfEntryId: shelf.id, status: 'want' })
    await write(10)
    expect(await place()).toEqual(await at(2))
  })

  it('should let the reader\'s own words fill an empty place, but never replace a section or give way to one', async () => {
    const worded = await setUp('Worded')
    await worded.writeAt('Opening section')
    expect(await worded.place()).toEqual({ current_section_id: null, current_label: 'Opening section' })
    await worded.write(4)
    expect(await worded.place()).toEqual({ current_section_id: null, current_label: 'Opening section' })
    const sectioned = await setUp('Sectioned')
    await sectioned.write(2)
    await sectioned.writeAt('Somewhere later')
    expect(await sectioned.place()).toEqual(await sectioned.at(2))
  })

  it('should open a matching club up to there, and never close one the reader had already opened further', async () => {
    const { reader, write } = await setUp('Club Reader')
    const host = await newUser('Host')
    const [club, ahead] = await Promise.all([newClub(host), newClub(host)])
    await Promise.all([join(reader, club), join(reader, ahead)])
    const threads = async (id: string) => (await getClubPage(reader.db, id, reader.reader))?.threads.length
    await Promise.all([newThread(host, club, 2), newThread(host, club, 3), newThread(host, ahead, 7)])
    await setClubPlace(reader.db, reader.id, { clubId: ahead, sectionId: await clubSection(ahead, 7) })
    expect([await threads(club), await threads(ahead)]).toEqual([0, 1])
    await write(2)
    expect([await threads(club), await threads(ahead)]).toEqual([1, 1])
    await write(3)
    expect([await threads(club), await threads(ahead)]).toEqual([2, 1])
  })
})

describe('finishing a book', () => {
  it('should bring back the earliest thought and keep one separate reflection', async () => {
    const reader = await newUser('Finisher')
    const shelf = await readingAt(reader, ANIMAL_FARM, 2)
    const save = async (body: string, position: number) => saveThought(reader.db, {
      clientId: randomUUID(), shelfEntryId: shelf.id, body, place: { sectionId: await bookSection(ANIMAL_FARM, position) },
    })
    const first = await save(EARLY, 2)
    const second = await save('Boxer worries me.', 6)
    const reflect = (body: string, reflectsOnId: string | null = first.id) =>
      saveReflection(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body, reflectsOnId })
    await expect(reflect('too early')).rejects.toThrow('book_not_finished')

    await setStatus(reader.db, { shelfEntryId: shelf.id, status: 'finished' })
    expect((await getHome(reader.db, reader.id)).awaitingReflection.map((s) => s.id)).toEqual([shelf.id])
    const page = await getReflection(reader.db, ANIMAL_FARM)
    expect(page).toMatchObject({ original: { id: first.id, section_label_en: 'Chapter 2' }, reflection: null })
    expect((await getReflection(reader.db, ANIMAL_FARM, second.id))?.original?.id).toBe(second.id)

    // Two tabs, then a reopened book: still one reflection, and the original untouched.
    await Promise.all([reflect('I was wrong.'), reflect('I was wrong.')])
    await setStatus(reader.db, { shelfEntryId: shelf.id, status: 'reading' })
    await setStatus(reader.db, { shelfEntryId: shelf.id, status: 'finished' })
    await reflect('I was so wrong.')
    const after = await getReflection(reader.db, ANIMAL_FARM)
    expect(after).toMatchObject({ original: { body: EARLY }, reflection: { body: 'I was so wrong.', reflects_on_id: first.id } })
    expect((await listJournal(reader.db, shelf.id)).filter((e) => e.kind === 'reflection')).toHaveLength(1)

    await deleteEntry(reader.db, first.id)
    expect(await getReflection(reader.db, ANIMAL_FARM)).toMatchObject({ original: null, reflection: { body: 'I was so wrong.', original_deleted: true } })
  })

  it('should offer a first reflection when nothing was written along the way', async () => {
    const reader = await newUser('Quiet')
    const shelf = await addToShelf(reader.db, { bookId: ANIMAL_FARM, status: 'finished' })
    expect(await getReflection(reader.db, ANIMAL_FARM)).toMatchObject({ original: null, reflection: null, thoughts: [] })
    await saveReflection(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'What stayed with me.', reflectsOnId: null })
    // Never claims that an original was deleted when there was none.
    expect((await getReflection(reader.db, ANIMAL_FARM))?.reflection).toMatchObject({ body: 'What stayed with me.', original_deleted: false })
  })
})
