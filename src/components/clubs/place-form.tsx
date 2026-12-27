'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { recordClubVisit, setPlaceInClub } from '@/server/actions/clubs'
import { Button, FailureMsg, Select } from '../form'
import { Icon } from '../icon'
import { useSectionName, Way, Who } from '../ui'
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
    <form className="mine where" onSubmit={(e) => {
      e.preventDefault()
      // Drops any one-off reveal: the reader has just said where they are.
      submit(() => setPlaceInClub({ clubId, sectionId }), () => router.replace(`/clubs/${clubId}`))
    }}>
      <div className="tag-row"><label htmlFor={id}>{t('club.whereTitle')}</label><Who audience="you" /></div>
      {current && <Way total={sections.length - 1} to={current.position} />}
      <FailureMsg failure={failure} title={t('errors.generic')} />
      <div className="row">
        <Select id={id} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.position === 0 && !current ? t('club.whereUnset') : nameOf(s)}</option>)}
        </Select>
        <Button type="submit" look={current ? 'sec' : ''} pending={pending} pendingLabel={t('common.loading')}>{t('club.whereShow')}</Button>
      </div>
      <p className="note">{t('club.whereHelp')}</p>
    </form>
  )
}

/** Sections past the reader's place: their names when harmless, and a deliberate way in. Never what is there. */
export function LaterSections({ clubId, sections }: { clubId: string; sections: SectionView[] }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const id = useId()
  const router = useRouter()
  const [chosen, setChosen] = useState(sections[0]?.id ?? '')
  const section = sections.find((s) => s.id === chosen) ?? sections[0]
  if (!section) return null
  return (
    <section className="closed">
      <h2><Icon name="shut" />{t('spoiler.later')}</h2>
      <p>{t('spoiler.laterHelp')}</p>
      <div className="row">
        <label className="vh" htmlFor={id}>{t('section.choose')}</label>
        <Select id={id} value={section.id} onChange={(e) => setChosen(e.target.value)}>
          {sections.map((s) => <option key={s.id} value={s.id}>{nameOf(s)}</option>)}
        </Select>
        <Button look="paper" onClick={() => router.push(`/clubs/${clubId}?reveal=${section.id}`)}>{t('spoiler.reveal', { section: nameOf(section) })}</Button>
      </div>
    </section>
  )
}

/** Notes that a member looked, for "new" on their home page. Missing one is harmless. */
export function RecordVisit({ clubId }: { clubId: string }) {
  useEffect(() => { recordClubVisit(clubId).catch(() => {}) }, [clubId])
  return null
}
