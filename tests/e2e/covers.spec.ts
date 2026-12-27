import { randomInt, randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { unwrap } from '@/lib/result'
import { addToShelf } from '@/server/shelf'
import { ANIMAL_FARM, asOwner, newClub, newUser, type TestUser } from '../db/helpers'
import { expect, expectNoSidewaysScroll, signIn, test } from './support'

// Open Library is played by open-library.mjs: the word in the title decides what it answers.
async function addBook(user: TestUser, word: 'Pictured' | 'Unknown' | 'Unanswered') {
  const title = `${word} ${randomInt(1_000_000, 99_999_999)}`
  const id = unwrap(await user.db.rpc('create_book', {
    p_client_id: randomUUID(), p_title_ar: '', p_title_en: title, p_author_ar: '', p_author_en: 'George Orwell', p_sections: [{ label_en: 'One' }],
  }))
  return { id, title }
}
/** The first: on the book page that is its own cover, and the club cards beside it show the book again. */
const chosenCover = (page: Page, book: string) => page.locator(`img[src^="/api/covers/${book}/"]`).first()

test.beforeEach(async ({ context }) => {
  context.on('request', (request) => {
    expect(new URL(request.url()).hostname, 'the browser contacts only NADI').toMatch(/^127\.0\.0\.1$|^$/)
  })
})

test('a reader finds a cover for a book they added, and everyone sees it', async ({ page, browser, t, lang, viewport, baseURL }) => {
  const reader = await newUser('Cover Finder')
  const { id, title } = await addBook(reader, 'Pictured')
  const club = await newClub(reader, { book: id })
  const shelf = await addToShelf(reader.db, { bookId: id, status: 'reading' })
  await signIn(page, t, lang, reader, `/${lang}/books/${id}`)
  await page.getByLabel(t('journal.textLabel')).fill('half a thought')
  const find = page.getByRole('button', { name: t('cover.find') })
  await expect(find).toHaveAccessibleDescription(t('cover.lookupNote'))
  await find.click()

  await expect(page.getByRole('heading', { level: 1, name: t('cover.heading', { title }) })).toBeVisible()
  await expect(page.getByText(t('cover.found', { count: 3 }))).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1) // the book page is out of the way
  const rows = page.locator('.candidates > li')
  await expect(rows.nth(1)).toContainText(t('cover.yearUnknown'))
  await expect(rows.nth(1)).toContainText(t('cover.editionUnknown'))

  // The third picture fails twice: it cannot be chosen until it has been seen.
  await rows.nth(2).scrollIntoViewIfNeeded()
  await expect(rows.nth(2)).toContainText(t('cover.imageFailedNote'))
  await expect(rows.nth(2).getByRole('button', { name: t('cover.use') })).toHaveCount(0)
  await rows.nth(2).getByRole('button', { name: t('common.retry') }).click()
  await expect(rows.nth(2).getByRole('button', { name: t('cover.use') })).toBeEnabled()
  await expectNoSidewaysScroll(page)

  // Keeping the drawn cover is one press, and what was typed is still there.
  await page.getByRole('button', { name: t('cover.keep') }).click()
  await expect(find).toBeFocused()
  await expect(page.getByLabel(t('journal.textLabel'))).toHaveValue('half a thought')
  await find.click()
  const use = rows.first().getByRole('button', { name: t('cover.use') })
  await expect(use).toHaveAccessibleDescription(/مزرعة الحيوان : رواية.*2014/)
  await use.click()

  await expect(page.getByText(t('cover.saved'))).toBeVisible()
  await expect(page.getByRole('button', { name: t('cover.change') })).toBeVisible()
  await expect(page.getByLabel(t('journal.textLabel'))).toHaveValue('half a thought')
  await expect(page.getByRole('link', { name: t('cover.source') })).toHaveAttribute('href', /^https:\/\/openlibrary\.org\/books\/OL\d+1M$/)
  await expect(chosenCover(page, id)).toBeVisible()
  // Searching twice, three previews and choosing: one question to Open Library.
  expect(asOwner(`select count(*) as searches from private.rate_events where action = 'cover_search' and user_id = '${reader.id}'`).toString()).toContain('"searches": 1')

  await reader.db.from('profiles').update({ show_shelves: true }).eq('id', reader.id)
  const seen = async (p: Page, path: string) => {
    await p.goto(`/${lang}${path}`)
    const cover = chosenCover(p, id)
    await cover.scrollIntoViewIfNeeded()
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth), { message: path }).toBeGreaterThan(0)
    return cover
  }
  for (const path of ['', `/clubs/new?book=${id}`]) await seen(page, path)
  unwrap(await reader.db.from('shelf_entries').update({ status: 'finished' }).eq('id', shelf.id).select('id').maybeSingle())
  await seen(page, `/books/${id}/reflection`)

  const context = await browser.newContext({ baseURL, viewport, locale: lang })
  const guest = await context.newPage()
  for (const path of [`/discover?q=${encodeURIComponent(title)}`, `/discover?tab=clubs&q=${encodeURIComponent(title)}`, `/clubs/${club}`, `/people/${reader.id}`]) {
    expect(await (await seen(guest, path)).getAttribute('loading'), path).toBe('lazy')
  }
  // The only cover there is also serves the other language, where the reader may choose another.
  const other = lang === 'ar' ? 'en' : 'ar'
  await guest.goto(`/${other}/books/${id}`)
  await expect(chosenCover(guest, id)).toHaveAttribute('src', new RegExp(`/${lang}\\?v=`))
  await context.close()
  await page.goto(`/${other}/books/${id}`)
  await expect(page.locator('[aria-describedby="cover-lookup"]')).toBeVisible()
})

test('only the reader who added a book is offered the search', async ({ page, browser, t, lang, baseURL }) => {
  const [adder, other] = await Promise.all([newUser('Adder'), newUser('Other')])
  const { id } = await addBook(adder, 'Pictured')
  await signIn(page, t, lang, other, `/${lang}/books/${id}`)
  const guest = await (await browser.newContext({ baseURL, locale: lang })).newPage()
  await guest.goto(`/${lang}/books/${id}`)
  for (const p of [page, guest]) {
    await expect(p.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(p.getByRole('button', { name: t('cover.find') })).toHaveCount(0)
  }
  await guest.context().close()
})

test('finding nothing, no answer and too many tries each say so and lead back', async ({ page, t, lang }) => {
  const reader = await newUser('Unlucky')
  const [unknown, unanswered] = await Promise.all([addBook(reader, 'Unknown'), addBook(reader, 'Unanswered')])
  const find = page.getByRole('button', { name: t('cover.find') })
  const back = page.getByRole('button', { name: t('cover.backToBook') })
  const retry = page.getByRole('button', { name: t('common.retry') })
  await signIn(page, t, lang, reader, `/${lang}/books/${unknown.id}`)
  await find.click()
  await expect(page.getByRole('heading', { name: t('cover.emptyTitle') })).toBeVisible()
  await expect(retry).toHaveCount(0)
  await back.click()
  await expect(find).toBeFocused()

  await page.goto(`/${lang}/books/${unanswered.id}`)
  await find.click()
  await expect(page.getByRole('alert').filter({ hasText: t('cover.unavailableTitle') })).toBeVisible()
  await expect(back).toBeVisible()
  asOwner(`insert into private.rate_events (user_id, action) select '${reader.id}', 'cover_search' from generate_series(1, 30)`)
  await retry.click()
  await expect(page.getByText(t('cover.tooManyTitle'))).toBeVisible()
  await expect(retry).toHaveCount(0)
  await back.click()
  await expect(page.locator('.book-head .cover')).toBeVisible()
})

test('a wrong cover can be changed or taken back, but a takedown cannot be undone', async ({ page, t, lang }) => {
  const reader = await newUser('Wrong Tap')
  const { id } = await addBook(reader, 'Pictured')
  const change = page.getByRole('button', { name: t('cover.change') })
  const use = page.locator('.candidates > li').getByRole('button', { name: t('cover.use') })
  const restore = page.getByRole('button', { name: t('cover.restore') })
  const drawn = page.locator('.book-head .w > .cover:not(.real)')
  await signIn(page, t, lang, reader, `/${lang}/books/${id}`)
  await page.getByRole('button', { name: t('cover.find') }).click()
  await expect(page.getByRole('button', { name: t('cover.keep') })).toBeVisible()
  await expect(restore).toHaveCount(0)
  await use.nth(0).click()
  await expect(page.getByText(t('cover.saved'))).toBeVisible()
  const first = await chosenCover(page, id).getAttribute('src')

  await change.click()
  await use.nth(1).click()
  await expect(page.getByText(t('cover.saved'))).toBeVisible()
  await expect(chosenCover(page, id)).not.toHaveAttribute('src', first ?? '')

  // Looking and leaving changes nothing.
  await change.click()
  await page.getByRole('button', { name: t('cover.backToBook') }).click()
  await expect(change).toBeFocused()
  await expect(chosenCover(page, id)).toBeVisible()

  await change.click()
  await restore.click()
  await expect(page.getByText(t('cover.restored'))).toBeVisible()
  await expect(drawn).toBeVisible()
  await page.reload()
  await expect(drawn).toBeVisible()

  // A save that fails says so, and the cover stays available.
  const find = page.getByRole('button', { name: t('cover.find') })
  await find.click()
  await expect(use.nth(0)).toBeEnabled()
  await page.route('**/books/**', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()))
  await use.nth(0).click()
  await expect(page.getByRole('alert').filter({ hasText: t('cover.saveFailed') })).toBeVisible()
  await page.unroute('**/books/**')
  await use.nth(0).click()
  await expect(page.getByText(t('cover.saved'))).toBeVisible()

  // The owner takes it down while the reader has the list open.
  await change.click()
  await expect(use.nth(0)).toBeEnabled()
  asOwner(`update public.book_covers set removed_at = now() where book_id = '${id}' and language = '${lang}' and removed_at is null and undone_at is null`)
  await use.nth(0).click()
  await expect(page.getByRole('alert').filter({ hasText: t('cover.removed') })).toBeVisible()
  await page.reload()
  await expect(drawn).toBeVisible()
  await find.click()
  await expect(page.getByText(t('cover.found', { count: 2 }))).toBeVisible()
})

test('taking back one language leaves the cover chosen for the other', async ({ page, t, lang }) => {
  const reader = await newUser('Two Languages')
  const { id } = await addBook(reader, 'Unknown')
  for (const [language, cover] of [['ar', 11], ['en', 12]] as const) {
    await reader.db.rpc('set_book_cover', { p_book: id, p_language: language, p_cover_id: cover, p_source: 'books/OL1M' }).throwOnError()
  }
  await signIn(page, t, lang, reader, `/${lang}/books/${id}`)
  await page.getByRole('button', { name: t('cover.change') }).click()
  // Nothing found this time, and undoing still works.
  await expect(page.getByText(t('cover.emptyBodyChosen'))).toBeVisible()
  await page.getByRole('button', { name: t('cover.restoreOther') }).click()
  await expect(page.getByText(t('cover.restoredOther'))).toBeVisible()
  await expect(chosenCover(page, id)).toHaveAttribute('src', new RegExp(`/${lang === 'ar' ? 'en' : 'ar'}\\?v=`))
})

test('a slow or failed cover never holds up the page or moves it', async ({ page, t, lang }) => {
  const reader = await newUser('Slow Line')
  const { id, title } = await addBook(reader, 'Pictured')
  await reader.db.rpc('set_book_cover', { p_book: id, p_language: lang, p_cover_id: 12, p_source: 'books/OL12M' }).throwOnError()
  let fail = () => {}
  const held = new Promise<void>((resolve) => { fail = resolve })
  await page.route('**/api/covers/**', async (route) => { await held; await route.abort() })
  await page.goto(`/${lang}/books/${id}`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByRole('link', { name: t('book.guestAction') })).toBeVisible()
  const frame = page.locator('.book-head .w > .cover')
  const waiting = await frame.boundingBox()
  fail()
  await expect(frame.locator('span').first()).toContainText(title) // the label of the drawn cover
  expect(await frame.boundingBox()).toEqual(waiting)
})

test('anyone can see how to ask for a cover to be removed', async ({ page, t, lang }) => {
  await page.goto(`/${lang}/books/${ANIMAL_FARM}`)
  await page.getByRole('button', { name: t('cover.removalLink') }).click()
  const dialog = page.getByRole('dialog', { name: t('cover.removalTitle') })
  await expect(dialog).toContainText('rights@example.org')
  await expectNoSidewaysScroll(page)
  await dialog.getByRole('button', { name: t('common.close') }).click()
  await expect(dialog).toBeHidden()
})
