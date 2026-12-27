'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { addToShelf, removeFromShelf, setBookPlace, setShelfStatus } from '@/server/actions/journal'
import type { ShelfStatus } from '@/server/shelf'
import { Button, Dialog, FailureMsg, LinkButton, Segmented } from '../form'
import { draftFrom, placeFrom, PlaceField } from '../journal/place-field'
import { Msg, ReadingLine, useSectionName } from '../ui'
import { useSubmit } from '../use-submit'

export function AddToShelf({ bookId }: { bookId: string }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  return (
    <>
      <Button pending={pending} onClick={() => submit(() => addToShelf({ bookId, status: 'reading' }))}>{t('status.add')}</Button>
      <FailureMsg failure={failure} title={t('errors.generic')} />
    </>
  )
}

export function ShelfStatusControl({ shelfEntryId, bookId, title, status, thoughtCount }: {
  shelfEntryId: string; bookId: string; title: string; status: ShelfStatus; thoughtCount: number
}) {
  const t = useTranslations()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [removing, setRemoving] = useState(false)
  // Shows the choice at once; falls back to the saved one if it does not go through.
  const [chosen, setChosen] = useState<ShelfStatus | null>(null)
  function change(next: ShelfStatus) {
    setChosen(next)
    submit(() => setShelfStatus({ shelfEntryId, status: next }), () => { if (next === 'finished') router.push(`/books/${bookId}/reflection`) })
  }
  return (
    <>
      <div style={{ maxInlineSize: '26rem' }} className="stack g05">
        <Segmented legend={t('status.label')} value={failure ? status : chosen ?? status} onValue={change}
          options={(['want', 'reading', 'finished'] as const).map((value) => ({ value, label: t(`status.${value}`) }))} />
      </div>
      <FailureMsg failure={removing ? null : failure} title={t('errors.generic')} />
      <div className="row"><LinkButton onClick={() => setRemoving(true)}>{t('status.remove')}</LinkButton></div>
      <Dialog open={removing} onClose={() => setRemoving(false)} title={t('status.removeTitle', { title })} actions={
        <Button look="bad" pending={pending} onClick={() => submit(() => removeFromShelf(shelfEntryId), () => setRemoving(false))}>
          {t(thoughtCount ? 'status.removeConfirm' : 'status.remove')}
        </Button>
      }>
        <FailureMsg failure={failure} title={t('errors.generic')} />
        <p>{t('status.removeBody', { count: thoughtCount })}</p>
      </Dialog>
    </>
  )
}

/** "You're at Chapter 2", the reading line, and the way to change it. */
export function ReadingPlace({ shelfEntryId, bookId, sections, sectionId, label }: {
  shelfEntryId: string; bookId: string; sections: SectionView[]; sectionId: string | null; label: string | null
}) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(() => draftFrom(sections, sectionId, label))
  const [missing, setMissing] = useState(false)
  const [updated, setUpdated] = useState<string | null>(null)
  // The book's sections were replaced meanwhile: a choice among the old ones is void.
  if (draft.sectionId && draft.sectionId !== sectionId && !sections.some((s) => s.id === draft.sectionId)) setDraft(draftFrom(sections, sectionId, label))
  const current = sections.find((s) => s.id === sectionId)
  const here = current ? nameOf(current) : label

  function update() {
    const place = placeFrom(draft)
    setMissing(!place)
    if (!place) return
    submit(() => setBookPlace({ shelfEntryId, place }), () => {
      const chosen = sections.find((s) => 'sectionId' in place && s.id === place.sectionId)
      setUpdated(chosen ? nameOf(chosen) : 'label' in place ? place.label : '')
      setOpen(false)
    })
  }
  return (
    <div className="stack g05">
      {updated !== null && <Msg title={t('progress.updated', { section: updated })} />}
      <div className="row between">
        <p>{here ? t('progress.now', { section: here }) : t('progress.unknown')}</p>
        <LinkButton onClick={() => { setDraft(draftFrom(sections, sectionId, label)); setOpen(true) }}>{t('common.change')}</LinkButton>
      </div>
      {current && <ReadingLine total={sections.length - 1} at={[current.position]} />}
      <Dialog open={open} onClose={() => setOpen(false)} title={t('progress.label')} actions={<>
        <Button pending={pending} pendingLabel={t('common.saving')} onClick={update}>{t('progress.update')}</Button>
        <Button look="sec" pending={pending}
          onClick={() => submit(() => setShelfStatus({ shelfEntryId, status: 'finished' }), () => router.push(`/books/${bookId}/reflection`))}>
          {t('progress.finishBook')}
        </Button>
      </>}>
        <FailureMsg failure={failure} title={t(failure?.error === 'invalid_section' ? 'progress.sectionsChanged' : 'errors.generic')} />
        <PlaceField label={t('section.choose')} sections={sections} value={draft} onValue={setDraft}
          error={missing && !placeFrom(draft) ? t('validation.sectionRequired') : null} />
        <p className="note soft">{t('progress.private')}</p>
      </Dialog>
    </div>
  )
}
