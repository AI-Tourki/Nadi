import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icon'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function BookNotFound() {
  const t = useTranslations()
  return (
    <div className="wrap page">
      <Empty as="h1" art="shelf-gap" title={t('book.notFoundTitle')} body={t('book.notFoundBody')}>
        <Link className="btn" href="/discover"><Icon name="search" />{t('home.searchLabel')}</Link>
      </Empty>
    </div>
  )
}
