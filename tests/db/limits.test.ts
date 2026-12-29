import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { unwrap } from '@/lib/result'
import { addToShelf } from '@/server/shelf'
import { saveThought } from '@/server/journal'
import { ANIMAL_FARM, connect, newClub, newThread, newUser, type TestUser } from './helpers'

// Anyone signed in can call the database directly, past every limit in our own forms.
describe('text sent straight to the database', () => {
  let user: TestUser, club: string, thread: string, shelf: string, note: string
  const padded = (length: number) => `a${' '.repeat(length)}`
  beforeAll(async () => {
    user = await newUser('Padder')
    club = await newClub(user)
    thread = await newThread(user, club, 1)
    shelf = (await addToShelf(user.db, { bookId: ANIMAL_FARM, status: 'reading' })).id
    note = (await saveThought(user.db, { clientId: randomUUID(), shelfEntryId: shelf, body: 'x', place: { label: 'x' } })).id
  })

  it('should not grow past its limit by adding spaces', async () => {
    const reply = unwrap(await user.db.rpc('create_reply', { p_client_id: randomUUID(), p_thread: thread, p_body: 'x' }))
    const change = {
      'profiles.display_name': user.db.from('profiles').update({ display_name: padded(60) }).eq('id', user.id),
      'profiles.preferred_languages': user.db.from('profiles').update({ preferred_languages: ['ar', 'en', 'ar'] }).eq('id', user.id),
      'clubs.name': user.db.from('clubs').update({ name: padded(80) }).eq('id', club),
      'clubs.rules': user.db.from('clubs').update({ rules: padded(1000) }).eq('id', club),
      'threads.title': user.db.from('threads').update({ title: padded(120) }).eq('id', thread),
      'threads.body': user.db.from('threads').update({ body: padded(10_000) }).eq('id', thread),
      'replies.body': user.db.from('replies').update({ body: padded(5000) }).eq('id', reply),
      'shelf_entries.current_label': user.db.from('shelf_entries').update({ current_label: padded(120) }).eq('id', shelf),
      'journal_entries.body': user.db.from('journal_entries').update({ body: padded(10_000) }).eq('id', note),
      'journal_entries.section_label_en': user.db.from('journal_entries').update({ section_label_en: padded(120) }).eq('id', note),
      'journal_entries.section_label_ar': user.db.from('journal_entries').update({ section_label_ar: padded(120) }).eq('id', note),
    }
    const accepted: string[] = []
    for (const [name, request] of Object.entries(change)) if ((await request).error?.code !== '23514') accepted.push(name)
    expect(accepted).toEqual([])
  })

  it('should still take exactly as much as our forms allow', async () => {
    const full = (length: number) => 'ب'.repeat(length)
    expect((await user.db.from('clubs').update({ name: full(80), rules: full(1000) }).eq('id', club)).error).toBeNull()
    expect((await user.db.from('threads').update({ title: full(120), body: full(10_000) }).eq('id', thread)).error).toBeNull()
    expect((await user.db.from('profiles').update({ display_name: full(60), preferred_languages: ['ar', 'en'] }).eq('id', user.id)).error).toBeNull()
  })
})

it('should not take a cover larger than our server makes, or one that is not a picture', async () => {
  const user = await newUser('Giant Cover')
  const book = unwrap(await user.db.rpc('create_book', { p_client_id: randomUUID(), p_title_ar: '', p_title_en: `Giant ${randomUUID()}`, p_author_ar: '', p_author_en: '' }))
  const send = async (picture: Buffer) => (await user.db.rpc('upload_book_cover', { p_book: book, p_language: 'en', p_picture: picture.toString('base64') })).error?.code ?? 'taken'
  const plain = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: '#336' } }).webp({ quality: 1 }).toBuffer()
  const junk = Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'), Buffer.from([40, 0, 0, 0]), Buffer.from('<script>alert(1)</script>'.padEnd(40))])
  for (const [name, picture] of Object.entries({ tall: await plain(600, 901), wide: await plain(601, 900), giant: await plain(7400, 7400), junk })) expect(await send(picture), name).toBe('23514')
  expect(await send(await plain(600, 900))).toBe('taken')
  expect((await connect().from('book_covers').select('uploaded').eq('book_id', book)).data).toEqual([{ uploaded: true }])
})
