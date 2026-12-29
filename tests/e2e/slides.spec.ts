import { expect, expectNoSidewaysScroll, test } from './support'

const names = ['home.howName', 'home.talkName', 'home.safeName', 'home.hostName'] as const

test('the slides on the guest home should move the way the page reads', async ({ page, t, lang }) => {
  await page.clock.install()
  await page.goto(`/${lang}`)
  const section = page.getByRole('region', { name: t('home.slides') })
  const tab = (key: (typeof names)[number]) => section.getByRole('button', { name: t(key), exact: true })
  const offset = () => section.locator('.slides').evaluate((e) => Math.round(e.scrollLeft / e.clientWidth))
  const way = lang === 'ar' ? -1 : 1
  // The slides wait under a pointer, so leave room above them for it to rest.
  await section.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 80))
  await page.mouse.move(0, 0)
  await page.clock.runFor(8000)
  await expect(tab(names[1])).toHaveAttribute('aria-current', 'true')
  expect(await offset()).toBe(way)

  await section.getByRole('button', { name: t('home.next') }).click()
  await expect(tab(names[2])).toHaveAttribute('aria-current', 'true')
  await expect.poll(offset).toBe(way * 2)
  // A visitor who steers is not moved on again.
  await page.mouse.move(0, 0)
  await page.clock.runFor(20000)
  await expect(tab(names[2])).toHaveAttribute('aria-current', 'true')

  await tab(names[3]).click()
  await expect(section.getByRole('link', { name: t('home.hostButton') })).toBeInViewport()
  await expectNoSidewaysScroll(page)
})

test('the slides should stay still when less motion is asked for', async ({ page, t, lang }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await page.goto(`/${lang}`)
  const section = page.getByRole('region', { name: t('home.slides') })
  await section.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await page.clock.runFor(20000)
  await expect(section.getByRole('button', { name: t(names[0]), exact: true })).toHaveAttribute('aria-current', 'true')
  await expect(section.getByRole('button', { name: t('home.pause') })).toHaveCount(0)
})
