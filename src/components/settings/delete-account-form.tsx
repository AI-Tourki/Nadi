'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { deleteAccount } from '@/server/actions/account'
import { Button, FailureMsg, TextField } from '../form'
import { Msg } from '../ui'
import { useSubmit } from '../use-submit'

/** The consequences (children) stay in view while the person types the word. */
export function DeleteAccountForm({ children }: { children: ReactNode }) {
  const t = useTranslations('deleteAccount')
  const tErrors = useTranslations('errors')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [typed, setTyped] = useState('')
  const [checked, setChecked] = useState(false)
  const word = t('confirmWord')
  const matches = typed.trim() === word
  const send = () => submit(() => deleteAccount(typed), () => router.replace('/account-deleted'))
  if (failure?.error === 'deletion_interrupted') {
    return (
      <Msg kind="bad" title={<b>{t('interruptedTitle')}</b>}>
        <p>{t('interruptedBody')}</p>
        <Button look="bad small" pending={pending} pendingLabel={t('deleting')} onClick={send}>{tCommon('retry')}</Button>
      </Msg>
    )
  }
  return (
    <div className="stack g2">
      {children}
      <form className="stack panel" style={{ border: '1px solid var(--color-error)' }} noValidate onSubmit={(e) => { e.preventDefault(); setChecked(true); if (matches) send() }}>
        <FailureMsg failure={failure} title={tErrors('generic')} />
        <TextField label={t('confirmLabel', { word })} value={typed} onValue={setTyped} autoComplete="off" error={checked && !matches && t('confirmMismatch', { word })} />
        <div className="row">
          <Button type="submit" look="bad" pending={pending} pendingLabel={t('deleting')}>{t('submit')}</Button>
          <Link className="btn sec" href="/settings/account">{t('keep')}</Link>
        </div>
      </form>
    </div>
  )
}
