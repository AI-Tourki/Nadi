import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { getBook, searchBooks, similarBooks } from '@/server/books'
import { searchClubs } from '@/server/clubs'
import { ANIMAL_FARM, connect, LORD_OF_THE_RINGS, newClub, newUser, PRAYER_OF_ANXIETY, type TestUser } from './helpers'

describe('searching books as a guest', () => {
  it.each([
    ['مزرعة الحيوان', ANIMAL_FARM], ['مزرعه الحيوان', ANIMAL_FARM], ['مَزْرَعَة', ANIMAL_FARM], ['مـزرعـة', ANIMAL_FARM],
    ['اورويل', ANIMAL_FARM], ['ORWELL animal', ANIMAL_FARM], ['animel farm', ANIMAL_FARM],
    ['صلاه القلق', PRAYER_OF_ANXIETY], ['سمير ندي', PRAYER_OF_ANXIETY], ['Lord Rings', LORD_OF_THE_RINGS], ['tolkien', LORD_OF_THE_RINGS],
  ])('should find the book for %s', async (query, id) => {
    expect((await searchBooks(connect(), query))[0]?.id).toBe(id)
  })
  it.each(['%', '_', '\\', "'; drop table books; --", 'zzzzzz'])('should treat %s as ordinary text', async (query) => {
    expect(await searchBooks(connect(), query)).toEqual([])
  })
})

describe('adding a book', () => {
  let reader: TestUser
  beforeAll(async () => { reader = await newUser('Librarian') })
  const add = (title: string, clientId = randomUUID(), sections: { label_en: string }[] = []) => reader.db.rpc('create_book', {
    p_client_id: clientId, p_title_ar: '', p_title_en: title, p_author_ar: '', p_author_en: 'Test Author', p_sections: sections,
  })

  it('should point out close titles but still allow a different book with the same one', async () => {
    expect((await similarBooks(reader.db, { titleAr: '', titleEn: 'Animal Farms' }))[0]?.id).toBe(ANIMAL_FARM)
    const title = `Same Title ${randomUUID()}`
    const [a, b] = [await add(title), await add(title)]
    expect(a.data).toBeTruthy()
    expect(b.data).not.toBe(a.data)
  })

  it('should add it once when submitted twice, and number its sections in order', async () => {
    const clientId = randomUUID()
    const sections = [{ label_en: 'Part one' }, { label_en: 'Part two' }]
    const [a, b] = await Promise.all([add('Twice', clientId, sections), add('Twice', clientId, sections)])
    expect(a.data).toBe(b.data)
    const page = await getBook(connect(), a.data as string, null)
    expect(page?.sections.map((s) => [s.position, s.labelEn])).toEqual([[0, 'Before you start'], [1, 'Part one'], [2, 'Part two']])
    expect(page).toMatchObject({ shelf: null, journal: [] })
  })

  it('should accept a reading order once and then protect it', async () => {
    const id = (await add('Unordered')).data as string
    const order = (label: string) => reader.db.rpc('add_book_sections', { p_book: id, p_sections: [{ label_en: label }] })
    expect((await order('Opening')).error).toBeNull()
    expect((await order('Vandalised')).error?.message).toBe('sections_exist')
  })

  it('should need a title and an account, and only through the function', async () => {
    expect((await add('')).error?.code).toBe('23514')
    expect((await connect().rpc('create_book', { p_client_id: randomUUID(), p_title_ar: '', p_title_en: 'x', p_author_ar: '', p_author_en: '' })).error?.code).toBe('42501')
    expect((await reader.db.from('books').insert({ title_en: 'x' } as never)).error?.code).toBe('42501')
    expect((await reader.db.from('books').update({ title_en: 'x' } as never).eq('id', ANIMAL_FARM)).error?.code).toBe('42501')
    expect((await reader.db.from('books').select('created_by' as 'id')).error?.code).toBe('42501')
  })

  it('should stop a flood of new books', async () => {
    const flooder = await newUser('Flooder')
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) => flooder.db.rpc('create_book', {
      p_client_id: randomUUID(), p_title_ar: '', p_title_en: `Flood ${i}`, p_author_ar: '', p_author_en: '',
    })))
    expect(results.filter((r) => !r.error)).toHaveLength(10)
    expect(results.filter((r) => r.error?.message === 'rate_limited')).toHaveLength(2)
  })
})

describe('finding clubs', () => {
  it('should find them by club name, book or language, with the host shown and no invented members', async () => {
    const host = await newUser('Search Host')
    const name = `قرّاء الفجر ${randomUUID().slice(0, 8)}`
    const id = await newClub(host, { name })
    const guest = connect()
    expect((await searchClubs(guest, { query: name.replace('ّ', '') }))[0]).toMatchObject({ id, host: { name: 'Search Host' }, memberCount: 0 })
    expect((await searchClubs(guest, { query: 'animal farm', bookId: ANIMAL_FARM })).map((c) => c.id)).toContain(id)
    expect((await searchClubs(guest, { query: name, language: 'en' })).map((c) => c.id)).not.toContain(id)
  })
})
