'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { recordClubVisit, setPlaceInClub } from '@/server/actions/clubs'
import { Button, FailureMsg, SelectField } from '../form'
import { ReadingLine, useSectionName } from '../ui'
import { useSubmit } from '../use-submit'

/** "Where are you in the book?" The answer decides what the server sends. */
export function PlaceForm({ clubId, sections, currentId }: { clubId: string; sections: SectionView[]; currentId: string | null }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const id = useId()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const first = sections[0]?.id ?? ''
  const [sectionId, setSectionId] = useState(currentId ?? first)
  const current = sections.find((s) => s.id === currentId)
  return (
    <form className="panel sheet stack" onSubmit={(e) => {
      e.preventDefault()
      // Drops any one-off reveal: the reader has just said where they are.
      submit(() => setPlaceInClub({ clubId, sectionId }), () => router.replace(`/clubs/${clubId}`))
    }}>
      <label htmlFor={id} style={{ font: '600 var(--text-title)/var(--lh-title) var(--font-book)' }}>{t('club.whereTitle')}</label>
      {current && <ReadingLine total={sections.length - 1} at={[current.position]} />}
      <FailureMsg failure={failure} title={t('errors.generic')} />
      <div className="row" style={{ alignItems: 'stretch' }}>
        <div className="grow" style={{ minInlineSize: '11rem' }}>
          <select id={id} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.position === 0 && !current ? t('club.whereUnset') : nameOf(s)}</option>)}
          </select>
        </div>
        <Button type="submit" look={current ? 'sec' : ''} pending={pending} pendingLabel={t('common.loading')}>{t('club.whereShow')}</Button>
      </div>
      <p className="note soft">{t('club.whereHelp')}</p>
    </form>
  )
}

/** Sections past the reader's place: their names when harmless, and a deliberate way in. Never what is there. */
export function LaterSections({ clubId, sections }: { clubId: string; sections: SectionView[] }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const router = useRouter()
  const [chosen, setChosen] = useState(sections[0]?.id ?? '')
  const section = sections.find((s) => s.id === chosen) ?? sections[0]
  if (!section) return null
  return (
    <section className="stack" style={{ borderBlockStart: '2px dashed var(--color-edge)', paddingBlockStart: '1.25rem' }}>
      <h3>{t('spoiler.later')}</h3>
      <p className="measure">{t('spoiler.laterHelp')}</p>
      <div className="row" style={{ alignItems: 'end' }}>
        <div className="grow" style={{ minInlineSize: '10rem', maxInlineSize: '18rem' }}>
          <SelectField label={t('section.choose')} value={section.id} onValue={setChosen} options={sections.map((s) => ({ value: s.id, label: nameOf(s) }))} />
        </div>
        <Button look="sec" onClick={() => router.push(`/clubs/${clubId}?reveal=${section.id}`)}>{t('spoiler.reveal', { section: nameOf(section) })}</Button>
      </div>
    </section>
  )
}

/** Notes that a member looked, for "new" on their home page. Missing one is harmless. */
export function RecordVisit({ clubId }: { clubId: string }) {
  useEffect(() => { recordClubVisit(clubId).catch(() => {}) }, [clubId])
  return null
}
