import { getTranslations } from 'next-intl/server'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default async function AccountDeletedPage() {
  const t = await getTranslations()
  return (
    <div className="wrap page">
      <Empty as="h1" art="door" title={t('deleteAccount.doneTitle')} body={t('deleteAccount.doneBody')}><Link className="btn" href="/">{t('errors.goHome')}</Link></Empty>
    </div>
  )
}
