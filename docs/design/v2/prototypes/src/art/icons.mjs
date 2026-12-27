// Makes favicon.ico (16, 32 and 48px) and apple-touch-icon.png from the drawings in ../icons.mjs.
// Run from the repo root: node docs/design/v2/prototypes/src/art/icons.mjs
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { favicon, touch } from '../icons.mjs'

const out = new URL('../../assets/art/', import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' })
const png = async (svg, size) => {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<body style="margin:0"><img width="${size}" height="${size}" style="display:block" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`)
  await page.waitForFunction(() => document.images[0].complete)
  return page.screenshot({ omitBackground: true })
}
writeFileSync(new URL('apple-touch-icon.png', out), await png(touch, 180))
const sizes = [16, 32, 48], images = await Promise.all(sizes.map(n => png(favicon, n)))
await browser.close()

const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let offset = head.length
sizes.forEach((n, i) => {
  const at = 6 + 16 * i
  head.writeUInt8(n, at)
  head.writeUInt8(n, at + 1)
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(images[i].length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += images[i].length
})
writeFileSync(new URL('favicon.ico', out), Buffer.concat([head, ...images]))
