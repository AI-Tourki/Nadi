import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { connect, newUser } from '../db/helpers'
import { expect, expectNoSidewaysScroll, signIn, test, type Lang, type T } from './support'

/** Letters nobody else has typed, so no earlier book is similar. */
const unheardOf = (lang: Lang) => {
  const letters = lang === 'ar' ? 'بتثجحخدذرزسشصضطظعغفقكلمنه' : 'bcdfghjklmnpqrstvwxz'
  return Array.from({ length: 14 }, () => letters[Math.floor(Math.random() * letters.length)]).join('')
}
const copies = async (lang: Lang, title: string) =>
  (await connect().from('books').select('id').eq(lang === 'ar' ? 'title_ar' : 'title_en', title)).data?.length
const fill = async (page: Page, t: T, lang: Lang, title: string) => {
  await page.goto(`/${lang}/books/new`)
  await page.getByLabel(t(lang === 'ar' ? 'addBook.titleAr' : 'addBook.titleEn')).fill(title)
  await page.getByLabel(t(lang === 'ar' ? 'addBook.authorAr' : 'addBook.authorEn')).fill(lang === 'ar' ? 'يوسف زيدان' : 'Youssef Ziedan')
  await page.getByLabel(t('addBook.sectionsUnknown')).check()
}
const onItsPage = async (page: Page, title: string) => {
  await page.waitForURL(/\/books\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
}

test('a book that nothing resembles is added at once', async ({ page, t, lang }) => {
  const title = unheardOf(lang)
  await signIn(page, t, lang, await newUser('Book Adder'))
  await fill(page, t, lang, title)
  await page.getByRole('button', { name: t('addBook.submit') }).click()
  await onItsPage(page, title)
  expect(await copies(lang, title)).toBe(1)
})

test('a book like another is added once the reader says it is different', async ({ page, t, lang }) => {
  const title = unheardOf(lang)
  const reader = await newUser('Book Adder')
  await reader.db.rpc('create_book', { p_client_id: randomUUID(), p_title_ar: title, p_title_en: title, p_author_ar: '', p_author_en: '' }).throwOnError()
  await signIn(page, t, lang, reader)
  await fill(page, t, lang, title)
  await page.getByRole('button', { name: t('addBook.submit') }).click()
  await expect(page.getByRole('heading', { name: t('addBook.similarTitle') })).toBeVisible()
  expect(await copies(lang, title)).toBe(1)
  await page.getByRole('button', { name: t('addBook.different') }).click()
  await onItsPage(page, title)
  expect(await copies(lang, title)).toBe(2)
})

test('pressing twice during either step sends each step once', async ({ page, t, lang }) => {
  const title = unheardOf(lang)
  await signIn(page, t, lang, await newUser('Impatient Adder'))
  await fill(page, t, lang, title)
  const sent: Promise<unknown>[] = []
  await page.route('**/books/new', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    sent.push(new Promise((resolve) => { setTimeout(resolve, 1000) }))
    await sent.at(-1)
    await route.continue()
  })
  // Straight to the element: Playwright would politely wait for a button that says it is busy.
  const press = () => page.locator('form button[type=submit]').evaluate((button: HTMLElement) => { button.click(); button.click() })
  await press()
  await expect.poll(() => sent.length).toBe(1)
  await press()
  await expect.poll(() => sent.length).toBe(2) // the check has answered and the book is being added
  await press()
  await onItsPage(page, title)
  expect(sent).toHaveLength(2)
  expect(await copies(lang, title)).toBe(1)
})

test('a book is added with numbered chapters or with named sections', async ({ page, t, lang }) => {
  await signIn(page, t, lang, await newUser('Orderly Adder'))
  const submit = page.getByRole('button', { name: t('addBook.submit') })
  const numbered = unheardOf(lang)
  await fill(page, t, lang, numbered)
  await page.getByLabel(t('addBook.sectionsChapters')).check()
  await submit.click()
  await expect(page.getByText(t('validation.numberRange', { min: 1, max: 200 }))).toBeVisible()
  await page.getByLabel(t('addBook.chapterCount')).fill('12')
  await submit.click()
  await onItsPage(page, numbered)
  await expect(page.getByText(t('book.sectionCount', { count: 12 }))).toBeVisible()

  const named = unheardOf(lang)
  await fill(page, t, lang, named)
  await page.getByLabel(t('addBook.sectionsNamed')).check()
  await page.getByLabel(t('addBook.sectionNames')).fill('Dawn\n\nالظهيرة\nDusk')
  await submit.click()
  await onItsPage(page, named)
  await expect(page.getByText(t('book.sectionCount', { count: 3 }))).toBeVisible()
})

test('a book introduces its author when it is surely them, and is never held up by Wikipedia', async ({ page, request, t, lang }) => {
  const reader = await newUser('Curious Reader')
  const add = async (author: string) => {
    const { data } = await reader.db.rpc('create_book', { p_client_id: randomUUID(), p_title_ar: '', p_title_en: 'The Quiet Orchard', p_author_ar: '', p_author_en: author }).throwOnError()
    return { author, path: `/${lang}/books/${data}` }
  }
  const number = Math.floor(Math.random() * 1e12)
  const [known, unknown] = [await add(`Known Writer ${number}`), await add(`Unheard Writer ${number}`)]

  await page.goto(known.path)
  const intro = page.getByRole('region', { name: known.author })
  await expect(intro).toContainText('<img src=x onerror=alert(1)> Keeps bees and writes novels. Lives by the sea.')
  await expect(intro).not.toContainText('Third sentence')
  await expect(intro.locator('img')).toHaveCount(0)
  await expect(intro.getByRole('link').first()).toHaveAttribute('href', `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(known.author.replaceAll(' ', '_'))}`)
  await expect(intro.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/')
  await expectNoSidewaysScroll(page)

  await page.goto(unknown.path)
  await expect(page.getByText(t('common.by', { author: unknown.author }))).toBeVisible()
  expect(await (await request.get(unknown.path)).text()).not.toContain('wikipedia.org')
})
