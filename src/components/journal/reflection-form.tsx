'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { saveReflection } from '@/server/actions/journal'
import { Button, FailureMsg, TextArea } from '../form'
import { Who } from '../ui'
import { useClientId, useSubmit } from '../use-submit'

type Props = { bookId: string; shelfEntryId: string; originalId: string | null; hasOriginal: boolean; initial: string }

/** The second half of the sheet. Saving again edits the same reflection. */
export function ReflectionForm({ bookId, shelfEntryId, originalId, hasOriginal, initial }: Props) {
  const t = useTranslations()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [clientId] = useClientId()
  const [body, setBody] = useState(initial)
  const [missing, setMissing] = useState(false)
  function save() {
    setMissing(!body.trim())
    if (!body.trim()) return
    submit(() => saveReflection({ clientId, shelfEntryId, body, reflectsOnId: originalId }), () => router.replace(`/books/${bookId}/reflection?saved=1`))
  }
  return (
    <form aria-labelledby="question" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <h2 className="ask" id="question">{t(hasOriginal ? 'reflection.question' : 'reflection.noneBody')}</h2>
      <FailureMsg failure={failure} title={t('reflection.saveError')} />
      <TextArea label={t(hasOriginal ? 'reflection.answerLabel' : 'reflection.firstLabel')} rows={4}
        placeholder={hasOriginal ? t('reflection.answerPlaceholder') : ' '} value={body} onValue={setBody} maxLength={10000}
        error={missing && !body.trim() && t('validation.textRequired')} />
      <div className="row">
        <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('reflection.save')}</Button>
        <Link className="link" href={`/books/${bookId}`}>{t('reflection.later')}</Link>
      </div>
      <p><Who audience="you" /></p>
    </form>
  )
}
