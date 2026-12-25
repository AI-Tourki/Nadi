import { getTranslations } from 'next-intl/server'
import { AuthForm } from '../auth-form'

export default async function NewPasswordPage({ searchParams }: PageProps<'/[locale]/new-password'>) {
  const t = await getTranslations('auth')
  const { next } = await searchParams
  const target = typeof next === 'string' ? next : undefined
  return (
    <main>
      <h1>{t('newPasswordTitle')}</h1>
      <AuthForm mode="newPassword" next={target} />
    </main>
  )
}
