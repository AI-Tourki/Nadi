import { randomUUID } from 'node:crypto'
import { ANIMAL_FARM, bookSection, LORD_OF_THE_RINGS, newUser, PRAYER_OF_ANXIETY } from '../db/helpers'
import { expect, signIn, test } from './support'

test('the club form keeps what was typed while the book is searched for, chosen and changed', async ({ page, t, lang }) => {
  const host = await newUser('Undecided Host')
  await signIn(page, t, lang, host, `/${lang}/clubs/new`)
  const name = `Book Last ${randomUUID().slice(0, 6)}`
  const other = lang === 'ar' ? 'en' : 'ar'
  await page.getByLabel(t('createClub.name')).fill(name)
  await page.getByLabel(t('createClub.description')).fill('Slowly, together.')
  await page.getByLabel(t('createClub.language'), { exact: true }).selectOption(other)
  await page.getByLabel(t('createClub.rules')).fill('One chapter a week.')
  await page.getByRole('group', { name: t('createClub.joinLegend') }).getByLabel(t('createClub.joinOpen')).check()
  await page.getByRole('group', { name: t('createClub.replyLegend') }).getByLabel(t('createClub.selectedMembers')).check()
  const kept = async () => {
    await expect(page.getByLabel(t('createClub.name'))).toHaveValue(name)
    await expect(page.getByLabel(t('createClub.description'))).toHaveValue('Slowly, together.')
    await expect(page.getByLabel(t('createClub.language'), { exact: true })).toHaveValue(other)
    await expect(page.getByLabel(t('createClub.rules'))).toHaveValue('One chapter a week.')
    await expect(page.getByRole('group', { name: t('createClub.joinLegend') }).getByLabel(t('createClub.joinOpen'))).toBeChecked()
    await expect(page.getByRole('group', { name: t('createClub.replyLegend') }).getByLabel(t('createClub.selectedMembers'))).toBeChecked()
  }
  const choose = async (words: string, book: string) => {
    await page.getByLabel(t('createClub.bookChoose')).fill(words)
    await page.getByRole('button', { name: t('home.searchButton') }).click()
    await page.waitForURL(/\/clubs\/new\?q=/)
    await kept()
    await page.locator(`main a[href$="book=${book}"]`).click()
    await page.waitForURL(`**/clubs/new?book=${book}`)
    await kept()
  }
  const change = async () => {
    await page.getByRole('link', { name: t('common.change') }).click()
    await expect(page.getByLabel(t('createClub.bookChoose'))).toBeVisible()
    await kept()
  }
  const stops = page.getByLabel(t('createClub.sectionName'))

  // A book without chapters: the host names the stops. Then two books that have their own.
  await choose('صلاة القلق', PRAYER_OF_ANXIETY)
  await stops.first().fill('My own stop')
  await change()
  await choose('animal farm', ANIMAL_FARM)
  await page.getByLabel(t('createClub.sectionsOwn')).check()
  await expect(stops).toHaveCount(10)
  await stops.first().fill('Renamed')
  await change()
  await choose('lord rings', LORD_OF_THE_RINGS)
  await expect(page.getByLabel(t('createClub.sectionsUseBook'))).toBeChecked()
  await page.getByLabel(t('createClub.sectionsOwn')).check()
  await expect(stops).toHaveCount(6)
  await expect(stops.first()).toHaveValue(lang === 'ar' ? 'الكتاب 1' : 'Book 1')
  // Looking around and coming back to the same book keeps the stops too.
  await stops.first().fill('The Shire')
  await change()
  await choose('lord rings', LORD_OF_THE_RINGS)
  await expect(stops.first()).toHaveValue('The Shire')

  await page.getByRole('button', { name: t('createClub.submit') }).click()
  await expect(page.getByRole('heading', { name: t('createClub.created', { club: name }) })).toBeVisible()
  const { data: club } = await host.db.from('clubs').select('book_id, description, language, rules, join_policy, reply_policy, club_sections(position, label_ar, label_en, book_section_id)')
    .eq('host_id', host.id).order('position', { referencedTable: 'club_sections' }).single()
  expect(club).toMatchObject({ book_id: LORD_OF_THE_RINGS, description: 'Slowly, together.', language: other, rules: 'One chapter a week.', join_policy: 'open', reply_policy: 'selected' })
  expect(club?.club_sections).toHaveLength(7)
  expect(club?.club_sections[1]).toMatchObject({ label_en: 'The Shire', book_section_id: await bookSection(LORD_OF_THE_RINGS, 1) })
  // Nothing about the club is left behind on the computer.
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('One chapter a week.')
})
