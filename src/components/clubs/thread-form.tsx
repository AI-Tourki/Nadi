'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { createThread } from '@/server/actions/threads'
import { Button, FailureMsg, Radios, SelectField, TextArea, TextField } from '../form'
import { Title } from '../marker'
import { useSectionName, Who } from '../ui'
import { useClientId, useSubmit } from '../use-submit'

export type Audience = 'members' | 'public'
export function AudienceField({ value, onValue }: { value: Audience; onValue: (value: Audience) => void }) {
  const t = useTranslations('thread')
  return (
    <Radios legend={t('audienceLabel')} help={t('audiencePublicHelp')} value={value} onValue={onValue}
      options={[{ value: 'members', label: t('audienceMembers') }, { value: 'public', label: t('audiencePublic') }]} />
  )
}

export function ThreadForm({ clubId, sections, currentId }: { clubId: string; sections: SectionView[]; currentId: string }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [clientId] = useClientId()
  const [sectionId, setSectionId] = useState(currentId)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<Audience>('members')
  const [checked, setChecked] = useState(false)
  function publish() {
    setChecked(true)
    if (!sectionId || !body.trim()) return
    submit(() => createThread({ clientId, clubId, sectionId, title, body, visibility }), ({ threadId }) => router.push(`/clubs/${clubId}/threads/${threadId}`))
  }
  return (
    <form className="form-page" noValidate onSubmit={(e) => { e.preventDefault(); publish() }}>
      <Title>{t('thread.newTitle')}</Title>
      <FailureMsg failure={failure} title={t(failure?.error === 'not_allowed' ? 'club.readOnly' : 'thread.publishError')} />
      <SelectField label={t('thread.sectionLabel')} value={sectionId} onValue={setSectionId} placeholder={t('section.choose')}
        options={sections.map((s) => ({ value: s.id, label: nameOf(s) }))} error={checked && !sectionId && t('validation.sectionRequired')} />
      <TextField label={t('thread.titleLabel')} optional help={t('thread.titleHelp')} value={title} onValue={setTitle} maxLength={120} />
      <TextArea label={t('thread.bodyLabel')} rows={5} value={body} onValue={setBody} maxLength={10000} error={checked && !body.trim() && t('validation.textRequired')} />
      <AudienceField value={visibility} onValue={setVisibility} />
      <p><Who audience={visibility} /></p>
      <div className="row">
        <Button type="submit" pending={pending} pendingLabel={t('thread.publishing')}>{t('thread.publish')}</Button>
        <Link className="btn sec" href={`/clubs/${clubId}`}>{t('common.cancel')}</Link>
      </div>
    </form>
  )
}
