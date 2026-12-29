import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { saveThought } from '@/server/journal'
import { ANIMAL_FARM, bookSection, join, newClub, newUser, readingAt } from '../db/helpers'
import { expect, expectNoSidewaysScroll, signIn, test } from './support'

const BEFORE_THE_FIRST_CLUB = 'http://127.0.0.1:3101'

test('the main button on the guest home leads to clubs', async ({ page, t, lang }) => {
  await newClub(await newUser('Host'))
  await page.goto(`/${lang}`)
  const headline = lang === 'ar' ? 'الكتب تحلى لما نقراها مع بعض' : 'Books are better when we read them together'
  await expect(page.getByRole('heading', { level: 1, name: headline })).toBeVisible()
  await page.getByRole('link', { name: t('home.explore') }).click()
  await page.waitForURL(`**/${lang}/discover?tab=clubs`)
  await expect(page.getByRole('link', { name: t('discover.tabClubs'), exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByLabel(t('discover.filterLanguage'))).toBeVisible()
})

test('before the first club, nobody is told that their search failed', async ({ page, t, lang }) => {
  await page.goto(`${BEFORE_THE_FIRST_CLUB}/${lang}`)
  await expect(page.getByRole('heading', { name: t('home.noClubsTitle') })).toBeVisible()
  await page.getByRole('link', { name: t('home.explore') }).click()
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: t('home.noClubsTitle') })).toBeVisible()
  await expect(main.getByText(t('discover.clubsEmptyBody'))).toBeVisible()
  await expect(main.getByText(t('discover.clubsEmptyTitle'))).toHaveCount(0)
  await expect(page.getByLabel(t('discover.filterLanguage'))).toHaveCount(0)
  await expectNoSidewaysScroll(page)
  // A guest may start here too; the page behind the button says that hosting needs an account.
  await main.getByRole('link', { name: t('nav.createClub') }).click()
  await expect(page.getByRole('heading', { name: t('createClub.signInTitle') })).toBeVisible()

  // Someone who did choose something is told about that choice, and can undo it.
  for (const query of ['q=zzzz', 'language=en']) {
    await page.goto(`${BEFORE_THE_FIRST_CLUB}/${lang}/discover?tab=clubs&${query}`)
    await expect(main.getByRole('heading', { name: t('discover.clubsEmptyTitle') })).toBeVisible()
    await expect(page.getByLabel(t('discover.filterLanguage'))).toBeVisible()
  }
})

test('trying too often says only that, not that something is wrong on our side', async ({ page, t, lang }) => {
  await page.goto(`/${lang}/sign-in`)
  await page.getByLabel(t('auth.email')).fill('too-often@test.local')
  await page.getByLabel(t('auth.password'), { exact: true }).fill('anything-at-all')
  await page.locator('form').getByRole('button', { name: t('auth.signIn'), exact: true }).click()
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(t('errors.rateLimited'))
  await expect(page.getByText(t('errors.generic'))).toHaveCount(0)
})

test('only a reader’s private words are in handwriting', async ({ page, t, lang }) => {
  const reader = await newUser('Handwriting Reader')
  const club = await newClub(await newUser('Host'))
  await join(reader, club)
  const shelf = await readingAt(reader, ANIMAL_FARM, 2)
  const thought = await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'The milk again', place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
  await signIn(page, t, lang, reader, `/${lang}/journal/${thought.id}/share`)
  const font = (words: ReturnType<Page['locator']>) => words.evaluate((e) => getComputedStyle(e).fontFamily.split(',')[0]?.toLowerCase() ?? '')
  expect(await font(page.getByText('The milk again', { exact: true }).first())).toContain('hand')
  expect(await font(page.getByLabel(t('share.textLabel')))).toContain('rubik')
  await page.getByRole('button', { name: t('share.publish', { club: 'نادي المزرعة' }) }).click()
  await page.getByRole('link', { name: t('share.viewInClub') }).click()
  for (const words of await page.getByRole('article').getByText('The milk again').all()) expect(await font(words)).toContain('rubik')
})

test('pages do not jump while they load, and ask no other site for anything', async ({ page, t, lang, baseURL }) => {
  const reader = await newUser('Steady Reader')
  await readingAt(reader, ANIMAL_FARM, 2)
  const elsewhere: string[] = []
  page.on('request', (request) => { if (!/^(data|blob):/.test(request.url()) && new URL(request.url()).origin !== baseURL) elsewhere.push(request.url()) })
  await page.addInitScript(() => {
    const seen = Object.assign(window, { shifts: [] as string[] }).shifts
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: { node: Element | null }[] })[]) {
        if (!entry.hadRecentInput && entry.value > 0.01) seen.push(`${entry.value.toFixed(3)} ${entry.sources?.map((s) => `${s.node?.nodeName}.${s.node?.className}`).join(' ')}`)
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  const steady = async (path: string) => {
    await page.goto(`/${lang}${path}`, { waitUntil: 'networkidle' })
    expect(await page.evaluate(() => (window as unknown as { shifts: string[] }).shifts), `what moved on ${path || 'home'}`).toEqual([])
  }
  await steady('')
  await steady(`/books/${ANIMAL_FARM}`)
  const { data: introduced } = await reader.db.rpc('create_book', {
    p_client_id: randomUUID(), p_title_ar: '', p_title_en: 'The Quiet Orchard', p_author_ar: '', p_author_en: `Known Writer ${Math.floor(Math.random() * 1e12)}`,
  }).throwOnError()
  await steady(`/books/${introduced}`) // The author arrives after the page.
  await expect(page.locator('.author')).toBeVisible()
  await signIn(page, t, lang, reader)
  await steady('')
  await steady(`/books/${ANIMAL_FARM}`)
  expect(elsewhere).toEqual([])
})
