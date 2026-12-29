import { randomInt, randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import sharp from 'sharp'
import { unwrap } from '@/lib/result'
import { asOwner, newUser, type TestUser } from '../db/helpers'
import { expect, expectNoSidewaysScroll, person, signIn, test } from './support'

const addBook = async (user: TestUser) => unwrap(await user.db.rpc('create_book', {
  p_client_id: randomUUID(), p_title_ar: '', p_title_en: `Unknown ${randomInt(1_000_000, 99_999_999)}`, p_author_ar: '', p_author_en: 'Test Author',
}))
/** A phone's photo of a book: 12 megapixels, more than a request may carry, on its side, with the place written into it. */
const phonePhoto = async () => {
  const grain = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#b22', noise: { type: 'gaussian', mean: 128, sigma: 40 } } })
    .withExif({ IFD0: { Make: 'ZZPHONE' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '29/1 22/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg({ quality: 88 }).toBuffer()
  return { name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: grain }
}
const shown = (page: Page, book: string) => page.locator(`.book-head img[src^="/api/covers/${book}/"]`)
const arrived = (page: Page, book: string) => expect.poll(() => shown(page, book).evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([600, 800])

test('a reader uploads a phone photo as the cover, and everyone sees it', async ({ page, browser, t, lang, viewport, baseURL }) => {
  const reader = await newUser('Cover Uploader'), id = await addBook(reader), path = `/${lang}/books/${id}`
  const photo = await phonePhoto()
  expect(photo.buffer.length).toBeGreaterThan(5 * 1024 * 1024)
  await signIn(page, t, lang, reader, path)
  await page.getByLabel(t('cover.upload')).setInputFiles(photo)
  await expect(page.getByRole('heading', { level: 1, name: /Unknown/ })).toBeVisible()
  await expect(page.getByText(t('cover.uploadNote'))).toBeVisible()
  await expect(page.getByText(t('cover.uploadShape'))).toBeVisible()
  await expectNoSidewaysScroll(page)
  // Nothing is public until it is confirmed, and going back changes nothing.
  await page.getByRole('button', { name: t('cover.backToBook') }).click()
  await expect(page.getByLabel(t('cover.upload'))).toBeFocused()
  await expect(shown(page, id)).toHaveCount(0)

  await page.getByLabel(t('cover.upload')).setInputFiles(photo)
  await page.getByRole('button', { name: t('cover.use') }).click()
  await expect(page.getByText(t('cover.saved'))).toBeVisible()
  await arrived(page, id)
  await page.reload()
  await arrived(page, id)
  await expect(page.getByText(t('cover.uploadedSource'))).toBeVisible()

  const second = await person(browser, 'Second Reader', t, lang, { viewport })
  const guest = await browser.newContext({ baseURL, viewport, locale: lang })
  for (const p of [second.page, await guest.newPage()]) {
    await p.goto(path)
    await arrived(p, id)
    await expect(p.getByLabel(t('cover.upload'))).toHaveCount(0)
    await expect(p.getByRole('button', { name: t('cover.restore') })).toHaveCount(0)
  }
  const served = await (await page.request.get(await shown(page, id).getAttribute('src') ?? '')).body()
  expect([served.includes('ZZPHONE'), (await sharp(served).metadata()).exif]).toEqual([false, undefined])
  await Promise.all([second.context.close(), guest.close()])

  await page.getByRole('button', { name: t('cover.restore') }).click()
  await expect(page.getByText(t('cover.restored'))).toBeVisible()
  await expect(shown(page, id)).toHaveCount(0)
})

test('what is not a picture is refused before it is sent, and the good one stays', async ({ page, t, lang }) => {
  const reader = await newUser('Wrong File'), id = await addBook(reader)
  const sent: string[] = []
  page.on('request', (r) => { if (r.method() === 'POST') sent.push(r.url()) })
  await signIn(page, t, lang, reader, `/${lang}/books/${id}`)
  sent.length = 0
  await page.getByLabel(t('cover.upload')).setInputFiles({ name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<svg onload="alert(1)"/>') })
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(t('settings.photoWrongType'))
  await expect(page.getByRole('button', { name: t('cover.use') })).toHaveCount(0)
  await page.getByLabel(t('cover.uploadAnother')).setInputFiles('public/art/covers/animal-farm-en.webp')
  await expect(page.getByRole('button', { name: t('cover.use') })).toBeVisible()
  await page.getByLabel(t('cover.uploadAnother')).setInputFiles({ name: 'big.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(20 * 1024 * 1024 + 1) })
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(t('cover.uploadTooLarge', { size: 20 }))
  await expect(page.getByRole('button', { name: t('cover.use') })).toBeVisible()
  expect(sent).toEqual([])
})

test('upload is there when the search finds nothing, and closed after a takedown', async ({ page, t, lang }) => {
  const reader = await newUser('Taken Down'), id = await addBook(reader)
  await signIn(page, t, lang, reader, `/${lang}/books/${id}`)
  await page.getByRole('button', { name: t('cover.find') }).click()
  await expect(page.getByRole('heading', { name: t('cover.emptyTitle') })).toBeVisible()
  const upload = page.locator('.finding').getByLabel(t('cover.upload'))
  await upload.setInputFiles('public/art/covers/animal-farm-en.webp')
  await page.getByRole('button', { name: t('cover.use') }).click()
  await expect(page.getByText(t('cover.saved'))).toBeVisible()
  asOwner(`update public.book_covers set removed_at = now() where book_id = '${id}'`)
  await page.reload()
  await expect(shown(page, id)).toHaveCount(0)
  await page.getByLabel(t('cover.upload')).setInputFiles('public/art/covers/animal-farm-en.webp')
  await page.getByRole('button', { name: t('cover.use') }).click()
  await expect(page.getByText(t('cover.uploadClosed'))).toBeVisible()
  await expect(page.getByRole('button', { name: t('cover.use') })).toHaveCount(0)
  await page.getByRole('button', { name: t('cover.backToBook') }).click()
  await expect(page.locator('.book-head .cover').first()).toBeVisible()
})
