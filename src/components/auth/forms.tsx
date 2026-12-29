'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { emailSchema, PASSWORD_MIN } from '@/lib/schemas'
import { requestPasswordReset, resendConfirmation, setNewPassword, signIn, signUp } from '@/server/actions/auth'
import { Button, Check, FailureMsg, LinkButton, TextField } from '../form'
import { Icon } from '../icon'
import { Title } from '../marker'
import { Address, Msg } from '../ui'
import { useSubmit } from '../use-submit'

const validEmail = (email: string) => emailSchema.shape.email.safeParse(email.trim()).success
const withNext = (pathname: string, next?: string) => ({ pathname, query: next ? { next } : {} })

function EmailField({ value, onValue, checked, help }: { value: string; onValue: (v: string) => void; checked: boolean; help?: string }) {
  const t = useTranslations()
  return (
    <TextField label={t('auth.email')} type="email" inputMode="email" autoComplete="email" dir="ltr" value={value} onValue={onValue} help={help}
      error={checked && !validEmail(value) && t(value.trim() ? 'validation.emailInvalid' : 'validation.required')} />
  )
}

function PasswordField({ label, value, onValue, isNew, error }: { label: string; value: string; onValue: (v: string) => void; isNew: boolean; error: string | false }) {
  const t = useTranslations('auth')
  const [shown, setShown] = useState(false)
  return (
    <div>
      <TextField label={label} type={shown ? 'text' : 'password'} dir="ltr" autoComplete={isNew ? 'new-password' : 'current-password'}
        value={value} onValue={onValue} help={isNew && t('passwordHelp', { min: PASSWORD_MIN })} error={error} />
      <LinkButton onClick={() => setShown(!shown)}>{t(shown ? 'hidePassword' : 'showPassword')}</LinkButton>
    </div>
  )
}

export function SignInForm({ next }: { next?: string }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const resend = useSubmit()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [checked, setChecked] = useState(false)
  const [resent, setResent] = useState(false)
  function send() {
    setChecked(true)
    if (validEmail(email) && password) submit(() => signIn({ email: email.trim(), password, next }))
  }
  return (
    <>
      {failure?.error === 'email_not_confirmed' ? (
        <Msg kind="wait" title={t('auth.notConfirmed')}>
          {resent ? <p className="plain">{t('auth.resent')}</p>
            : <LinkButton aria-disabled={resend.pending} onClick={() => resend.submit(() => resendConfirmation({ email: email.trim(), next }), () => setResent(true))}>{t('auth.resend')}</LinkButton>}
          <FailureMsg failure={resend.failure} title={t('errors.generic')} />
        </Msg>
      ) : <FailureMsg failure={failure} title={t(failure?.error === 'wrong_credentials' ? 'auth.wrongCredentials' : 'errors.generic')} />}
      <form noValidate onSubmit={(e) => { e.preventDefault(); send() }}>
        <EmailField value={email} onValue={setEmail} checked={checked} />
        <PasswordField label={t('auth.password')} isNew={false} value={password} onValue={setPassword} error={checked && !password && t('validation.required')} />
        <Button type="submit" pending={pending} look="wide">{t('auth.signIn')}</Button>
        <Link className="link" href={withNext('/forgot-password', next)}>{t('auth.forgot')}</Link>
      </form>
      <p className="switch">{t('auth.noAccount')} <Link className="link" href={withNext('/sign-up', next)}>{t('auth.goSignUp')}</Link></p>
    </>
  )
}

export function SignUpForm({ next, children }: { next?: string; children: React.ReactNode }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [checked, setChecked] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const short = password.length < PASSWORD_MIN
  function send() {
    setChecked(true)
    if (name.trim() && validEmail(email) && !short && agreed) submit(() => signUp({ displayName: name, email: email.trim(), password, agreed, next }), (data) => setSentTo(data.email))
  }
  if (sentTo) return <CheckEmail email={sentTo} next={next} />
  return (
    <>
      {children}
      {failure?.error === 'email_taken' ? (
        <Msg kind="bad" title={t('auth.emailTaken')}><Link className="link" href={withNext('/sign-in', next)}>{t('auth.goSignIn')}</Link></Msg>
      ) : <FailureMsg failure={failure} title={t('errors.generic')} />}
      <form noValidate onSubmit={(e) => { e.preventDefault(); send() }}>
        <TextField label={t('auth.displayName')} help={t('settings.displayNameHelp')} autoComplete="nickname" maxLength={60} value={name} onValue={setName}
          error={checked && !name.trim() && t('validation.required')} />
        <EmailField value={email} onValue={setEmail} checked={checked} help={t('auth.emailHelp')} />
        <PasswordField label={t('auth.password')} isNew value={password} onValue={setPassword} error={checked && short && t('validation.passwordShort')} />
        <div>
          {/* The texts open beside the form, so nothing typed is lost. */}
          <Check className="agree" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} aria-invalid={(checked && !agreed) || undefined} label={t.rich('auth.agree', {
            terms: (words) => <Link className="link" href="/terms" target="_blank">{words}</Link>, privacy: (words) => <Link className="link" href="/privacy" target="_blank">{words}</Link>,
          })} />
          {checked && !agreed && <p className="err" role="alert"><Icon name="alert" /><span>{t('validation.agreeRequired')}</span></p>}
        </div>
        <Button type="submit" pending={pending} look="wide">{t('auth.signUp')}</Button>
      </form>
      <p className="switch">{t('auth.haveAccount')} <Link className="link" href={withNext('/sign-in', next)}>{t('auth.goSignIn')}</Link></p>
    </>
  )
}

function CheckEmail({ email, next }: { email: string; next?: string }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [resent, setResent] = useState(false)
  const [before, after] = t('auth.checkEmailBody', { email }).split(email)
  return (
    <>
      {resent && <Msg title={t('auth.resent')} />}
      <FailureMsg failure={failure} title={t('errors.generic')} />
      <div className="stack"><Title>{t('auth.checkEmailTitle')}</Title><p className="lead" role="status">{before}<Address>{email}</Address>{after}</p></div>
      {!resent && <div><Button look="sec" pending={pending} onClick={() => submit(() => resendConfirmation({ email, next }), () => setResent(true))}>{t('auth.resend')}</Button></div>}
    </>
  )
}

/** Asks for an address and sends a link to it: a password reset, or the confirmation once more. */
export function EmailLinkForm({ purpose, next }: { purpose: 'reset' | 'confirm'; next?: string }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [email, setEmail] = useState('')
  const [checked, setChecked] = useState(false)
  const [sent, setSent] = useState(false)
  function send() {
    setChecked(true)
    const input = { email: email.trim(), next }
    if (validEmail(email)) submit(() => (purpose === 'reset' ? requestPasswordReset(input) : resendConfirmation(input)), () => setSent(true))
  }
  if (sent) return <Msg title={t('auth.resetSent')} />
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); send() }}>
      <FailureMsg failure={failure} title={t('errors.generic')} />
      <EmailField value={email} onValue={setEmail} checked={checked} />
      <Button type="submit" look="wide" pending={pending}>{t(purpose === 'reset' ? 'auth.resetSend' : 'auth.resend')}</Button>
    </form>
  )
}

export function NewPasswordForm({ next }: { next?: string }) {
  const t = useTranslations()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [password, setPassword] = useState('')
  const [checked, setChecked] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const short = password.length < PASSWORD_MIN
  function save() {
    setChecked(true)
    if (!short) submit(() => setNewPassword({ password, next }), (data) => setDone(data.next))
  }
  if (done) {
    return (
      <>
        <Msg title={t('auth.passwordChanged')} />
        {/* A full path including the language, already checked by the server. */}
        <div><Button onClick={() => window.location.assign(done)}>{t('auth.continue')}</Button></div>
      </>
    )
  }
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <FailureMsg failure={failure} title={t(failure?.error === 'same_password' ? 'auth.samePassword' : 'errors.generic')} />
      {failure?.error === 'not_signed_in' && <LinkButton onClick={() => router.push('/forgot-password')}>{t('auth.resetTitle')}</LinkButton>}
      <PasswordField label={t('auth.newPassword')} isNew value={password} onValue={setPassword} error={checked && short && t('validation.passwordShort')} />
      <Button type="submit" look="wide" pending={pending} pendingLabel={t('common.saving')}>{t('auth.newPasswordSave')}</Button>
    </form>
  )
}
