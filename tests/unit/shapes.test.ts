import { describe, expect, it } from 'vitest'
import { clubScrap, depth, hash, markedEnd, poster, posterTitleSize, scrap } from '@/lib/shapes'

const ids = Array.from({ length: 400 }, (_, i) => `book-${i}`)

describe('depth', () => {
  it.each([
    ['كتاب', 'mid'], ['قراءة', 'mid'], ['هذا', 'flat'], ['تحت', 'flat'], // only marks above the line
    ['مع بعض', 'deep'], ['في', 'deep'], ['حج', 'deep'], // a final ع, ي or ج
    ['جُرحٌ عميق', 'deep'], ['رؤيةٍ', 'low'], ['كِتاب', 'low'], // a kasra hangs below everything
    ['together', 'tail'], ['Joy', 'tail'], ['twice', 'none'], ['Club', 'none'],
  ] as const)('should say how far %s drops', (text, expected) => {
    expect(depth(text)).toBe(expected)
  })

  it('should ignore marks above the letters when judging a final letter', () => {
    expect(depth('مؤجَّ')).toBe(depth('مؤج'))
  })
})

describe('markedEnd', () => {
  it.each([
    ['Discover', '', 'Discover'], ['New discussion', 'New ', 'discussion'],
    ['Create a club', 'Create ', 'a club'], ['إضافة كتاب', '', 'إضافة كتاب'], ['نقاش جديد هنا', 'نقاش ', 'جديد هنا'],
    ['Hm', '', 'Hm'], ['', '', ''],
  ])('should mark the end of "%s"', (title, before, marked) => {
    expect(markedEnd(title)).toEqual([before, marked])
  })
})

describe('poster', () => {
  it('should be the same every time for the same book id', () => {
    for (const id of ids) expect(poster(id)).toEqual(poster(id))
    expect(poster('00000000-0000-4000-8000-000000000001')).toMatchInlineSnapshot(`
      {
        "mirrored": true,
        "paper": "sand",
        "shapes": [
          {
            "d": "M0 300L74 158L148 300Z",
            "ink": "blue",
          },
          {
            "d": "M92 300L150 196L208 300Z",
            "ink": "tomato",
          },
        ],
        "words": "ink",
      }
    `)
  })

  it('should use every ink set and arrangement across many books', () => {
    expect(new Set(ids.map((id) => poster(id).paper)).size).toBe(7)
    expect(new Set(ids.map((id) => poster(id).shapes.map((s) => s.d).join())).size).toBe(6)
  })

  it('should keep the longest word of a title within its width', () => {
    expect(posterTitleSize('Emma')).toBe(21)
    expect(posterTitleSize('Extraordinarily')).toBeLessThan(9)
    expect(posterTitleSize('')).toBe(21)
  })
})

describe('scrap', () => {
  it('should stay near its frame all the way round', () => {
    for (const seed of [12, 58, 204, 9998]) {
      const outline = points(scrap(seed, 300, 260).fibre)
      expect(outline).toHaveLength(220)
      for (const [x, y] of outline) {
        expect(x).toBeGreaterThan(-25)
        expect(x).toBeLessThan(325)
        expect(y).toBeGreaterThan(-25)
        expect(y).toBeLessThan(285)
      }
    }
  })

  it('should give clubs their own colour and tear, and one club always the same', () => {
    expect(clubScrap('a')).toEqual(clubScrap('a'))
    expect(clubScrap('a').face).not.toBe(clubScrap('b').face)
    expect(new Set(ids.map((id) => clubScrap(id).color)).size).toBe(5)
    expect(clubScrap(ids[0] ?? '').face.length).toBeLessThan(900)
  })
})

/** The corners of a path made of one move and relative steps. */
function points(path: string): [number, number][] {
  const n = path.replace(/[Mlz]/g, ' ').trim().split(/\s+/).map(Number)
  let [x, y] = [0, 0]
  return Array.from({ length: n.length / 2 }, (_, i) => [(x += n[2 * i] ?? 0), (y += n[2 * i + 1] ?? 0)])
}

it('should spread hashes', () => { expect(new Set(ids.map(hash)).size).toBe(ids.length) })
