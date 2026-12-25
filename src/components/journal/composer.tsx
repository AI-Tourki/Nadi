'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { SectionView } from '@/lib/spoilers'
import { saveThought } from '@/server/actions/journal'
import { Button, FailureMsg, TextArea } from '../form'
import { Msg, useSectionName, Who } from '../ui'
import { useClientId, useSubmit } from '../use-submit'
import { draftFrom, placeFrom, PlaceField } from './place-field'

type Props = { shelfEntryId: string; sections: SectionView[]; sectionId: string | null; label: string | null; showAudience?: boolean }

/** "What's on your mind?" The text stays in the box until the server says it is saved. */
export function Composer({ shelfEntryId, sections, sectionId, label, showAudience = false }: Props) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const { submit, pending, failure } = useSubmit()
  const [clientId, renewClientId] = useClientId()
  const [body, setBody] = useState('')
  const [place, setPlace] = useState(() => draftFrom(sections, sectionId, label))
  const [missing, setMissing] = useState({ body: false, place: false })
  const [savedAt, setSavedAt] = useState<string | null>(null)

  function save() {
    const chosen = placeFrom(place)
    setMissing({ body: !body.trim(), place: !chosen })
    setSavedAt(null)
    if (!body.trim() || !chosen) return
    submit(() => saveThought({ clientId, shelfEntryId, body, place: chosen }), () => {
      const section = sections.find((s) => 'sectionId' in chosen && s.id === chosen.sectionId)
      setSavedAt(section ? nameOf(section) : 'label' in chosen ? chosen.label : '')
      setBody('')
      renewClientId()
    })
  }

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      {savedAt !== null && <Msg title={t('journal.saved', { section: savedAt })} />}
      <FailureMsg failure={failure} title={t('journal.saveError')} />
      <TextArea label={t('journal.textLabel')} placeholder={t('journal.textPlaceholder')} value={body} onValue={setBody} maxLength={10000}
        error={missing.body && !body.trim() && t('validation.textRequired')} />
      <div className="row" style={{ alignItems: 'end' }}>
        <div className="grow" style={{ minInlineSize: '8rem' }}>
          <PlaceField label={t('journal.sectionLabel')} sections={sections} value={place} onValue={setPlace}
            error={missing.place && !placeFrom(place) ? t('validation.sectionRequired') : null} />
        </div>
        <Button type="submit" pending={pending} pendingLabel={t('journal.saving')}>{t('journal.save')}</Button>
      </div>
      {showAudience && <div><Who audience="you" /></div>}
    </form>
  )
}
