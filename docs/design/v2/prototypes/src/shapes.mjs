// Torn paper, marker strokes and fallback covers, all generated. Same seed, same shape, so nothing changes between visits.
export const C = { paper: '#fff8ee', sheet: '#fffdf9', ink: '#0e0b1f', soft: '#4b4660', blue: '#1a1af0', blueDeep: '#0f0fb3', lime: '#c6f91f', shared: '#ecfac0', violet: '#6a35f2', private: '#e8e0ff', error: '#b80f2e', errorTint: '#ffe3e0',
  // Printing inks for covers and club patches only.
  tomato: '#ff5436', mint: '#9fe0bd', lilac: '#b79cf5', sand: '#efd9a7' }

export const hash = s => [...String(s)].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261)
const rng = seed => { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const r1 = n => Math.round(n * 10) / 10

/** A noise that repeats after `n` samples, so a torn edge can tile. */
const noise = (n, seed, octaves) => {
  const r = rng(seed), out = Array(n).fill(0)
  for (const [cells, amp] of octaves) {
    const v = Array.from({ length: cells }, () => r() * 2 - 1)
    for (let i = 0; i < n; i++) { const p = i / n * cells, a = Math.floor(p), f = p - a, e = f * f * (3 - 2 * f); out[i] += amp * (v[a % cells] * (1 - e) + v[(a + 1) % cells] * e) }
  }
  return out
}

/** A torn scrap: coloured paper with its white fibre showing unevenly along the tear. */
export const scrap = (seed, w, h, color, { grain = true, inner = '', rough = 1 } = {}) => {
  const n = 220, r = rng(seed), a = noise(n, seed, [[7, 9 * rough], [23, 4 * rough], [90, 1.6]]), fib = noise(n, seed + 5, [[11, 3.4], [60, 1.6]])
  const lean = [r(), r(), r(), r()].map(v => (v - .5) * h * .07)
  const at = (i, d) => {
    const p = i / n * 4, side = Math.floor(p), f = p - side, m = 15 - d
    if (side === 0) return [m + f * (w - 2 * m), m + lean[0] * f + a[i]]
    if (side === 1) return [w - m + a[i], m + lean[0] + f * (h - 2 * m - lean[0])]
    if (side === 2) return [w - m - f * (w - 2 * m), h - m + lean[2] * f * (1 - f) * 2 + a[i]]
    return [m + a[i], h - m - f * (h - 2 * m)]
  }
  const path = off => 'M' + Array.from({ length: n }, (_, i) => at(i, off(i)).map(r1).join(' ')).join('L') + 'Z'
  return `<svg class="scrap" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${path(i => 4 + Math.max(0, fib[i] + 1.5))}" fill="#fffdf9"/><path d="${path(() => 0)}" fill="${color}"/>${grain ? `<path d="${path(() => 0)}" fill="url(#grain)"/>` : ''}${inner}</svg>`
}

/** One tile of a tear, as a CSS mask. The two sides of a seam are cut from the same line, so the halves fit. */
const P = 420
export const tear = (axis, side, layer) => {
  const n = 105, a = noise(n, 41, [[5, 4.2], [17, 2.6], [52, 1.2]]), fib = noise(n, 77, [[9, 2.2], [40, 1.2]])
  const edge = i => 10 + a[i % n] + (layer === 'rim' ? 0 : (side === 'end' ? -1 : 1) * (2.6 + Math.max(-1.4, fib[i % n])))
  const pts = Array.from({ length: n + 1 }, (_, i) => [edge(i), i / n * P]), base = side === 'end' ? 1 : 21
  const line = [[base, 0], ...pts, [base, P]].map(([x, y]) => (axis === 'y' ? [x, y] : [y, x]).map(r1).join(' ')).join('L')
  const [w, h] = axis === 'y' ? [22, P] : [P, 22]
  return uri(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><path d='M${line}Z'/></svg>`)
}
const uri = svg => `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, "'")}")`

/** A marker stroke in three pieces: only the middle stretches, so the ends keep their shape under any word. */
const stroke = (w, h, d, flip) => uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><path fill='${C.lime}'${flip ? ` transform='translate(${w} 0) scale(-1 1)'` : ''} d='${d}'/></svg>`)
export const strokes = flip => ({
  // The underline rises from its start to its end, so a long word gets a gentle slope and a short one a steeper flick.
  'u-start': stroke(24, 20, 'M25 7.600C17 8 8 8.800 2.500 9.600C.2 11.600.4 16.400 2.400 19C9 19.800 18 19 25 18.600Z', flip),
  'u-mid': stroke(100, 20, 'M0 7.600C16 6.800 30 6.600 48 4.800S82 2 100 1.700V12.500C82 13.200 66 14.800 46 16.600S14 18.900 0 18.600Z', flip),
  'u-end': stroke(40, 20, 'M-1 1.700C12 1 26 .4 38 .6L34 2.800L39.500 3.600L29 5.800L37 7.200L22 9.200L31 10.600C19 12 8 12.400-1 12.500Z', flip),
  's-start': stroke(14, 40, 'M15 1.500C10 1.600 5 2.600 2.500 3.600L3.600 9L1 12L2.800 20L.8 27L2.600 37C6 38.600 11 38.200 15 38Z', flip),
  's-mid': stroke(100, 40, 'M0 1.500C24 .4 44 2.600 66 1.400S90 1.800 100 1.400V37.400C78 38.600 58 36.800 38 38.200S10 37.800 0 38Z', flip),
  's-end': stroke(18, 40, 'M-1 1.400C5 1.200 11 1 15.500 1.800L14 6L17.400 9.500L14.600 14L17 19L13.800 25L16.200 30L13 36.400C8 37.600 3 37.500-1 37.400Z', flip),
})

/** How far the letters of a phrase drop below the line, so the stroke clears dots and tails without floating under words that have none. */
export const depth = s => {
  if (!/[\u0600-\u06ff]/.test(s)) return /[gjpqyQ,;]/.test(s) ? 'tail' : 'none'
  const bare = s.replace(/[\u064b-\u065f\u0670]/g, '')
  if (/[\u064d\u0650]/.test(s)) return 'low'
  return /[جحخعغيىئ](?![\u0620\u0622-\u064a])/.test(bare) ? 'deep' : /[رزوؤقنسشصضلمبپيجإ]/.test(bare) ? 'mid' : 'flat'
}

export const sparks = (cls = '') => `<svg class="sparks ${cls}" viewBox="0 0 90 90" aria-hidden="true"><path d="M13 60C11 47 9 33 9 17"/><path d="M34 63C43 49 52 37 63 25"/><path d="M46 77C58 72 70 68 84 66"/></svg>`

/** Posters for books with no cover. Composition and inks come from the book's id. They never depict the story. */
const inks = [[C.tomato, C.ink, C.sand, C.ink], [C.blue, C.lime, C.ink, C.sheet], [C.mint, C.ink, C.blue, C.ink], [C.lilac, C.ink, C.lime, C.ink], [C.sand, C.blue, C.tomato, C.ink], [C.ink, C.tomato, C.lilac, C.sheet], [C.lime, C.blue, C.ink, C.ink]]
const plates = [
  (a, b) => `<circle cx="132" cy="196" r="52" fill="${b}"/><path d="M0 232C46 196 88 208 124 236S176 262 200 244V300H0Z" fill="${a}"/>`,
  (a, b) => `<path d="M20 300V204a44 44 0 0 1 88 0V300Z" fill="${a}"/><path d="M92 300V236a44 44 0 0 1 88 0V300Z" fill="${b}"/>`,
  (a, b) => `<path d="M0 300V270H40V240H80V210H120V180H160V150H200V300Z" fill="${a}"/><circle cx="52" cy="194" r="22" fill="${b}"/>`,
  (a, b) => `<path d="M0 190q25-24 50 0t50 0 50 0 50 0V300H0Z" fill="${b}"/><path d="M0 226q25-24 50 0t50 0 50 0 50 0V300H0Z" fill="${a}"/><path d="M0 266q25-24 50 0t50 0 50 0 50 0V300H0Z" fill="${b}"/>`,
  (a, b) => `<circle cx="100" cy="300" r="138" fill="${a}"/><circle cx="100" cy="300" r="96" fill="${b}"/><circle cx="100" cy="300" r="52" fill="${a}"/>`,
  (a, b) => `<path d="M0 300L74 158L148 300Z" fill="${a}"/><path d="M92 300L150 196L208 300Z" fill="${b}"/>`,
]
export const poster = (id, esc, title, author, lang) => {
  const h = hash(id), [bg, a, b, text] = inks[h % inks.length], n = title.length, word = Math.max(...title.split(/\s+/).map(w => w.length))
  const size = Math.min(n <= 9 ? 21 : n <= 16 ? 17 : n <= 26 ? 13.5 : n <= 45 ? 10.5 : 8.5, 128 / word)
  return `<svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true"${(h >>> 5) & 1 ? ' style="scale:-1 1"' : ''}><path d="M0 0H200V300H0Z" fill="${bg}"/>${plates[(h >>> 8) % plates.length](a, b)}<path d="M0 0H200V300H0Z" fill="url(#grain)"/></svg><span class="lettering" style="color:${text};--fs:${size}" lang="${lang(title)}" dir="auto"><b>${esc(title)}</b><small lang="${lang(author)}">${esc(author)}</small></span>`
}
export { inks }
