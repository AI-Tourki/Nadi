import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { EntryPage } from '@/components/auth/entry'
import { SignUpForm } from '@/components/auth/forms'
import { ReturnLine } from '@/components/auth/return-line'
import { Title } from '@/components/marker'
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
    <EntryPage>
      <SignUpForm next={next}><div className="stack"><Title>{t('signUpTitle')}</Title><ReturnLine next={next} /></div></SignUpForm>
    </EntryPage>
  )
}
