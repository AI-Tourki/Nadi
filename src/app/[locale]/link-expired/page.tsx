import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { EntryPage } from '@/components/auth/entry'
import { EmailLinkForm } from '@/components/auth/forms'
import { Link } from '@/i18n/navigation'
import { Title } from '@/components/marker'
import { one } from '@/lib/params'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('linkExpiredTitle') }
}

export default async function LinkExpiredPage({ searchParams }: PageProps<'/[locale]/link-expired'>) {
  const t = await getTranslations('auth')
  const query = await searchParams
  const next = one(query.next)
  return (
    <EntryPage>
      <div className="stack"><Title>{t('linkExpiredTitle')}</Title><p className="lead">{t('linkExpiredBody')}</p></div>
      <EmailLinkForm purpose={one(query.type) === 'recovery' ? 'reset' : 'confirm'} next={next} />
      <Link className="link" href="/sign-in">{t('goSignIn')}</Link>
    </EntryPage>
  )
}
