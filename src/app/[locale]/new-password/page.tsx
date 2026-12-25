import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { EmailLinkForm, NewPasswordForm } from '@/components/auth/forms'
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
    <div className="wrap page">
      <div className="narrow stack g2">
        <h1>{t(userId ? 'newPasswordTitle' : 'linkExpiredTitle')}</h1>
        {userId ? <NewPasswordForm next={next} /> : <><p>{t('linkExpiredBody')}</p><EmailLinkForm purpose="reset" next={next} /></>}
      </div>
    </div>
  )
}
