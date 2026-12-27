import { useTranslations } from 'next-intl'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function PersonNotFound() {
  const t = useTranslations()
  return (
    <div className="wrap pad">
      <Empty as="h1" art="gap" title={t('profile.notFoundTitle')} body={t('profile.notFoundBody')}><Link className="btn" href="/">{t('errors.goHome')}</Link></Empty>
    </div>
  )
}
