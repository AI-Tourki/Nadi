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
  const [saved, setSaved] = useState<{ sectionId: string | null; label: string; moved: boolean } | null>(null)
  // Follows the shelf when the place changes there, without losing the message or what is being typed.
  const [shelfPlace, setShelfPlace] = useState({ sectionId, label })
  if (shelfPlace.sectionId !== sectionId || shelfPlace.label !== label) {
    setShelfPlace({ sectionId, label })
    setPlace(draftFrom(sections, sectionId, label))
  }
  // The book's sections were added or corrected. Their ids are new, so a choice among the old ones is void; own words stay.
  const ids = sections.map((s) => s.id).join()
  const [knownIds, setKnownIds] = useState(ids)
  if (knownIds !== ids) {
    setKnownIds(ids)
    if (!place.custom?.trim()) setPlace(draftFrom(sections, sectionId, label))
  }

  function save() {
    const chosen = placeFrom(place)
    setMissing({ body: !body.trim(), place: !chosen })
    setSaved(null)
    if (!body.trim() || !chosen) return
    submit(() => saveThought({ clientId, shelfEntryId, body, place: chosen }), (now) => {
      setSaved({
        ...('sectionId' in chosen ? { sectionId: chosen.sectionId, label: '' } : { sectionId: null, label: chosen.label }),
        moved: now.current_section_id !== sectionId || now.current_label !== label,
      })
      setBody('')
      renewClientId()
    })
  }

  // Looked up while rendering: a name that was hidden until now is shown once its section is reached.
  const savedSection = sections.find((s) => s.id === saved?.sectionId)
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      {saved && (
        <Msg title={t('journal.saved', { section: savedSection ? nameOf(savedSection) : saved.label })}>
          {saved.moved && <p>{savedSection ? t('journal.placeMoved', { section: nameOf(savedSection) }) : t('progress.updated', { section: saved.label })}</p>}
        </Msg>
      )}
      <FailureMsg failure={failure} title={t(failure?.error === 'invalid_section' ? 'journal.sectionsChanged' : 'journal.saveError')} />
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
