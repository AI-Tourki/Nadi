import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { AuthForm } from '../auth-form'

export default async function SignInPage({ searchParams }: PageProps<'/[locale]/sign-in'>) {
  const t = await getTranslations('auth')
  const { next } = await searchParams
  const target = typeof next === 'string' ? next : undefined
  return (
    <main>
      <h1>{t('signInTitle')}</h1>
      <AuthForm mode="signIn" next={target} />
      <Link href={{ pathname: '/sign-up', query: target ? { next: target } : {} }}>{t('goSignUp')}</Link>
      <Link href={{ pathname: '/forgot-password', query: target ? { next: target } : {} }}>{t('forgot')}</Link>
    </main>
  )
}
