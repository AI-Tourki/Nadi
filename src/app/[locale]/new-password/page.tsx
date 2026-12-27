import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { EntryPage } from '@/components/auth/entry'
import { EmailLinkForm, NewPasswordForm } from '@/components/auth/forms'
import { Title } from '@/components/marker'
import { one } from '@/lib/params'
import { currentUserId } from '@/lib/supabase/server'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('newPasswordTitle') }
}

/** Reached from a reset link, which signs the person in. Without that, offer a new link. */
export default async function NewPasswordPage({ searchParams }: PageProps<'/[locale]/new-password'>) {
  const [t, query, userId] = await Promise.all([getTranslations('auth'), searchParams, currentUserId()])
  const next = one(query.next)
  return (
    <EntryPage>
      <div className="stack"><Title>{t(userId ? 'newPasswordTitle' : 'linkExpiredTitle')}</Title>{!userId && <p className="lead">{t('linkExpiredBody')}</p>}</div>
      {userId ? <NewPasswordForm next={next} /> : <EmailLinkForm purpose="reset" next={next} />}
    </EntryPage>
  )
}
