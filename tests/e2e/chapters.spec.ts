import { randomInt, randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { unwrap } from '@/lib/result'
import { addToShelf } from '@/server/shelf'
import { bookSection, clubSection, newThread, newUser, readingAt, type TestUser } from '../db/helpers'
import { expect, expectNoSidewaysScroll, person, signIn, test, type T } from './support'

const unheardOf = () => Array.from({ length: 14 }, () => 'bcdfghjklmnpqrstvwxz'[randomInt(20)]).join('')
async function addBook(user: TestUser, sections: object[] = []) {
  return unwrap(await user.db.rpc('create_book', { p_client_id: randomUUID(), p_title_ar: '', p_title_en: unheardOf(), p_author_ar: '', p_author_en: '', p_sections: sections as never }))
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const names = (page: Page, t: T) => page.getByLabel(t('addBook.sectionNames'))

test('a reader adds chapters to a book they added without them, corrects a typo, and finds them fixed once used', async ({ page, browser, t, lang, viewport }) => {
  const adder = await newUser('Chapter Adder')
  await signIn(page, t, lang, adder, `/${lang}/books/new`)
  await page.getByLabel(t('addBook.titleEn')).fill(unheardOf())
  await page.getByLabel(t('addBook.sectionsUnknown')).check()
  await button(page, t('addBook.submit')).click()
  await page.waitForURL(/\/books\/[0-9a-f-]{36}$/)
  const bookUrl = page.url(), book = bookUrl.slice(-36)
  await expect(page.getByText(t('book.sectionsUnset'))).toBeVisible()
  await button(page, t('status.add')).click()

  // Someone else is offered nothing, and is not stuck: their own words will do.
  const reader = await person(browser, 'Own Words', t, lang, { viewport })
  await reader.page.goto(bookUrl)
  await expect(reader.page.getByText(t('book.sectionsUnset'))).toBeVisible()
  await expect(button(reader.page, t('chapters.add'))).toHaveCount(0)
  await button(reader.page, t('status.add')).click()
  await reader.page.getByLabel(t('journal.textLabel')).fill('What a start')
  await reader.page.getByLabel(t('book.customPlace')).fill('the storm')
  await button(reader.page, t('journal.save')).click()
  await expect(reader.page.getByText(t('journal.saved', { section: 'the storm' }))).toBeVisible()

  await page.getByLabel(t('journal.textLabel')).fill('half a thought')
  await expect(button(page, t('chapters.add'))).toHaveAccessibleDescription(t('chapters.addNote'))
  await button(page, t('chapters.add')).click()
  await expect(page.getByText(t('chapters.everyone'))).toBeVisible()
  await button(page, t('common.save')).click()
  await expect(page.getByText(t('validation.numberRange', { min: 1, max: 200 }))).toBeVisible()
  await button(page, t('common.cancel')).click()
  await expect(button(page, t('chapters.add'))).toBeFocused()
  await button(page, t('chapters.add')).click()
  await page.getByLabel(t('addBook.sectionsNamed')).check()
  await names(page, t).fill('Arrival\nThe butler did ti\nالخاتمة')
  await page.getByLabel(t('section.mayReveal')).check()
  await expectNoSidewaysScroll(page)
  await button(page, t('common.save')).click()
  await expect(page.getByText(t('chapters.saved'))).toBeVisible()
  await expect(page.getByText(t('book.sectionCount', { count: 3 }))).toBeVisible()
  await expect(page.getByLabel(t('journal.textLabel'))).toHaveValue('half a thought')
  // The names stay hidden from whoever has not reached them, and the place can now be chosen.
  const places = page.getByLabel(t('journal.sectionLabel'), { exact: true }).locator('option')
  await expect(places.filter({ hasText: t('section.hiddenName', { number: 2 }) })).toHaveCount(1)
  await expect(page.getByText('butler')).toHaveCount(0)

  await button(page, t('chapters.edit')).click()
  await expect(names(page, t)).toHaveValue('Arrival\nThe butler did ti\nالخاتمة')
  await expect(page.getByLabel(t('section.mayReveal'))).toBeChecked()
  await names(page, t).fill('Arrival\nThe butler did it\nالخاتمة')
  await button(page, t('common.save')).click()
  await expect(page.getByText(t('chapters.saved'))).toBeVisible()
  await expect(button(page, t('chapters.edit'))).toBeVisible()

  // The other reader's words were left alone. They choose a real section, and that settles it.
  await reader.page.reload()
  await expect(button(reader.page, t('chapters.edit'))).toHaveCount(0)
  await expect(reader.page.getByText(t('progress.now', { section: 'the storm' }))).toBeVisible()
  await button(page, t('chapters.edit')).click()
  await names(page, t).fill('Too late')
  await button(reader.page, t('common.change')).click()
  await reader.page.getByRole('dialog').getByLabel(t('section.choose')).selectOption(await bookSection(book, 2))
  await button(reader.page, t('progress.update')).click()
  await expect(reader.page.getByText(t('progress.now', { section: 'The butler did it' }))).toBeVisible()

  await button(page, t('common.save')).click()
  await expect(page.getByRole('alert').filter({ hasText: t('chapters.fixed') })).toBeVisible()
  await expect(names(page, t)).toHaveValue('Too late')
  await page.reload()
  await expect(page.getByText(t('chapters.fixed'))).toBeVisible()
  await expect(button(page, t('chapters.edit'))).toHaveCount(0)
  await reader.context.close()
})

test('a page that was open while the chapters changed keeps the thought and asks for its section again', async ({ page, t, lang }) => {
  const [adder, reader] = await Promise.all([newUser('Corrector'), newUser('Slow Writer')])
  const book = await addBook(adder, [{ label_en: 'Frist' }, { label_en: 'Second' }])
  await addToShelf(reader.db, { bookId: book, status: 'reading' })
  await signIn(page, t, lang, reader, `/${lang}/books/${book}`)
  const section = page.getByLabel(t('journal.sectionLabel'), { exact: true })
  await page.getByLabel(t('journal.textLabel')).fill('Worth keeping')
  await section.selectOption({ label: 'Frist' })
  await adder.db.rpc('set_book_sections', { p_book: book, p_sections: [{ label_en: 'First' }, { label_en: 'Second' }] }).throwOnError()

  await button(page, t('journal.save')).click()
  await expect(page.getByText(t('journal.sectionsChanged'))).toBeVisible()
  await expect(page.getByLabel(t('journal.textLabel'))).toHaveValue('Worth keeping')
  await expect(section).toHaveValue('')
  await section.selectOption({ label: 'First' })
  await button(page, t('journal.save')).click()
  await expect(page.getByText(t('journal.saved', { section: 'First' }))).toBeVisible()
  expect((await reader.db.from('journal_entries').select('id')).data).toHaveLength(1)
})

test('a club made from chapters added this way still hides what a reader has not reached', async ({ page, t, lang }) => {
  const [host, reader] = await Promise.all([newUser('Late Host'), newUser('Early Reader')])
  const book = await addBook(host)
  await signIn(page, t, lang, host, `/${lang}/books/${book}`)
  await button(page, t('chapters.add')).click()
  await page.getByLabel(t('addBook.sectionsNamed')).check()
  await names(page, t).fill('Arrival\nZZSECRETNAME')
  await page.getByLabel(t('section.mayReveal')).check()
  await button(page, t('common.save')).click()
  await expect(page.getByText(t('chapters.saved'))).toBeVisible()
  await page.getByRole('link', { name: t('nav.createClub') }).click()
  await page.getByLabel(t('createClub.name')).fill('Made Later')
  await page.getByLabel(t('createClub.rules')).fill('Be kind.')
  await page.getByRole('group', { name: t('createClub.joinLegend') }).getByLabel(t('createClub.joinOpen')).check()
  await button(page, t('createClub.submit')).click()
  await page.waitForURL(/\/clubs\/[0-9a-f-]{36}\/created$/)
  const club = /clubs\/([0-9a-f-]{36})/.exec(page.url())?.[1] ?? ''
  await expect(newThread(host, club, 1, { title: 'Early talk' })).resolves.toBeTruthy()
  await newThread(host, club, 2, { title: 'ZZSECRETTITLE', body: 'ZZSECRETBODY' })
  await reader.db.rpc('join_club', { p_club: club }).throwOnError()
  await readingAt(reader, book, 1)
  expect(await clubSection(club, 2)).toBeTruthy()

  await page.context().clearCookies()
  await signIn(page, t, lang, reader, `/${lang}/clubs/${club}`)
  await expect(page.getByText('Early talk')).toBeVisible()
  for (const headers of [undefined, { rsc: '1' }]) {
    const text = await (await page.request.get(`/${lang}/clubs/${club}`, { headers })).text()
    expect(text).toContain('Early talk')
    expect(text).not.toContain('ZZSECRET')
  }
})
