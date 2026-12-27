import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { EntryPage } from '@/components/auth/entry'
import { EmailLinkForm } from '@/components/auth/forms'
import { Link } from '@/i18n/navigation'
import { Title } from '@/components/marker'
import { one } from '@/lib/params'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('resetTitle') }
}

export default async function ForgotPasswordPage({ searchParams }: PageProps<'/[locale]/forgot-password'>) {
  const t = await getTranslations('auth')
  const query = await searchParams
  const next = one(query.next)
  return (
    <EntryPage>
      <div className="stack"><Title>{t('resetTitle')}</Title><p className="lead">{t('resetBody')}</p></div>
      <EmailLinkForm purpose="reset" next={next} />
      <Link className="link" href="/sign-in">{t('goSignIn')}</Link>
    </EntryPage>
  )
}
