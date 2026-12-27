import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { unwrap } from '@/lib/result'
import { getBook, getSectionsToEdit, sectionsOpen } from '@/server/books'
import { getClubPage } from '@/server/clubs'
import { saveThought } from '@/server/journal'
import { addToShelf, setPlace } from '@/server/shelf'
import { ANIMAL_FARM, asOwnerSlowly, bookSection, connect, join, newClub, newThread, newUser, readingAt, type TestUser } from './helpers'

let adder: TestUser, other: TestUser
beforeAll(async () => { [adder, other] = await Promise.all([newUser('Chapter Adder'), newUser('Another Reader')]) })

const addBook = async (sections: object[] = []) => unwrap(await adder.db.rpc('create_book', {
  p_client_id: randomUUID(), p_title_ar: '', p_title_en: `Bare ${randomUUID()}`, p_author_ar: '', p_author_en: '', p_sections: sections as never,
}))
const set = (user: Pick<TestUser, 'db'>, book: string, ...labels: string[]) =>
  user.db.rpc('set_book_sections', { p_book: book, p_sections: labels.map((label_en) => ({ label_en })) }).then((r) => r.error?.message ?? 'ok')
const names = async (book: string) => (await getBook(connect(), book, null))?.sections.map((s) => s.labelEn)

describe('who may set the sections of a book', () => {
  it('should be only the reader who added it, also by direct request', async () => {
    const book = await addBook()
    expect(await set(other, book, 'Vandalised')).toBe('not_allowed')
    expect(await set({ db: connect() }, book, 'Vandalised')).toContain('permission denied')
    expect((await other.db.rpc('add_book_sections' as never, { p_book: book, p_sections: [{ label_en: 'x' }] } as never)).error).not.toBeNull()
    expect((await other.db.from('book_sections').insert({ book_id: book, position: 1, label_en: 'x' } as never)).error?.code).toBe('42501')
    expect(await names(book)).toEqual(['Before you start'])
    expect([await sectionsOpen(other.db, book), await sectionsOpen(adder.db, book), await sectionsOpen(adder.db, ANIMAL_FARM)]).toEqual([null, true, null])
    await expect(getSectionsToEdit(other.db, book)).rejects.toThrow('not_allowed')

    expect(await set(adder, book, 'Dawn', 'Dusk')).toBe('ok')
    expect(await set(other, book, 'Vandalised')).toBe('not_allowed')
    expect(await names(book)).toEqual(['Before you start', 'Dawn', 'Dusk'])
  })

  it('should let them correct a typo, and keep every section as it was when the correction is refused', async () => {
    const book = await addBook([{ label_en: 'Dwan', label_reveals_plot: true }])
    expect(await getSectionsToEdit(adder.db, book)).toEqual([{ label_ar: null, label_en: 'Dwan', label_reveals_plot: true }])
    expect(await set(adder, book, 'Dawn', '')).toContain('check constraint')
    expect(await getSectionsToEdit(adder.db, book)).toHaveLength(1)
    expect(await set(adder, book, 'Dawn')).toBe('ok')
    expect(await names(book)).toEqual(['Before you start', 'Dawn'])
  })
})

describe('when the sections become fixed', () => {
  const uses: Record<string, (book: string) => Promise<unknown>> = {
    'a place on someone\'s shelf': (book) => readingAt(other, book, 1),
    'someone\'s thought': async (book) => {
      const shelf = await addToShelf(other.db, { bookId: book, status: 'finished' })
      await saveThought(other.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'x', place: { sectionId: await bookSection(book, 1) } })
    },
    'a club that uses them': (book) => newClub(other, { book }),
    'the adder\'s own place': (book) => readingAt(adder, book, 1),
  }
  it.each(Object.keys(uses))('should be fixed by %s', async (use) => {
    const book = await addBook([{ label_en: 'First' }])
    await uses[use]?.(book)
    expect(await sectionsOpen(adder.db, book)).toBe(false)
    expect(await set(adder, book, 'Second')).toBe('sections_in_use')
    expect(await names(book)).toEqual(['Before you start', 'First'])
    await expect(getSectionsToEdit(adder.db, book)).rejects.toThrow('sections_in_use')
  })

  it('should stay open while people only use their own words, which are left alone', async () => {
    const book = await addBook()
    const shelf = await addToShelf(other.db, { bookId: book, status: 'reading' })
    await saveThought(other.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'Early', place: { label: 'the storm' } })
    const club = unwrap(await other.db.rpc('create_club', {
      p_client_id: randomUUID(), p_book: book, p_name: 'Own stops', p_language: 'en', p_description: '', p_rules: 'x',
      p_join_policy: 'open', p_start_policy: 'members', p_reply_policy: 'members', p_sections: [{ label_en: 'Halfway' }, { label_en: 'The end' }],
    }))
    expect(await set(adder, book, 'the storm', 'After')).toBe('ok')
    expect(await set(adder, book, 'The storm', 'After')).toBe('ok')
    const page = await getBook(other.db, book, other.id)
    expect(page?.shelf).toMatchObject({ current_section_id: null, current_label: 'the storm' })
    expect(page?.journal).toMatchObject([{ body: 'Early', book_section_id: null, section_label_en: 'the storm' }])
    expect((await getClubPage(other.db, club, other.reader))?.sections.map((s) => s.labelEn)).toEqual(['Before you start', 'Halfway', 'The end'])
  })

  it('should wait for a thought that is being saved, and then leave the sections alone', async () => {
    const book = await addBook([{ label_en: 'First' }])
    // Finished, so that only the thought itself is tied to the section.
    const shelf = await addToShelf(other.db, { bookId: book, status: 'finished' })
    const section = await bookSection(book, 1)
    const saving = asOwnerSlowly(`insert into public.journal_entries (user_id, client_id, shelf_entry_id, body, book_section_id) values ('${other.id}', '${randomUUID()}', '${shelf.id}', 'Mine', '${section}')`)
    await saving.begun
    expect(await set(adder, book, 'Second')).toBe('sections_in_use')
    await saving.done
    expect((await other.db.from('journal_entries').select('book_section_id').eq('shelf_entry_id', shelf.id).single()).data?.book_section_id).toBe(section)
  })

  it('should refuse a thought or a place that arrives while they are being replaced, not save it without its section', async () => {
    const book = await addBook([{ label_en: 'First' }])
    const shelf = await addToShelf(other.db, { bookId: book, status: 'reading' })
    const place = { sectionId: await bookSection(book, 1) }
    const replacing = asOwnerSlowly(`perform set_config('request.jwt.claims', '{"sub":"${adder.id}"}', true); perform public.set_book_sections('${book}', '[{"label_en":"Second"}]')`)
    await replacing.begun
    const saved = await Promise.allSettled([
      saveThought(other.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'Mine', place }), setPlace(other.db, { shelfEntryId: shelf.id, place }),
    ])
    await replacing.done
    expect(saved.map((s) => s.status)).toEqual(['rejected', 'rejected'])
    expect((await other.db.from('journal_entries').select('id').eq('shelf_entry_id', shelf.id)).data).toEqual([])
    expect(await names(book)).toEqual(['Before you start', 'Second'])
  })
})

it('should gate a club by sections that were added later', async () => {
  const book = await addBook()
  expect(await set(adder, book, 'One', 'Two', 'Three')).toBe('ok')
  const club = await newClub(adder, { book })
  await join(other, club)
  await newThread(adder, club, 1, { title: 'Early talk' })
  await newThread(adder, club, 3, { title: 'Late talk' })
  await readingAt(other, book, 1)
  expect((await getClubPage(other.db, club, other.reader))?.threads.map((t) => t.title)).toEqual(['Early talk'])
})
