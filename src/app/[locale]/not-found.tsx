import { useTranslations } from 'next-intl'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function NotFound() {
  const t = useTranslations('errors')
  return (
    <div className="wrap page">
      <Empty as="h1" art="shelf-gap" title={t('notFoundTitle')} body={t('notFoundBody')}><Link className="btn" href="/">{t('goHome')}</Link></Empty>
    </div>
  )
}
