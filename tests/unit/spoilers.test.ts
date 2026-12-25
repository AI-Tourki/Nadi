import { describe, expect, it } from 'vitest'
import { isReached, resolvePlace, sectionView, type Stop } from '@/lib/spoilers'

const stops: Stop[] = [
  { id: 's0', position: 0, book_section_id: 'b0' },
  { id: 's1', position: 1, book_section_id: 'b1' },
  { id: 's2', position: 2, book_section_id: null },
  { id: 's3', position: 3, book_section_id: 'b3' },
]
const shelf = (section: string | null, at: string | null, status = 'reading') =>
  ({ status, current_section_id: section, progress_updated_at: at, finished_at: status === 'finished' ? at : null })
const club = (section: string, at: string) => ({ club_section_id: section, updated_at: at })
const monday = '2026-01-05T00:00:00Z'
const tuesday = '2026-01-06T00:00:00Z'

describe('resolvePlace', () => {
  it('should be unknown when the reader has said nothing', () => {
    expect(resolvePlace(stops, null, null)).toBeNull()
  })
  it('should use the shelf when its section is exactly one of the club\'s', () => {
    expect(resolvePlace(stops, shelf('b1', monday), null)).toBe(1)
  })
  it('should stay unknown when the shelf section has no exact match', () => {
    expect(resolvePlace(stops, shelf('b2', monday), null)).toBeNull()
  })
  it('should follow whichever place was updated last', () => {
    expect(resolvePlace(stops, shelf('b3', tuesday), club('s1', monday))).toBe(3)
    expect(resolvePlace(stops, shelf('b3', monday), club('s1', tuesday))).toBe(1)
  })
  it('should keep the club place when a newer shelf place has no match', () => {
    expect(resolvePlace(stops, shelf('b2', tuesday), club('s1', monday))).toBe(1)
  })
  it('should reach the end when the book is finished', () => {
    expect(resolvePlace(stops, shelf(null, tuesday, 'finished'), club('s1', monday))).toBe(3)
  })
})

describe('isReached', () => {
  it('should open only the spoiler-free section when the place is unknown', () => {
    expect(isReached(0, null)).toBe(true)
    expect(isReached(1, null)).toBe(false)
  })
  it('should open sections up to and including the place', () => {
    expect([1, 2, 3].map((p) => isReached(p, 2))).toEqual([true, true, false])
  })
})

describe('sectionView', () => {
  const telling = { id: 's3', position: 3, label_ar: 'موت البطل', label_en: 'The hero dies', label_reveals_plot: true }
  it('should drop a revealing name when it is not reached yet', () => {
    const view = sectionView(telling, 2)
    expect(view).toMatchObject({ position: 3, labelAr: null, labelEn: null, nameHidden: true, reached: false })
    expect(JSON.stringify(view)).not.toContain('hero')
  })
  it('should show it when reached, and always show a plain name', () => {
    expect(sectionView(telling, 3).labelEn).toBe('The hero dies')
    expect(sectionView({ ...telling, label_en: 'Chapter 3', label_reveals_plot: false }, null).labelEn).toBe('Chapter 3')
  })
})
