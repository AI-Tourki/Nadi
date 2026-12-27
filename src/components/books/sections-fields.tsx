'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { langOf } from '@/lib/text'
import { Check, Radios, TextArea, TextField } from '../form'

const MAX_SECTIONS = 200
type Division = 'chapters' | 'named' | 'unknown'
type Saved = { label_ar: string | null; label_en: string | null; label_reveals_plot: boolean }[]

const linesOf = (names: string) => names.split('\n').map((line) => line.trim()).filter(Boolean)
// Both languages, so a chapter reads properly in either interface.
const numbered = (count: number) => Array.from({ length: count }, (_, i) => ({ labelAr: `الفصل ${i + 1}`, labelEn: `Chapter ${i + 1}` }))

/** How a book is divided, while someone is typing it. Starts from what was saved, when there is something to correct. */
export function useSectionsDraft(saved: Saved = []) {
  const t = useTranslations('validation')
  const plain = numbered(saved.length).every((n, i) => n.labelAr === saved[i]?.label_ar && n.labelEn === saved[i]?.label_en)
  const [division, setDivision] = useState<Division>(plain ? 'chapters' : 'named')
  const [chapters, setChapters] = useState(saved.length && plain ? String(saved.length) : '')
  const [names, setNames] = useState(plain ? '' : saved.map((s) => s.label_ar ?? s.label_en).join('\n'))
  const [revealing, setRevealing] = useState(saved.some((s) => s.label_reveals_plot))

  const count = /^\d+$/.test(chapters.trim()) ? Number(chapters) : 0
  const lines = linesOf(names)
  const tooMany = t('numberRange', { min: 1, max: MAX_SECTIONS })
  return {
    values: { division, chapters, names, revealing },
    set: { division: setDivision, chapters: setChapters, names: setNames, revealing: setRevealing },
    error: division === 'chapters' ? (count < 1 || count > MAX_SECTIONS ? tooMany : null)
      : division === 'named' ? (!lines.length ? t('required') : lines.length > MAX_SECTIONS ? tooMany : null)
      : null,
    sections: () => (division === 'chapters' ? numbered(count)
      : division === 'named' ? lines.map((line) => ({ [langOf(line) === 'ar' ? 'labelAr' : 'labelEn']: line.slice(0, 120), revealsPlot: revealing }))
      : []),
  }
}

export function SectionsFields({ draft, checked, mayBeUnknown = false }: { draft: ReturnType<typeof useSectionsDraft>; checked: boolean; mayBeUnknown?: boolean }) {
  const t = useTranslations()
  const { values, set, error } = draft
  return (
    <>
      <Radios legend={t('addBook.sectionsLegend')} value={values.division} onValue={set.division} options={[
        { value: 'chapters', label: t('addBook.sectionsChapters') }, { value: 'named', label: t('addBook.sectionsNamed') },
        ...(mayBeUnknown ? [{ value: 'unknown' as const, label: t('addBook.sectionsUnknown') }] : []),
      ]} />
      {values.division === 'chapters' && (
        <div className="narrow-field">
          <TextField label={t('addBook.chapterCount')} inputMode="numeric" dir="ltr" value={values.chapters} onValue={set.chapters} maxLength={3} error={checked && error} />
        </div>
      )}
      {values.division === 'named' && (
        <div>
          <TextArea label={t('addBook.sectionNames')} rows={5} value={values.names} onValue={set.names} error={checked && error} />
          <Check label={t('section.mayReveal')} checked={values.revealing} onChange={(e) => set.revealing(e.target.checked)} />
        </div>
      )}
    </>
  )
}
