import { getTranslations } from 'next-intl/server'
import { AuthForm } from '../auth-form'

export default async function ForgotPasswordPage({ searchParams }: PageProps<'/[locale]/forgot-password'>) {
  const t = await getTranslations('auth')
  const { next } = await searchParams
  const target = typeof next === 'string' ? next : undefined
  return (
    <main>
      <h1>{t('resetTitle')}</h1>
      <AuthForm mode="forgot" next={target} />
    </main>
  )
}
