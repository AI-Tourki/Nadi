import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import sharp from 'sharp'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/covers/[bookId]/[language]/route'
import { deleteAuthUser } from '@/lib/supabase/admin'
import { unwrap } from '@/lib/result'
import { deleteAccount } from '@/server/account'
import { undoCover, uploadCover } from '@/server/book-covers'
import { getBookFacts } from '@/server/books'
import { ANIMAL_FARM, asOwner, connect, newUser, type TestUser } from './helpers'

vi.mock('@/lib/supabase/server', () => ({ createClient: async () => { throw new Error('only guests ask here') } }))

const addBook = async (user: TestUser, title = `Pictured ${randomUUID()}`, author = 'Test Author') => unwrap(await user.db.rpc('create_book', {
  p_client_id: randomUUID(), p_title_ar: '', p_title_en: title, p_author_ar: '', p_author_en: author,
}))
/** A phone's photo: lying on its side, with the place and the phone written into it. */
const photo = (color = '#c33') => sharp({ create: { width: 1600, height: 1000, channels: 3, background: color } })
  .withExif({ IFD0: { Make: 'ZZPHONE' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '29/1 22/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer()
const file = (bytes: Uint8Array) => new Blob([new Uint8Array(bytes)])
const upload = async (user: Pick<TestUser, 'db'>, bookId: string, picture: Uint8Array, language: 'ar' | 'en' = 'en') =>
  uploadCover(user.db, { bookId, language, picture: file(picture) }).then(() => 'ok', (e: Error) => e.message)
/** Past our server, straight to the database. */
const direct = async (user: Pick<TestUser, 'db'>, book: string, picture: Uint8Array, language = 'en') =>
  (await user.db.rpc('upload_book_cover', { p_book: book, p_language: language, p_picture: Buffer.from(picture).toString('base64') })).error?.message ?? 'ok'
const covers = async (book: string) => (await getBookFacts(connect(), book))?.covers.map((c) => [c.language, c.uploaded]) ?? null
const kept = (book: string) => Number(/"n": (\d+)/.exec(asOwner(`select count(*) as n from private.cover_pictures where book_id = '${book}'`).toString())?.[1])
const get = (book: string, language = 'en') =>
  GET(new NextRequest(`http://127.0.0.1:3000/api/covers/${book}/${language}`), { params: Promise.resolve({ bookId: book, language }) })

let adder: TestUser, other: TestUser, clean: Buffer
beforeAll(async () => {
  [adder, other] = await Promise.all([newUser('Uploader'), newUser('Other Reader')])
  clean = await sharp({ create: { width: 60, height: 90, channels: 3, background: '#33c' } }).webp().toBuffer()
})

describe('uploading a cover', () => {
  it('should show everyone an upright copy without the place or the phone in it', async () => {
    const book = await addBook(adder), original = await photo()
    expect(original.includes('ZZPHONE') && Boolean((await sharp(original).metadata()).exif)).toBe(true)
    expect(await upload(adder, book, original)).toBe('ok')
    expect(await covers(book)).toEqual([['en', true]])
    const response = await get(book)
    expect(Object.fromEntries(response.headers)).toEqual({
      'cache-control': 'public, max-age=300, s-maxage=300', 'content-type': 'image/webp', 'x-content-type-options': 'nosniff',
    })
    const shown = Buffer.from(await response.arrayBuffer())
    expect(await sharp(shown).metadata()).toMatchObject({ format: 'webp', width: 563, height: 900 })
    const { exif, xmp, icc, orientation } = await sharp(shown).metadata()
    expect([exif, xmp, icc, orientation, shown.includes('ZZPHONE')]).toEqual([undefined, undefined, undefined, undefined, false])
  })

  it('should replace, keep the languages apart, and erase what is taken back', async () => {
    const book = await addBook(adder)
    await upload(adder, book, await photo())
    await upload(adder, book, await photo('#3c3'), 'ar')
    await upload(adder, book, await photo('#33c'))
    expect([await covers(book), kept(book)]).toEqual([[['ar', true], ['en', true]], 2])
    await undoCover(adder.db, { bookId: book, language: 'en' })
    expect([await covers(book), kept(book), (await get(book)).status, (await get(book, 'ar')).status]).toEqual([[['ar', true]], 1, 404, 200])
    // A cover from Open Library takes its place in the same way.
    expect((await adder.db.rpc('set_book_cover', { p_book: book, p_language: 'ar', p_cover_id: 7, p_source: 'books/OL1M' })).error).toBeNull()
    expect([await covers(book), kept(book)]).toEqual([[['ar', false]], 0])
  })

  it('should put white under a see-through picture', async () => {
    const book = await addBook(adder)
    expect(await upload(adder, book, await sharp({ create: { width: 300, height: 450, channels: 4, background: '#ff000000' } }).png().toBuffer())).toBe('ok')
    expect((await sharp(Buffer.from(await (await get(book)).arrayBuffer())).stats()).channels.map((c) => Math.round(c.mean))).toEqual([255, 255, 255])
  })

  it('should keep a very busy picture small enough', async () => {
    const noise = Buffer.from(Array.from({ length: 900 * 1350 * 3 }, () => Math.floor(Math.random() * 256)))
    expect(await upload(adder, await addBook(adder), await sharp(noise, { raw: { width: 900, height: 1350, channels: 3 } }).jpeg({ quality: 70 }).toBuffer())).toBe('ok')
  })

  it('should refuse everyone but the reader who added the book', async () => {
    const book = await addBook(adder)
    await upload(adder, book, await photo())
    for (const [who, target, reason] of [
      [other, book, 'not_allowed'], [adder, ANIMAL_FARM, 'not_allowed'], [adder, randomUUID(), 'not_found'], [{ db: connect() }, book, 'not_allowed'],
      [adder, await addBook(adder, 'Celestial Bodies', 'Jokha Alharthi'), 'not_allowed'], // It already has our own cover.
    ] as const) expect(await upload(who, target, await photo('#000'))).toBe(reason)
    expect(await direct(other, book, clean)).toBe('not_allowed')
    expect(await direct(adder, ANIMAL_FARM, clean)).toBe('not_allowed')
    expect(await direct({ db: connect() }, book, clean)).toContain('permission denied')
    await expect(undoCover(other.db, { bookId: book, language: 'en' })).rejects.toThrow('not_allowed')
    expect([await covers(book), kept(book)]).toEqual([[['en', true]], 1])
  })

  it('should not even open a picture from someone who may not upload it', async () => {
    const book = await addBook(adder), broken = new Uint8Array([0xff, 0xd8, 0xff, 0])
    expect(await upload(adder, book, broken)).toBe('photo_wrong_type')
    expect(await upload(other, book, broken)).toBe('not_allowed')
  })

  it('should leave no way around the function: not the tables, and not file storage', async () => {
    const book = await addBook(adder)
    expect((await adder.db.from('book_covers').insert({ book_id: book, language: 'en', cover_id: 2_000_000_001, uploaded: true })).error?.code).toBe('42501')
    for (const db of [adder.db, connect()]) {
      expect((await db.from('cover_pictures' as 'book_covers').select()).error).not.toBeNull()
      expect((await db.schema('private' as 'public').from('cover_pictures' as 'book_covers').select()).error).not.toBeNull()
      for (const bucket of ['covers', 'avatars']) {
        expect((await db.storage.from(bucket).upload(`${book}/en`, clean, { contentType: 'image/webp' })).error, bucket).not.toBeNull()
        expect((await db.storage.from(bucket).list()).data ?? []).toEqual([])
      }
    }
  })

  it('should refuse a fake, damaged or oversized file, and keep the cover there was', async () => {
    const book = await addBook(adder), whole = await photo()
    await upload(adder, book, whole)
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>')
    for (const bad of [svg, new Uint8Array(), whole.subarray(0, 900), Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), svg])]) expect(await upload(adder, book, bad)).toBe('photo_wrong_type')
    expect(await upload(adder, book, new Uint8Array(3 * 1024 * 1024 + 1))).toBe('photo_too_large')

    const place = Buffer.from('EXIF\x08\0\0\0ZZPLACE!', 'latin1')
    const longer = Buffer.concat([clean, place])
    longer.writeUInt32LE(longer.length - 8, 4)
    const huge = Buffer.concat([clean, Buffer.alloc(160_000)])
    huge.writeUInt32LE(huge.length - 20, 16)
    for (const [name, bad] of Object.entries({ svg, whole, longer, huge, nothing: new Uint8Array() })) expect(await direct(adder, book, bad), name).toMatch(/check constraint|index .* out of valid range/)
    expect(await direct(adder, book, clean, 'fr')).toContain('check constraint')
    expect([await covers(book), kept(book), (await get(book)).status]).toEqual([[['en', true]], 1, 200])
  })

  it('should erase the picture with the owner\'s takedown, and take no more for that book', async () => {
    const book = await addBook(adder)
    await upload(adder, book, await photo())
    // The same statement is in the README, "Remove a book cover".
    asOwner(`update public.book_covers set removed_at = now() where book_id = '${book}' and language = 'en' and removed_at is null and undone_at is null`)
    expect([await covers(book), kept(book), (await get(book)).status]).toEqual([[], 0, 404])
    for (const language of ['en', 'ar'] as const) expect(await upload(adder, book, await photo(), language)).toBe('cover_removed')
    expect(await direct(adder, book, clean)).toBe('cover_removed')
    await undoCover(adder.db, { bookId: book, language: 'en' })
    expect(await covers(book)).toEqual([])
  })

  it('should erase a deleted account\'s pictures and keep its book, without lifting a takedown', async () => {
    const leaver = await newUser('Leaver')
    const [book, removed] = await Promise.all([addBook(leaver), addBook(leaver)])
    for (const b of [book, removed]) await upload(leaver, b, await photo())
    asOwner(`update public.book_covers set removed_at = now() where book_id = '${removed}'`)
    await deleteAccount(leaver.db, leaver.id, deleteAuthUser)
    expect([await covers(book), kept(book), (await get(book)).status]).toEqual([[], 0, 404])
    expect(asOwner(`select count(*) as n from public.book_covers where book_id = '${removed}' and removed_at is not null and undone_at is null`).toString()).toContain('"n": 1')
  })

  it('should stop a flood of pictures', async () => {
    const flooder = await newUser('Picture Flooder'), book = await addBook(flooder)
    for (let i = 0; i < 20; i++) expect(await direct(flooder, book, clean)).toBe('ok')
    expect(await direct(flooder, book, clean)).toBe('rate_limited')
    expect(kept(book)).toBe(1)
  })
})
