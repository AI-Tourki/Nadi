import { randomInt, randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { unwrap } from '@/lib/result'
import { ANIMAL_FARM, newUser } from '../db/helpers'
import { expect, test } from './support'

const FILE = 'public/art/covers/animal-farm-en.webp'
const API = '**/api/covers/**'

/** Books that share a word nobody else has used, each with a chosen cover. The last digit tells open-library.mjs what to do. */
async function booksWithCovers(count: number, kind = 2) {
  const reader = await newUser('Cover Owner')
  // Letters only: search forgives small differences, and numbered words would find each other's books.
  const word = Array.from({ length: 14 }, () => 'bcdfghjklmnpqrstvwxz'[randomInt(20)]).join('')
  const ids: string[] = []
  for (let i = 0; i < count; i++) {
    const id = unwrap(await reader.db.rpc('create_book', { p_client_id: randomUUID(), p_title_ar: '', p_title_en: `${word} ${i + 1}`, p_author_ar: '', p_author_en: '' }))
    for (const language of ['ar', 'en']) {
      await reader.db.rpc('set_book_cover', { p_book: id, p_language: language, p_cover_id: randomInt(1_000_000, 99_999_999) * 10 + kind, p_source: 'books/OL1M' }).throwOnError()
    }
    ids.push(id)
  }
  return { word, ids }
}
/** Holds every matching picture until released, then answers. */
async function hold(page: Page, url: string, answer: 'picture' | 'missing') {
  const asked: string[] = []
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route(url, async (route) => {
    asked.push(route.request().url())
    await held
    await (answer === 'picture' ? route.fulfill({ path: FILE }) : route.fulfill({ status: 404, headers: { 'cache-control': 'public, max-age=60' } }))
  })
  return { asked, release }
}
const frameOf = (page: Page) => page.locator('.book-head .w > .cover')
const spinning = (within: Locator) => within.evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity && a.playState === 'running').length)
/** False while the browser skips the waiting layer altogether: not laid out, not painted, its animations not advanced. */
const drawn = (within: Locator) => within.locator('.spin').evaluate((e) => e.checkVisibility({ contentVisibilityAuto: true }))
const loaded = (img: Locator) => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0 && getComputedStyle(e).opacity === '1')

for (const kept of [false, true]) {
  test(`a slow ${kept ? 'cover of ours' : 'chosen cover'} waits over NADI’s poster, then takes its place without moving anything`, async ({ page, request, lang }) => {
    const id = kept ? ANIMAL_FARM : (await booksWithCovers(1)).ids[0]
    const { asked, release } = await hold(page, kept ? '**/art/covers/animal-farm-*' : API, 'picture')
    // The very first paint, before any script, already has the poster under the picture.
    expect(await (await request.get(`/${lang}/books/${id}`)).text()).toMatch(/class="cover real unknown"><span class="behind coming" aria-hidden="true"><svg/)
    await page.goto(`/${lang}/books/${id}`, { waitUntil: 'domcontentloaded' })
    const frame = frameOf(page)
    await expect(frame).toHaveClass(/loading/)
    await expect(frame.locator('.behind .lettering')).toBeVisible()
    await expect(frame.locator('.spin')).toHaveCSS('opacity', '1')
    expect(await spinning(frame)).toBe(3) // the poster, its title and the ring
    const [box, below] = [await frame.boundingBox(), await page.locator('.cols').boundingBox()]

    release()
    await expect(frame).toHaveClass(/shown/)
    await expect(frame.locator('.behind')).toHaveCount(0)
    expect(await loaded(frame.locator('img'))).toBe(true)
    expect([await frame.boundingBox(), await page.locator('.cols').boundingBox()]).toEqual([box, below])
    // Club cards on the page may show the book's other edition. This one is asked for once.
    const own = await frame.locator('img').evaluate((img: HTMLImageElement) => img.src)
    expect(asked.filter((url) => url === own)).toHaveLength(1)
  })
}

test('covers that never come are each asked for twice, then the posters stay', async ({ page, lang }) => {
  const { word, ids } = await booksWithCovers(3)
  const { asked, release } = await hold(page, API, 'missing')
  await page.goto(`/${lang}/discover?q=${word}`, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.books .spin')).toHaveCount(3)
  release()
  await expect(page.locator('.books .spin')).toHaveCount(0)
  await expect(page.locator('.books a > .cover:not(.real)')).toHaveCount(3)
  await page.waitForTimeout(1500) // long enough for a third request, if anything would send one
  for (const id of ids) {
    expect(asked.filter((url) => url.includes(id)).map((url) => /&retry=1$/.test(url))).toEqual([false, true])
  }
})

test('the second try gets past the cached failure and brings the cover', async ({ page, lang }) => {
  // No interception here: the browser's own cache is on, and holds the first 404 for a minute.
  const { ids } = await booksWithCovers(1, 4)
  await page.goto(`/${lang}/books/${ids[0]}`)
  await expect(frameOf(page)).toHaveClass(/shown/)
  await expect(frameOf(page).locator('img')).toHaveAttribute('src', /&retry=1$/)
})

test('a cover seen before appears without the waiting signs', async ({ page, lang }) => {
  const { word, ids } = await booksWithCovers(1)
  const path = `/${lang}/books/${ids[0]}`
  await page.goto(path)
  await expect(frameOf(page)).toHaveClass(/shown/)
  await page.addInitScript(() => {
    const seen = Object.assign(window, { flashes: [] as string[] }).flashes
    const watch = () => {
      for (const frame of document.querySelectorAll('.cover.real')) {
        const spin = frame.querySelector('.spin')
        // Behind a picture that has arrived, nobody sees it.
        if (spin && Number(getComputedStyle(spin).opacity) > 0 && !frame.querySelector<HTMLImageElement>(':scope > img')?.complete) seen.push('spinner')
      }
      if (document.querySelector('.cover.fading')) seen.push('fade')
      requestAnimationFrame(watch)
    }
    watch()
  })
  const flashes = () => page.evaluate(() => (window as unknown as { flashes: string[] }).flashes)
  await page.goto(path)
  await expect(frameOf(page)).toHaveClass(/shown/)
  expect(await flashes()).toEqual([])
  // And when moving within the app.
  await page.goto(`/${lang}/discover?q=${word}`)
  await expect(page.locator('.books .cover.shown')).toHaveCount(1)
  await page.locator('.books a').click()
  await expect(frameOf(page)).toHaveClass(/shown/)
  expect(await flashes()).toEqual([])
})

test('a cover far below costs nothing until it is near', async ({ page, lang }) => {
  const { word } = await booksWithCovers(1)
  const { asked, release } = await hold(page, API, 'picture')
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.head) return
      observer.disconnect()
      document.head.append(Object.assign(document.createElement('style'), { textContent: '.books{margin-block-start:9000px!important}' }))
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto(`/${lang}/discover?q=${word}`)
  const frame = page.locator('.books a > .cover')
  await expect(frame).toHaveClass(/loading/)
  await page.waitForTimeout(500)
  expect(asked).toEqual([])
  expect(await drawn(frame)).toBe(false)
  await frame.scrollIntoViewIfNeeded()
  await expect.poll(() => asked.length).toBe(1)
  await expect.poll(() => drawn(frame)).toBe(true)
  release()
  await expect(frame).toHaveClass(/shown/)
})

test('with reduced motion a still clock says that the cover is on its way', async ({ page, lang }) => {
  const { ids } = await booksWithCovers(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { release } = await hold(page, API, 'picture')
  await page.goto(`/${lang}/books/${ids[0]}`, { waitUntil: 'domcontentloaded' })
  const frame = frameOf(page)
  await expect(frame.locator('.spin')).toHaveCSS('opacity', '1')
  await expect(frame.locator('.spin .i')).toBeVisible()
  expect(await spinning(frame)).toBe(0)
  release()
  await expect.poll(() => loaded(frame.locator(':scope > img'))).toBe(true)
  await expect(frame.locator('.spin')).toHaveCount(0)
})

test('without JavaScript the cover still shows', async ({ browser, baseURL, lang }) => {
  const { ids } = await booksWithCovers(1)
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto(`/${lang}/books/${ids[0]}`)
  const frame = frameOf(page)
  await expect.poll(() => loaded(frame.locator(':scope > img'))).toBe(true)
  await expect(frame.locator('.spin')).toBeHidden()
  await context.close()
})
