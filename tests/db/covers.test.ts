import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/covers/[bookId]/[language]/route'
import { unwrap } from '@/lib/result'
import { chooseCover, findCoverCandidates } from '@/server/book-covers'
import { ANIMAL_FARM, asOwner, connect, newUser, type TestUser } from './helpers'

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
const session = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => session.db }))

/** Open Library as these tests see it. Everything that is not the local Supabase lands here, never on the network. */
const openLibrary = vi.fn<(url: URL) => Response>()
const realFetch = globalThis.fetch
beforeEach(() => {
  openLibrary.mockReset()
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input)
    return url.hostname === '127.0.0.1' ? realFetch(input, init) : openLibrary(url)
  })
})
afterEach(() => vi.unstubAllGlobals())

/** What the owner runs. The same statement is in the README, "Remove a book cover". */
function removeAsOwner(bookId: string, language: string) {
  asOwner(`update public.book_covers set removed_at = now() where book_id = '${bookId}' and language = '${language}' and removed_at is null and undone_at is null`)
}
const addBook = async (user: TestUser, title = `Covered ${randomUUID()}`, titleAr = '') => unwrap(await user.db.rpc('create_book', {
  p_client_id: randomUUID(), p_title_ar: titleAr, p_title_en: title, p_author_ar: '', p_author_en: 'Test Author',
}))
const set = (user: Pick<TestUser, 'db'>, book: string, cover: number, language = 'en') =>
  user.db.rpc('set_book_cover', { p_book: book, p_language: language, p_cover_id: cover, p_source: 'books/OL1M' }).then((r) => r.error?.message ?? 'ok')
const undo = (user: Pick<TestUser, 'db'>, book: string) =>
  user.db.rpc('undo_book_cover', { p_book: book, p_language: 'en' }).then((r) => r.error?.message ?? 'ok')
const covers = async (user: Pick<TestUser, 'db'>, book: string) =>
  (await user.db.from('book_covers').select('language, cover_id').eq('book_id', book).order('language')).data

let adder: TestUser, other: TestUser
beforeAll(async () => { [adder, other] = await Promise.all([newUser('Adder'), newUser('Other Reader')]) })

describe('choosing a cover by direct request', () => {
  it('should let only the reader who added the book choose, for each language', async () => {
    const book = await addBook(adder)
    expect(await set(other, book, 7)).toBe('not_allowed')
    expect(await set({ db: connect() }, book, 7)).toContain('permission denied')
    expect(await set(adder, ANIMAL_FARM, 7)).toBe('not_allowed') // nobody's book
    expect(await set(adder, book, 7)).toBe('ok')
    expect(await set(adder, book, 7)).toBe('ok') // the same request again
    expect(await set(adder, book, 8, 'ar')).toBe('ok')
    for (const reader of [adder, other, { db: connect() }]) {
      expect(await covers(reader, book)).toEqual([{ language: 'ar', cover_id: 8 }, { language: 'en', cover_id: 7 }])
    }
  })

  it('should keep one cover when two are chosen at the same moment', async () => {
    const book = await addBook(adder)
    expect(await Promise.all([set(adder, book, 1), set(adder, book, 2)])).toEqual(['ok', 'ok'])
    expect(await covers(adder, book)).toHaveLength(1)
  })

  it('should refuse bad input and every way around the function', async () => {
    const book = await addBook(adder)
    for (const [language, cover] of [['fr', 1], ['en', 0], ['en', -1]] as const) expect(await set(adder, book, cover, language)).toContain('check constraint')
    await set(adder, book, 5)
    const table = () => adder.db.from('book_covers')
    expect((await table().insert({ book_id: book, language: 'ar', cover_id: 1 })).error?.code).toBe('42501')
    expect((await table().update({ cover_id: 1 }).eq('book_id', book)).error?.code).toBe('42501')
    expect((await table().delete().eq('book_id', book)).error?.code).toBe('42501')
  })

  it.each(['chosen_by', 'removed_at', 'undone_at', 'created_at'] as const)('should not tell anyone %s', async (column) => {
    expect((await adder.db.from('book_covers').select(column)).error?.code).toBe('42501')
    expect((await connect().from('book_covers').select(column)).error?.code).toBe('42501')
  })

  it('should let the reader change their mind as often as they like, and nobody else', async () => {
    const book = await addBook(adder)
    await set(adder, book, 1)
    await set(adder, book, 9, 'ar')
    expect(await set(adder, book, 2)).toBe('ok')
    expect(await covers(other, book)).toEqual([{ language: 'ar', cover_id: 9 }, { language: 'en', cover_id: 2 }])
    expect(await undo(other, book)).toBe('not_allowed')
    expect(await undo({ db: connect() }, book)).toContain('permission denied')
    expect(await undo(adder, book)).toBe('ok')
    expect(await undo(adder, book)).toBe('ok') // nothing left to undo
    expect(await covers(other, book)).toEqual([{ language: 'ar', cover_id: 9 }]) // the other language is untouched
    expect(await set(adder, book, 1)).toBe('ok') // an undone cover may come back
    expect(await covers(other, book)).toEqual([{ language: 'ar', cover_id: 9 }, { language: 'en', cover_id: 1 }])
  })

  it('should keep a takedown out of the reader\'s reach', async () => {
    const book = await addBook(adder)
    const takenDown = () => asOwner(`select count(*) as down from public.book_covers where book_id = '${book}' and removed_at is not null`).toString()
    await set(adder, book, 1)
    removeAsOwner(book, 'en')
    expect(await undo(adder, book)).toBe('ok') // does nothing
    expect(takenDown()).toContain('"down": 1')
    expect(await covers(adder, book)).toEqual([])
    expect(await set(adder, book, 1)).toBe('cover_removed')

    // Moving on before the request arrives does not save the old cover from it.
    await set(adder, book, 2)
    await set(adder, book, 3)
    await set(adder, book, 2, 'ar')
    asOwner(`update public.book_covers set removed_at = now() where cover_id = 2 and book_id = '${book}' and removed_at is null`)
    expect(await covers(other, book)).toEqual([{ language: 'en', cover_id: 3 }])
    expect(await set(adder, book, 2)).toBe('cover_removed')
    expect(await undo(adder, book)).toBe('ok')
    expect(takenDown()).toContain('"down": 3')
    expect((await adder.db.from('book_covers').update({ removed_at: null }).eq('book_id', book)).error?.code).toBe('42501')
  })

  it('should hide a removed cover and never let that book have it again', async () => {
    const book = await addBook(adder)
    await set(adder, book, 9)
    removeAsOwner(book, 'en')
    for (const reader of [adder, other, { db: connect() }]) expect(await covers(reader, book)).toEqual([])
    expect(await set(adder, book, 9)).toBe('cover_removed')
    expect(await set(adder, book, 9, 'ar')).toBe('cover_removed')
    expect((await adder.db.rpc('removed_covers', { p_book: book })).data).toEqual([9])
    expect((await other.db.rpc('removed_covers', { p_book: book })).data).toBeNull()
    expect(await set(adder, book, 10)).toBe('ok')
  })

  it('should stop a flood of choices', async () => {
    const flooder = await newUser('Cover Flooder')
    const books = await Promise.all(Array.from({ length: 10 }, () => addBook(flooder)))
    for (const book of books) expect(await Promise.all([set(flooder, book, 1), set(flooder, book, 2, 'ar')])).toEqual(['ok', 'ok'])
    expect(await undo(flooder, books[0] ?? '')).toBe('ok') // Undoing a mistake is never refused.
    expect(await set(flooder, books[0] ?? '', 3)).toBe('rate_limited')
  })
})

describe('taking turns at Open Library', () => {
  const start = (user: TestUser, book: string) => user.db.rpc('start_cover_search', { p_book: book })

  it('should space searches by more than a second across everyone, and refuse a long queue', async () => {
    const third = await newUser('Third Reader')
    const books = await Promise.all([adder, other, third].map(async (user) => ({ user, book: await addBook(user) })))
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) => books[i % 3]).map((b) => b && start(b.user, b.book)))
    const waits = results.flatMap((r) => (r?.data == null ? [] : [r.data])).sort((a, b) => a - b)
    expect(waits.length).toBeGreaterThan(1)
    expect(waits.length).toBeLessThan(8)
    // Measured at slightly different moments, so compare the whole span with room for that.
    expect((waits.at(-1) ?? 0) - (waits[0] ?? 0)).toBeGreaterThan((waits.length - 1) * 1000)
    expect(results.filter((r) => r?.error).every((r) => r?.error?.message === 'rate_limited')).toBe(true)
  })

  it('should refuse someone who did not add the book', async () => {
    const book = await addBook(adder)
    expect((await start(other, book)).error?.message).toBe('not_allowed')
    expect((await start(adder, ANIMAL_FARM)).error?.message).toBe('not_allowed')
  })
})

describe('finding and choosing through the server', () => {
  const answer = (...ids: number[]) => Response.json({ docs: ids.map((cover_i) => ({ key: `/works/OL${cover_i}W`, title: 'Found', cover_i })) })
  // Room in the shared queue, which the tests above filled.
  beforeAll(async () => {
    adder = await newUser('Second Adder') // with a fresh limit on new books
    await new Promise((resolve) => { setTimeout(resolve, 6500) })
  })

  it('should ask once, and accept only a cover that search found', async () => {
    const slot = { bookId: await addBook(adder), language: 'en' as const }
    openLibrary.mockImplementation(() => answer(11, 12))
    expect((await findCoverCandidates(adder.db, slot)).map((c) => c.coverId)).toEqual([11, 12])
    await expect(chooseCover(adder.db, { ...slot, coverId: 99 })).rejects.toThrow('invalid_input')
    expect(await covers(adder, slot.bookId)).toEqual([])
    await chooseCover(adder.db, { ...slot, coverId: 12 })
    expect(await covers(adder, slot.bookId)).toEqual([{ language: 'en', cover_id: 12 }])
    expect(openLibrary).toHaveBeenCalledTimes(1)
    removeAsOwner(slot.bookId, 'en')
    expect((await findCoverCandidates(adder.db, slot)).map((c) => c.coverId)).toEqual([11])
    await expect(chooseCover(adder.db, { ...slot, coverId: 12 })).rejects.toThrow('cover_removed')
  })

  it('should keep a search for its own reader and one day only', async () => {
    const book = await addBook(adder)
    const saved = (user: Pick<TestUser, 'db'>) => user.db.rpc('saved_cover_search', { p_book: book, p_language: 'en' })
    const save = (user: TestUser) => user.db.rpc('save_cover_search', { p_book: book, p_language: 'en', p_found: [] })
    expect((await save(other)).error?.message).toBe('not_allowed')
    expect((await save(adder)).error).toBeNull()
    expect((await saved(adder)).data).toEqual([])
    expect((await saved(other)).data).toBeNull()
    asOwner(`update private.cover_searches set searched_at = now() - interval '25 hours' where book_id = '${book}'`)
    expect((await saved(adder)).data).toBeNull()
  })

  it('should not search for anyone but the reader who added the book', async () => {
    const slot = { bookId: await addBook(adder), language: 'en' as const }
    await expect(findCoverCandidates(other.db, slot)).rejects.toThrow('not_allowed')
    await expect(findCoverCandidates(connect(), slot)).rejects.toThrow('not_allowed')
    expect(openLibrary).not.toHaveBeenCalled()
  })

  it('should try the title alone when nothing matches with the author', async () => {
    const slot = { bookId: await addBook(adder, undefined, `عنوان ${randomUUID()}`), language: 'ar' as const }
    openLibrary.mockImplementation((url) => (url.searchParams.get('q')?.includes('author') ? answer() : answer(21)))
    expect((await findCoverCandidates(adder.db, slot)).map((c) => c.coverId)).toEqual([21])
    expect(openLibrary.mock.calls.map(([url]) => url.searchParams.get('q')?.startsWith('عنوان'))).toEqual([true, true])
  })

  describe('GET /api/covers', () => {
    const get = (book: string, language: string, query = '') =>
      GET(new NextRequest(`http://127.0.0.1:3000/api/covers/${book}/${language}${query}`), { params: Promise.resolve({ bookId: book, language }) })
    const SHORT = 'public, max-age=60, s-maxage=60'
    let book: string
    beforeAll(async () => {
      book = await addBook(adder)
      await set(adder, book, 31)
      session.db = adder.db
    })

    it('should pass the image on with a one-day public cache and no cookies', async () => {
      openLibrary.mockImplementation(() => new Response(JPEG, { headers: { 'set-cookie': 'theirs=1', 'content-type': 'text/html' } }))
      const response = await get(book, 'en')
      expect(response.status).toBe(200)
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(JPEG)
      expect(Object.fromEntries(response.headers)).toEqual({
        'cache-control': 'public, max-age=86400, s-maxage=86400', 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff',
      })
      for (const query of ['?v=31', '?v=31&retry=1']) expect((await get(book, 'en', query)).status).toBe(200)
      expect(openLibrary.mock.calls.map(([url]) => url.pathname)).toEqual(Array(3).fill('/b/id/31-L.jpg'))
    })

    it('should answer 404 briefly, and ask nobody, when there is no cover or the address is wrong', async () => {
      for (const [id, language, query] of [[book, 'ar', ''], [randomUUID(), 'en', ''], ['31', 'en', ''], [book, 'fr', ''], [book, 'en', '?fresh=1'], [book, 'en', '?cover=5'], [book, 'en', '?v=5'], [book, 'en', '?v=31&x=1'], [book, 'en', '?retry=1'], [book, 'en', '?v=31&retry=2'], [book, 'en', '?v=31&retry=1&x=1']] as const) {
        const response = await get(id, language, query)
        expect([response.status, response.headers.get('cache-control')]).toEqual([404, SHORT])
      }
      expect(openLibrary).not.toHaveBeenCalled()
    })

    it('should answer 404 briefly when Open Library sends no usable image', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      const bad = [() => new Response(null, { status: 404 }), () => new Response('<html>'), () => Response.redirect('https://evil.example/x.jpg')]
      for (const make of bad) {
        openLibrary.mockReset().mockImplementation(make)
        const response = await get(book, 'en')
        expect([response.status, response.headers.get('cache-control')]).toEqual([404, SHORT])
        expect(openLibrary).toHaveBeenCalledTimes(1)
      }
      log.mockRestore()
    })

    it('should preview only what our search found, only for the reader who added the book', async () => {
      const slot = { bookId: await addBook(adder), language: 'en' as const }
      openLibrary.mockImplementation((url) => (url.pathname === '/search.json' ? answer(41) : new Response(JPEG)))
      expect((await get(slot.bookId, 'en', '?candidate=41')).status).toBe(404) // A preview never searches.
      expect(openLibrary).not.toHaveBeenCalled()
      await findCoverCandidates(adder.db, slot)
      const seen = await get(slot.bookId, 'en', '?candidate=41')
      expect([seen.status, seen.headers.get('cache-control')]).toEqual([200, 'private, max-age=3600'])

      openLibrary.mockClear()
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      for (const query of ['?candidate=42', '?candidate=', '?candidate=41.0', '?candidate=41&candidate=42', '?candidate=41&x=1']) {
        expect((await get(slot.bookId, 'en', query)).status, query).toBe(404)
      }
      for (const db of [other.db, connect()]) {
        session.db = db
        const refused = await get(slot.bookId, 'en', '?candidate=41')
        expect([refused.status, refused.headers.get('cache-control')]).toEqual([404, 'private, no-store'])
      }
      session.db = adder.db
      log.mockRestore()
      expect(openLibrary).not.toHaveBeenCalled()
    })

    it('should stop serving and previewing a cover once it is removed', async () => {
      removeAsOwner(book, 'en')
      const response = await get(book, 'en')
      expect([response.status, response.headers.get('cache-control')]).toEqual([404, SHORT])
      expect(openLibrary).not.toHaveBeenCalled()
    })
  })
})
