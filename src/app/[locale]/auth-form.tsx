'use client'

import { useTranslations } from 'next-intl'
import { useActionState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { PASSWORD_MIN } from '@/lib/schemas'
import { requestPasswordReset, setNewPassword, signIn, signUp } from '@/server/actions/auth'

type Mode = 'signIn' | 'signUp' | 'forgot' | 'newPassword'

/** Unstyled form for all four auth steps. The designed screens replace it and call the same actions. */
export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
  const t = useTranslations()
  const router = useRouter()
  const [message, submit, pending] = useActionState(async (_previous: string | null, form: FormData) => {
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    if (mode === 'signIn') {
      const result = await signIn({ email, password, next })
      if (result.ok) return null
      if (result.error === 'wrong_credentials') return t('auth.wrongCredentials')
      return result.error === 'email_not_confirmed' ? t('auth.notConfirmed') : t('errors.generic')
    }
    if (mode === 'signUp') {
      const result = await signUp({ email, password, displayName: String(form.get('displayName') ?? ''), next })
      return result.ok ? t('auth.checkEmailBody', { email: result.data.email }) : t('errors.generic')
    }
    if (mode === 'forgot') {
      const result = await requestPasswordReset({ email, next })
      return result.ok ? t('auth.resetSent') : t('errors.generic')
    }
    const result = await setNewPassword({ password, next })
    if (!result.ok) return t('errors.generic')
    router.refresh()
    return t('auth.passwordChanged')
  }, null)

  const label = {
    signIn: t('auth.signIn'), signUp: t('auth.signUp'), forgot: t('auth.resetSend'), newPassword: t('auth.newPasswordSave'),
  }[mode]
  return (
    <form action={submit}>
      {mode === 'signUp' && <label>{t('auth.displayName')} <input name="displayName" dir="auto" required maxLength={60} /></label>}
      {mode !== 'newPassword' && <label>{t('auth.email')} <input name="email" type="email" dir="ltr" autoComplete="email" required /></label>}
      {mode !== 'forgot' && (
        <label>
          {t('auth.password')}{' '}
          <input name="password" type="password" dir="ltr" required minLength={mode === 'signIn' ? undefined : PASSWORD_MIN}
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} />
        </label>
      )}
      <button type="submit" aria-disabled={pending}>{label}</button>
      <p role="status">{message}</p>
    </form>
  )
}
