import type { Page } from '@playwright/test'
import { ANIMAL_FARM, newUser, readingAt } from '../db/helpers'
import { expect, signIn, test } from './support'

// On a slow phone the page can be read and typed in seconds before its scripts run. Password managers fill it in just as early.
async function openWithoutScripts(page: Page, path: string) {
  let start = () => {}
  const started = new Promise<void>((resolve) => { start = resolve })
  await page.route('**/_next/static/chunks/*.js', async (route) => { await started; await route.continue() })
  await page.goto(path, { waitUntil: 'commit' })
  return async () => { start(); await page.waitForLoadState('networkidle') }
}

test('an email and password typed before the scripts run still sign the reader in', async ({ page, t, lang }) => {
  const reader = await newUser('Early Reader')
  const start = await openWithoutScripts(page, `/${lang}/sign-in`)
  await page.getByLabel(t('auth.email')).fill(reader.email)
  await page.getByLabel(t('auth.password'), { exact: true }).fill(reader.password)
  await start()
  await page.locator('form').getByRole('button', { name: t('auth.signIn'), exact: true }).click()
  await page.waitForURL(`**/${lang}`)
})

test('a thought typed before the scripts run is saved, at the chapter that was chosen', async ({ page, t, lang }) => {
  const reader = await newUser('Early Reader')
  await readingAt(reader, ANIMAL_FARM, 2)
  await signIn(page, t, lang, reader)
  const start = await openWithoutScripts(page, `/${lang}/books/${ANIMAL_FARM}`)
  const text = page.getByLabel(t('journal.textLabel'))
  const place = page.locator('form', { has: text }).getByRole('combobox')
  await text.fill('Typed early')
  await place.selectOption({ index: 5 })
  const chosen = await place.inputValue()
  await start()
  await expect(text).toHaveValue('Typed early')
  await expect(place).toHaveValue(chosen)
  await page.getByRole('button', { name: t('journal.save'), exact: true }).click()
  await expect(page.getByRole('listitem').getByText('Typed early')).toBeVisible()
  const { data } = await reader.db.from('journal_entries').select('body, book_section_id').single()
  expect(data).toEqual({ body: 'Typed early', book_section_id: chosen })
})

test('a box ticked before the scripts run is never shown as ticked when it is not recorded', async ({ page, t, lang }) => {
  await signIn(page, t, lang, await newUser('Early Reader'))
  const start = await openWithoutScripts(page, `/${lang}/settings/visibility`)
  const shelves = page.getByRole('checkbox', { name: t('settings.showShelves') })
  await shelves.check()
  await start()
  await expect(shelves).not.toBeChecked()
})
