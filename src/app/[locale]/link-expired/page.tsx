import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { EmailLinkForm } from '@/components/auth/forms'
import { Link } from '@/i18n/navigation'
import { one } from '@/lib/params'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('linkExpiredTitle') }
}

export default async function LinkExpiredPage({ searchParams }: PageProps<'/[locale]/link-expired'>) {
  const t = await getTranslations('auth')
  const query = await searchParams
  const next = one(query.next)
  return (
    <div className="wrap page">
      <div className="narrow stack g2">
        <h1>{t('linkExpiredTitle')}</h1>
        <p>{t('linkExpiredBody')}</p>
        <EmailLinkForm purpose={one(query.type) === 'recovery' ? 'reset' : 'confirm'} next={next} />
        <Link className="link" href="/sign-in">{t('goSignIn')}</Link>
      </div>
    </div>
  )
}
