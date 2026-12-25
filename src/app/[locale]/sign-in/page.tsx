import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { SignInForm } from '@/components/auth/forms'
import { ReturnLine } from '@/components/auth/return-line'
import { Msg } from '@/components/ui'
import { one } from '@/lib/params'
import { safeNext } from '@/lib/safe-next'
import { hasAccount } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('signInTitle') }
}

export default async function SignInPage({ searchParams }: PageProps<'/[locale]/sign-in'>) {
  const [t, locale, query, signedIn] = await Promise.all([getTranslations('auth'), getLocale(), searchParams, hasAccount()])
  const next = one(query.next)
  if (signedIn) redirect(safeNext(next, `/${locale}`))
  return (
    <div className="wrap page">
      <div className="narrow stack g2">
        <div className="stack g05"><h1>{t('signInTitle')}</h1><ReturnLine next={next} /></div>
        {one(query.status) === 'signed-out' && <Msg title={t('signedOut')} />}
        <SignInForm next={next} />
      </div>
    </div>
  )
}
