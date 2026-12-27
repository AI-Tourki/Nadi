'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { firstWords } from '@/lib/text'
import { shareEntry } from '@/server/actions/threads'
import { Button, FailureMsg, SelectField, TextArea, TextField } from '../form'
import { Prose, useSectionName, Who } from '../ui'
import { useClientId, useSubmit } from '../use-submit'
import { AudienceField, type Audience } from './thread-form'

type Target = { id: string; name: string; sections: (SectionView & { bookSectionId: string | null })[] }
type Entry = { id: string; body: string; at: string; bookSectionId: string | null }

/** Private original on one side, the copy as others will see it on the other. */
export function ShareForm({ bookId, entry, targets }: { bookId: string; entry: Entry; targets: Target[] }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const { submit, pending, failure } = useSubmit()
  const [clientId] = useClientId()
  // The same section of the same book, or nothing. A similar name is not a match.
  const matchIn = (target?: Target) => (entry.bookSectionId && target?.sections.find((s) => s.bookSectionId === entry.bookSectionId)?.id) || ''
  const [clubId, setClubId] = useState(targets[0]?.id ?? '')
  const club = targets.find((target) => target.id === clubId) ?? targets[0]
  const matched = matchIn(club)
  const [sectionId, setSectionId] = useState(matched)
  const [title, setTitle] = useState(() => firstWords(entry.body))
  const [body, setBody] = useState(entry.body)
  const [visibility, setVisibility] = useState<Audience>('members')
  const [checked, setChecked] = useState(false)
  const [threadId, setThreadId] = useState<string | null>(null)
  if (!club) return null
  const section = club.sections.find((s) => s.id === sectionId)

  if (threadId) {
    return (
      <div className="panel shared stack measure" role="status">
        <h1 style={{ fontSize: 'var(--text-title)' }}>{t('share.doneTitle', { club: club.name })}</h1>
        <p>{t('share.doneBody', { section: section ? nameOf(section) : '' })}</p>
        <div className="row">
          <Link className="btn" href={`/clubs/${club.id}/threads/${threadId}`}>{t('share.viewInClub')}</Link>
          <Link className="link" href={`/books/${bookId}`}>{t('reflection.backToBook')}</Link>
        </div>
      </div>
    )
  }
  function publish() {
    setChecked(true)
    if (!sectionId || !body.trim()) return
    submit(() => shareEntry({ clientId, entryId: entry.id, clubId, sectionId, title, body, visibility }), (data) => setThreadId(data.threadId))
  }
  return (
    <>
      <div className="stack measure"><h1>{t('share.title')}</h1><p>{t('share.intro')}</p></div>
      <form className="cols half" style={{ gap: 0 }} noValidate onSubmit={(e) => { e.preventDefault(); publish() }}>
        <section className="panel private stack">
          <p><Who audience="you" /></p>
          <h2>{t('share.originalLabel')}</h2>
          <p className="note" style={{ fontWeight: 600 }}><bdi>{entry.at}</bdi></p>
          <Prose>{entry.body}</Prose>
        </section>
        <section className="panel shared stack" style={{ '--gap': '1.25rem' } as React.CSSProperties}>
          <p><Who audience={visibility} /></p>
          <h2>{t('share.copyLabel')}</h2>
          <FailureMsg failure={failure} title={t('share.error')} />
          <SelectField label={t('share.clubLabel')} value={clubId} options={targets.map((target) => ({ value: target.id, label: target.name }))}
            onValue={(id) => { setClubId(id); setSectionId(matchIn(targets.find((target) => target.id === id))) }} />
          {!matched && <p className="note">{t('share.sectionUnsure', { section: entry.at })}</p>}
          <SelectField label={t('share.sectionLabel')} value={sectionId} onValue={setSectionId} placeholder={t('section.choose')}
            options={club.sections.map((s) => ({ value: s.id, label: nameOf(s) }))} help={matched && sectionId === matched && t('share.sectionMatched')}
            error={checked && !sectionId && t('validation.sectionRequired')} />
          <TextField label={t('thread.titleLabel')} optional value={title} onValue={setTitle} maxLength={120} />
          <TextArea label={t('share.textLabel')} help={t('share.textHelp')} rows={4} value={body} onValue={setBody} maxLength={10000}
            error={checked && !body.trim() && t('validation.textRequired')} />
          <AudienceField value={visibility} onValue={setVisibility} />
          <div className="row">
            <Button type="submit" pending={pending} pendingLabel={t('share.publishing')}>{t('share.publish', { club: club.name })}</Button>
            <Link className="btn sec" href={`/books/${bookId}`}>{t('common.cancel')}</Link>
          </div>
        </section>
      </form>
    </>
  )
}
