import { test as base, expect, type Browser, type Page } from '@playwright/test'
import { createTranslator } from 'next-intl'
import ar from '../../messages/ar.json' with { type: 'json' }
import en from '../../messages/en.json' with { type: 'json' }
import { newUser, type TestUser } from '../db/helpers'

export type Lang = 'ar' | 'en'
/** The interface's own copy, so a test reads the same words a person does. */
export const translator = (lang: Lang) => createTranslator({ locale: lang, messages: lang === 'ar' ? (ar as typeof en) : en })
export type T = ReturnType<typeof translator>

export const test = base.extend<{ lang: Lang; t: T }>({
  lang: async ({ locale }, use) => use(locale === 'ar' ? 'ar' : 'en'),
  t: async ({ lang }, use) => use(translator(lang)),
  page: async ({ page }, use) => {
    const problems = watch(page)
    await use(page)
    expect(problems, 'errors in the browser console').toEqual([])
  },
})
export { expect }

function watch(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    // Requests a test aborts on purpose are reported here too, and so are covers that Open Library does not have.
    if (message.type() === 'error' && !message.text().includes('net::ERR_FAILED') && !message.location().url.includes('/api/covers/')) problems.push(message.text())
  })
  return problems
}

export async function signIn(page: Page, t: T, lang: Lang, user: Pick<TestUser, 'email' | 'password'>, next = `/${lang}`) {
  await page.goto(`/${lang}/sign-in?next=${encodeURIComponent(next)}`)
  await page.getByLabel(t('auth.email')).fill(user.email)
  await page.getByLabel(t('auth.password'), { exact: true }).fill(user.password)
  await page.locator('form').getByRole('button', { name: t('auth.signIn'), exact: true }).click()
  await page.waitForURL((url) => url.pathname + url.search === next)
}

/** A separate person with their own browser session. */
export async function person(browser: Browser, name: string, t: T, lang: Lang, use: { viewport: { width: number; height: number } | null }) {
  const user = await newUser(name)
  const context = await browser.newContext({ locale: lang, viewport: use.viewport })
  const page = await context.newPage()
  await signIn(page, t, lang, user)
  return { user, page, context }
}

/** Nothing may stick out sideways, at any width. */
export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth <= width) return []
    return [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > width + 1 || r.left < -1 })
      .slice(0, 5).map((e) => `${e.tagName}.${e.className}`)
  })
  expect(overflow).toEqual([])
}
