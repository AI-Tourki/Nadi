'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { openBookSections, setBookSections } from '@/server/actions/books'
import { Arrived, Button, FailureMsg, LinkButton } from '../form'
import { Msg } from '../ui'
import { useSubmit } from '../use-submit'
import { SectionsFields, useSectionsDraft } from './sections-fields'

type Saved = NonNullable<Parameters<typeof useSectionsDraft>[0]>

/** For the reader who added the book: add its chapters, correct them while nobody uses them, or read why they are fixed. */
export function SectionsEditor({ bookId, any, open }: { bookId: string; any: boolean; open: boolean }) {
  const t = useTranslations('chapters')
  const load = useSubmit()
  const [editing, setEditing] = useState<Saved | null>(null)
  const [saved, setSaved] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const closed = useRef(false)
  useEffect(() => {
    if (!editing && closed.current) opener.current?.focus()
    closed.current = false
  }, [editing])

  function start() {
    setSaved(false)
    if (any) load.submit(() => openBookSections(bookId), setEditing)
    else setEditing([])
  }
  if (editing) {
    return (
      <SectionsForm bookId={bookId} saved={editing} onCancel={() => { closed.current = true; setEditing(null) }}
        onSaved={() => { setEditing(null); setSaved(true) }} />
    )
  }
  return (
    <div className="stack g05">
      {saved && <Arrived><Msg title={t('saved')} /></Arrived>}
      {/* If they became fixed meanwhile, the refreshed page says so below. */}
      {load.failure?.error !== 'sections_in_use' && <FailureMsg failure={load.failure} title={t('loadFailed')} />}
      {!any ? (
        <>
          <div className="row"><Button ref={opener} look="sec" aria-describedby="chapters-note" onClick={start}>{t('add')}</Button></div>
          <p className="note soft measure" id="chapters-note">{t('addNote')}</p>
        </>
      ) : open ? (
        <>
          <div className="row"><LinkButton ref={opener} aria-disabled={load.pending} aria-describedby="chapters-note" onClick={start}>{t('edit')}</LinkButton></div>
          <p className="note soft measure" id="chapters-note">{t('editNote')}</p>
        </>
      ) : <p className="note soft measure">{t('fixed')}</p>}
    </div>
  )
}

function SectionsForm({ bookId, saved, onSaved, onCancel }: { bookId: string; saved: Saved; onSaved: () => void; onCancel: () => void }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const draft = useSectionsDraft(saved)
  const [checked, setChecked] = useState(false)
  function save() {
    setChecked(true)
    if (!draft.error) submit(() => setBookSections({ bookId, sections: draft.sections() }), onSaved)
  }
  return (
    <form className="panel sheet stack" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <Arrived><h2>{t(saved.length ? 'chapters.edit' : 'chapters.add')}</h2></Arrived>
      <p>{t('chapters.everyone')}</p>
      <FailureMsg failure={failure} title={t(failure?.error === 'sections_in_use' ? 'chapters.fixed' : 'chapters.error')} />
      <SectionsFields draft={draft} checked={checked} />
      <div className="row">
        <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('common.save')}</Button>
        <Button look="sec" onClick={onCancel}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}
