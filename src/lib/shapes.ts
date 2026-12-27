/**
 * NADI's drawn shapes: torn scraps, posters for books without a published cover, and how far a phrase drops below its line.
 * Pure and seeded, so the same book or club always gets the same shape. Colours are the custom properties in shapes.css.
 */
export const hash = (text: string): number =>
  [...text].reduce((h, c) => Math.imul(h ^ (c.codePointAt(0) ?? 0), 16777619) >>> 0, 2166136261)

const at = <T,>(list: readonly T[], i: number): T => list[i % list.length] as T
const random = (seed: number) => {
  let s = (seed % 2147483646) + 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/** Noise over `n` samples that ends where it began, so an outline closes without a step. */
function noise(n: number, seed: number, octaves: [cells: number, height: number][]): number[] {
  const next = random(seed)
  const out = Array.from({ length: n }, () => 0)
  for (const [cells, height] of octaves) {
    const values = Array.from({ length: cells }, () => next() * 2 - 1)
    for (let i = 0; i < n; i++) {
      const p = (i / n) * cells, f = p - Math.floor(p), ease = f * f * (3 - 2 * f)
      out[i] = at(out, i) + height * (at(values, Math.floor(p)) * (1 - ease) + at(values, Math.floor(p) + 1) * ease)
    }
  }
  return out
}

type ScrapOptions = { rough?: number; points?: number; decimals?: 0 | 1 }
/** A torn piece of paper: its coloured face, and the white fibre that shows unevenly around it. */
export function scrap(seed: number, w: number, h: number, { rough = 1, points: n = 220, decimals = 1 }: ScrapOptions = {}): { fibre: string; face: string } {
  const next = random(seed)
  const lean = [next(), next(), next(), next()].map((v) => (v - 0.5) * h * 0.07)
  const tear = noise(n, seed, [[7, 9 * rough], [23, 4 * rough], [90, 1.6]])
  const fray = noise(n, seed + 5, [[11, 3.4], [60, 1.6]])
  const point = (i: number, out: number): [number, number] => {
    const p = (i / n) * 4, side = Math.floor(p), f = p - side, m = 15 - out, t = at(tear, i), top = at(lean, 0)
    if (side === 0) return [m + f * (w - 2 * m), m + top * f + t]
    if (side === 1) return [w - m + t, m + top + f * (h - 2 * m - top)]
    if (side === 2) return [w - m - f * (w - 2 * m), h - m + at(lean, 2) * f * (1 - f) * 2 + t]
    return [m + t, h - m - f * (h - 2 * m)]
  }
  const round = 10 ** decimals
  // Steps from point to point take about half the characters of positions, and these are in every page.
  function path(out: (i: number) => number) {
    let [x, y] = [0, 0]
    const steps = Array.from({ length: n }, (_, i) => {
      const [px, py] = point(i, out(i)).map((v) => Math.round(v * round)) as [number, number]
      const step = `${(px - x) / round} ${(py - y) / round}`
      ;[x, y] = [px, py]
      return step
    })
    return `M${steps[0]}l${steps.slice(1).join(' ')}z`
  }
  return { fibre: path((i) => 4 + Math.max(0, at(fray, i) + 1.5)), face: path(() => 0) }
}

/** The scrap behind a club's book. Made from the club, so two clubs reading one book do not look alike. */
export function clubScrap(clubId: string) {
  const h = hash(clubId)
  return {
    color: at(['blue', 'lime', 'tomato', 'lilac', 'mint'] as const, h >>> 9),
    turn: ((h >>> 4) % 9) - 4,
    // A club list holds dozens of these at thumbnail size, where whole units are finer than a pixel.
    ...scrap(h % 9999, 300, 260, { rough: 1.7, points: 120, decimals: 0 }),
  }
}

export const avatarColor = (name: string) => at(['lime', 'lilac', 'mint', 'sand', 'tomato'] as const, hash(name) >>> 13)

type Ink = 'tomato' | 'ink' | 'sand' | 'blue' | 'lime' | 'sheet' | 'mint' | 'lilac'
const inks: [paper: Ink, first: Ink, second: Ink, words: Ink][] = [
  ['tomato', 'ink', 'sand', 'ink'], ['blue', 'lime', 'ink', 'sheet'], ['mint', 'ink', 'blue', 'ink'], ['lilac', 'ink', 'lime', 'ink'],
  ['sand', 'blue', 'tomato', 'ink'], ['ink', 'tomato', 'lilac', 'sheet'], ['lime', 'blue', 'ink', 'ink'],
]
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
type Plate = [ink: 1 | 2, path: string][]
/** Six arrangements of plain shapes. They never show a scene, so none can pass for a real edition. */
const plates: Plate[] = [
  [[2, circle(132, 196, 52)], [1, 'M0 232C46 196 88 208 124 236S176 262 200 244V300H0Z']],
  [[1, 'M20 300V204a44 44 0 0 1 88 0V300Z'], [2, 'M92 300V236a44 44 0 0 1 88 0V300Z']],
  [[1, 'M0 300V270H40V240H80V210H120V180H160V150H200V300Z'], [2, circle(52, 194, 22)]],
  [[2, 'M0 190q25-24 50 0t50 0 50 0 50 0V300H0Z'], [1, 'M0 226q25-24 50 0t50 0 50 0 50 0V300H0Z'], [2, 'M0 266q25-24 50 0t50 0 50 0 50 0V300H0Z']],
  [[1, circle(100, 300, 138)], [2, circle(100, 300, 96)], [1, circle(100, 300, 52)]],
  [[1, 'M0 300L74 158L148 300Z'], [2, 'M92 300L150 196L208 300Z']],
]

/** The poster for a book. Depends on the id alone, so a book keeps its poster when its title is corrected. */
export function poster(id: string) {
  const h = hash(id), [paper, first, second, words] = at(inks, h)
  return { paper, words, mirrored: ((h >>> 5) & 1) === 1, shapes: at(plates, h >>> 8).map(([ink, d]) => ({ ink: ink === 1 ? first : second, d })) }
}

/** How large a title may be on its poster, in hundredths of the poster's width. Its longest word must fit on a line. */
export function posterTitleSize(title: string): number {
  const n = title.length, longest = Math.max(1, ...title.split(/\s+/).map((word) => word.length))
  return Math.min(n <= 9 ? 21 : n <= 16 ? 17 : n <= 26 ? 13.5 : n <= 45 ? 10.5 : 8.5, 128 / longest)
}

export type Depth = 'none' | 'tail' | 'flat' | 'mid' | 'deep' | 'low'
/** How far the letters of a phrase drop below the line, so the marker clears their dots and tails and still sits close under words without any. */
export function depth(text: string): Depth {
  if (!/[\u0600-\u06ff]/.test(text)) return /[gjpqyQ,;]/.test(text) ? 'tail' : 'none'
  if (/[\u064d\u0650]/.test(text)) return 'low'
  const bare = text.replace(/[\u064b-\u065f\u0670]/g, '')
  if (/[جحخعغيىئ](?![\u0620\u0622-\u064a])/.test(bare)) return 'deep'
  return /[رزوؤقنسشصضلمبپيجإ]/.test(bare) ? 'mid' : 'flat'
}

/** The words at the end of a title that take the marker. A last word of four letters or fewer brings the one before it, so the stroke is never a stub. */
export function markedEnd(title: string): [before: string, marked: string] {
  const last = title.split(' ').at(-1) ?? ''
  const marked = (last.length < 5 ? /\S+\s\S+$|\S+$/ : /\S+$/).exec(title)?.[0] ?? ''
  return [title.slice(0, title.length - marked.length), marked]
}
