'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { pick } from '@/lib/text'
import { useLocale } from 'next-intl'
import { deleteEntry, editThought } from '@/server/actions/journal'
import type { listJournal } from '@/server/journal'
import { Button, Dialog, FailureMsg, LinkButton, MoreMenu, TextArea } from '../form'
import { Msg, Prose } from '../ui'
import { useSubmit } from '../use-submit'

type Entry = Awaited<ReturnType<typeof listJournal>>[number]

export function JournalEntries({ entries, bookId }: { entries: Entry[]; bookId: string }) {
  const t = useTranslations('journal')
  const [deleted, setDeleted] = useState(false)
  return (
    <>
      {deleted && <Msg title={t('deleted')} />}
      {entries.length > 0 && (
        <ul className="rows">
          {entries.map((entry) => <EntryRow key={entry.id} entry={entry} bookId={bookId} onDeleted={() => setDeleted(true)} />)}
        </ul>
      )}
    </>
  )
}

function EntryRow({ entry, bookId, onDeleted }: { entry: Entry; bookId: string; onDeleted: () => void }) {
  const t = useTranslations()
  const locale = useLocale()
  const [mode, setMode] = useState<'read' | 'edit' | 'delete'>('read')
  const { submit, pending, failure } = useSubmit()
  const isReflection = entry.kind === 'reflection'
  const at = isReflection ? t('journal.reflectionTag') : pick(locale, entry.section_label_ar, entry.section_label_en)

  if (mode === 'edit') return <li><EditEntry entry={entry} onDone={() => setMode('read')} /></li>
  return (
    <li className="entry" id={`entry-${entry.id}`}>
      <div className="row between" style={{ flexWrap: 'nowrap' }}>
        <span className="at"><bdi>{at}</bdi></span>
        <MoreMenu>
          {isReflection
            ? <Link className="link" href={`/books/${bookId}/reflection`}>{t('common.edit')}</Link>
            : <LinkButton onClick={() => setMode('edit')}>{t('common.edit')}</LinkButton>}
          <Link className="link" href={`/journal/${entry.id}/share`}>{t('journal.share')}</Link>
          <LinkButton look="bad" onClick={() => setMode('delete')}>{t('common.delete')}</LinkButton>
        </MoreMenu>
      </div>
      <Prose>{entry.body}</Prose>
      {entry.copies.map((copy) => (
        <p key={copy.thread_id} className="note">
          {t('journal.shared', { club: copy.thread.club.name })}.{' '}
          <Link href={`/clubs/${copy.thread.club.id}/threads/${copy.thread_id}`}>{t('journal.viewCopy')}</Link>
        </p>
      ))}
      <Dialog open={mode === 'delete'} onClose={() => setMode('read')} title={t('journal.deleteTitle')} actions={
        <Button look="bad" pending={pending} onClick={() => submit(() => deleteEntry(entry.id), onDeleted)}>{t('common.delete')}</Button>
      }>
        <FailureMsg failure={failure} title={t('errors.generic')} />
        <p>{t(entry.copies.length ? 'journal.deleteSharedBody' : 'journal.deleteBody')}</p>
      </Dialog>
    </li>
  )
}

function EditEntry({ entry, onDone }: { entry: Entry; onDone: () => void }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [body, setBody] = useState(entry.body)
  const [missing, setMissing] = useState(false)
  function save() {
    setMissing(!body.trim())
    if (body.trim()) submit(() => editThought({ entryId: entry.id, body }), onDone)
  }
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <FailureMsg failure={failure} title={t('journal.saveError')} />
      <TextArea label={t('journal.editTitle')} rows={4} value={body} onValue={setBody} maxLength={10000} autoFocus
        error={missing && !body.trim() && t('validation.textRequired')} />
      {entry.copies.length > 0 && <p className="note">{t('journal.editNote')}</p>}
      <div className="row">
        <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('common.save')}</Button>
        <Button look="sec" onClick={onDone}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}
