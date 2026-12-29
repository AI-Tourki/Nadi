import { randomUUID } from 'node:crypto'
import type { APIRequestContext } from '@playwright/test'
import { unwrap } from '@/lib/result'
import { saveThought } from '@/server/journal'
import { addToShelf, setPlace } from '@/server/shelf'
import { ANIMAL_FARM, clubSection, connect, join, newClub, newThread, newUser, tryReply } from '../db/helpers'
import { expect, signIn, test } from './support'

/**
 * Reads what the server actually sends: the HTML and the React payload used for in-app navigation. A gated word
 * that is merely hidden by the interface would be found here.
 */
const WORDS = { section: 'ZZSECTIONNAME', title: 'ZZTHREADTITLE', body: 'ZZTHREADBODY', reply: 'ZZREPLYBODY' }
const SECRETS = Object.values(WORDS)

test.skip(({ isMobile }) => isMobile, 'The response does not depend on the size of the screen.')

async function responses(request: APIRequestContext, path: string) {
  const html = await request.get(path)
  const payload = await request.get(path, { headers: { rsc: '1' } })
  expect(payload.headers()['content-type']).toContain('text/x-component')
  return [{ kind: 'HTML', text: await html.text() }, { kind: 'RSC', text: await payload.text() }]
}
async function expectClean(request: APIRequestContext, path: string, mustContain?: string) {
  for (const { kind, text } of await responses(request, path)) {
    for (const secret of SECRETS) expect(text.includes(secret), `${secret} in the ${kind} of ${path}`).toBe(false)
    // Proves the page itself was read, not an error or a sign-in form.
    if (mustContain) expect(text, `${kind} of ${path}`).toContain(mustContain)
  }
}

test('nothing beyond the reader’s place reaches the browser', async ({ page, request, t, lang }) => {
  const [host, reader, author] = await Promise.all([newUser('Behind Host'), newUser('Careful Reader'), newUser('Ahead Author')])
  const bookTitle = `Quiet Book ${randomUUID().slice(0, 6)}`
  const book = unwrap(await host.db.rpc('create_book', {
    p_client_id: randomUUID(), p_title_ar: '', p_title_en: bookTitle, p_author_ar: '', p_author_en: 'Test Author',
    p_sections: [{ label_en: 'Part one' }, { label_en: WORDS.section, label_reveals_plot: true }],
  }))
  const clubName = `Quiet Club ${randomUUID().slice(0, 6)}`
  const club = await newClub(host, { book, name: clubName })
  await Promise.all([join(reader, club), join(author, club)])
  const open = await newThread(host, club, 0, { title: 'Open to all', visibility: 'public' })
  const thread = await newThread(author, club, 2, { title: WORDS.title, body: WORDS.body, visibility: 'public' })
  // No title: a list would show the start of the text instead, under the same rule.
  unwrap(await author.db.rpc('create_thread', { p_client_id: randomUUID(), p_club: club, p_section: await clubSection(club, 2), p_title: '', p_body: WORDS.body }))
  // Someone who peeked and replied, so there is activity from beyond their place.
  await tryReply(reader, thread, 'peeked')
  await tryReply(author, thread, WORDS.reply)
  await author.db.rpc('report_post', { p_thread: thread, p_reason: 'other' })
  await reader.db.rpc('report_post', { p_thread: thread, p_reason: 'spoiler' })

  const at = async (user: typeof reader, position: number) => {
    const shelf = await addToShelf(user.db, { bookId: book, status: 'reading' })
    const section = unwrap(await connect().from('book_sections').select('id').eq('book_id', book).eq('position', position).single())
    await setPlace(user.db, { shelfEntryId: shelf.id, place: { sectionId: section.id } })
  }
  await Promise.all([at(reader, 1), at(author, 2)])
  await author.db.from('profiles').update({ show_shelves: true, show_progress: true, show_clubs: true }).eq('id', author.id)

  const threadPath = `/${lang}/clubs/${club}/threads/${thread}`
  await test.step('a guest who has not said where they are', async () => {
    await expectClean(request, `/${lang}/clubs/${club}`, 'Open to all')
    await expectClean(request, threadPath, clubName)
    await expectClean(request, `/${lang}/books/${book}`, bookTitle)
    await expectClean(request, `/${lang}/people/${author.id}`, bookTitle)
    await expectClean(request, `/${lang}/discover?q=${encodeURIComponent(bookTitle)}`, bookTitle)
    await expectClean(request, `/${lang}/discover?tab=clubs&q=${encodeURIComponent(clubName)}`, clubName)
    await expectClean(request, `/${lang}/sign-in?next=${encodeURIComponent(threadPath)}`, clubName)
  })

  await signIn(page, t, lang, reader)
  await test.step('a member one section behind', async () => {
    const mine = page.request
    await expectClean(mine, `/${lang}`, clubName)
    await expectClean(mine, `/${lang}/clubs/${club}`, 'Open to all')
    await expectClean(mine, `/${lang}/clubs/${club}/threads/new`, 'Part one')
    await expectClean(mine, threadPath, clubName)
    await expectClean(mine, `/${lang}/clubs/${club}/threads/${open}`, 'Open to all')
    await expectClean(mine, `/${lang}/activity`, clubName)
    await expectClean(mine, `/${lang}/books/${book}`, bookTitle)
    await expectClean(mine, `/${lang}/clubs/new?book=${book}`, bookTitle)
    await expectClean(mine, `/${lang}/people/${author.id}`, bookTitle)
  })

  await test.step('asking for it brings the words, so the checks above could have failed', async () => {
    for (const { text } of await responses(page.request, `${threadPath}?reveal=1`)) {
      for (const word of [WORDS.title, WORDS.body, WORDS.reply]) expect(text).toContain(word)
      // Revealed on the page is still not a page title: that would end up in tabs, history and link previews.
      expect(/<title>[^<]*ZZ/.test(text)).toBe(false)
    }
    const revealed = await responses(page.request, `/${lang}/clubs/${club}?reveal=${await clubSection(club, 2)}`)
    for (const { text } of revealed) expect(text).toContain(WORDS.title)
  })

  await test.step('a host behind their own members', async () => {
    await page.context().clearCookies()
    await signIn(page, t, lang, host)
    for (const tab of ['requests', 'reports', 'members', 'settings']) await expectClean(page.request, `/${lang}/clubs/${club}/manage?tab=${tab}`, clubName)
  })
})

test('every kind of response refuses framing, type guessing and search engines', async ({ request, lang }) => {
  const requests: [string, Record<string, string>][] = [
    [`/${lang}`, {}], [`/${lang}`, { rsc: '1' }], [`/${lang}/settings/account/delete`, {}], [`/${lang}/nope`, {}],
    ['/auth/confirm', {}], ['/art/mark.svg', {}],
  ]
  for (const [path, headers] of requests) {
    const response = await request.get(path, { headers, maxRedirects: 0 })
    expect(response.headers(), path).toMatchObject({
      'content-security-policy': "frame-ancestors 'none'", 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
      'x-robots-tag': 'noindex',
    })
  }
})

test('private pages are refused to others and never stored by shared caches', async ({ page, request, t, lang }) => {
  const [owner, other] = await Promise.all([newUser('Owner'), newUser('Other')])
  const shelf = await addToShelf(owner.db, { bookId: ANIMAL_FARM, status: 'reading' })
  const note = await saveThought(owner.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'ZZPRIVATENOTE', place: { label: 'x' } })

  await signIn(page, t, lang, other)
  for (const path of [`/${lang}/books/${ANIMAL_FARM}`, `/${lang}/people/${owner.id}`, `/${lang}/journal/${note.id}/share`, `/${lang}`]) {
    for (const { text } of await responses(page.request, path)) expect(text).not.toContain('ZZPRIVATENOTE')
  }
  expect((await page.request.get(`/${lang}/journal/${note.id}/share`)).status()).toBe(404)

  await page.context().clearCookies()
  await signIn(page, t, lang, owner)
  const mine = await page.request.get(`/${lang}/books/${ANIMAL_FARM}`)
  expect(await mine.text()).toContain('ZZPRIVATENOTE')
  expect(mine.headers()['cache-control']).toMatch(/private|no-store/)
  // The next visitor to the same address, signed out.
  expect(await (await request.get(`/${lang}/books/${ANIMAL_FARM}`)).text()).not.toContain('ZZPRIVATENOTE')
})
