import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { AuthForm } from '../auth-form'

export default async function SignUpPage({ searchParams }: PageProps<'/[locale]/sign-up'>) {
  const t = await getTranslations('auth')
  const { next } = await searchParams
  const target = typeof next === 'string' ? next : undefined
  return (
    <main>
      <h1>{t('signUpTitle')}</h1>
      <AuthForm mode="signUp" next={target} />
      <Link href={{ pathname: '/sign-in', query: target ? { next: target } : {} }}>{t('goSignIn')}</Link>
    </main>
  )
}
