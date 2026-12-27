import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { SignUpForm } from '@/components/auth/forms'
import { ReturnLine } from '@/components/auth/return-line'
import { one } from '@/lib/params'
import { safeNext } from '@/lib/safe-next'
import { currentUserId } from '@/lib/supabase/server'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('signUpTitle') }
}

export default async function SignUpPage({ searchParams }: PageProps<'/[locale]/sign-up'>) {
  const [t, locale, query, userId] = await Promise.all([getTranslations('auth'), getLocale(), searchParams, currentUserId()])
  const next = one(query.next)
  if (userId) redirect(safeNext(next, `/${locale}`))
  return (
    <div className="wrap page">
      <div className="narrow stack g2">
        <SignUpForm next={next}><div className="stack g05"><h1>{t('signUpTitle')}</h1><ReturnLine next={next} /></div></SignUpForm>
      </div>
    </div>
  )
}
