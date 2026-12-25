import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

export default async function LinkExpiredPage() {
  const t = await getTranslations('auth')
  return (
    <main>
      <h1>{t('linkExpiredTitle')}</h1>
      <p>{t('linkExpiredBody')}</p>
      <Link href="/sign-in">{t('goSignIn')}</Link>
    </main>
  )
}
