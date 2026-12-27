import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icon'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function BookNotFound() {
  const t = useTranslations()
  return (
    <div className="wrap pad">
      <Empty as="h1" art="gap" title={t('book.notFoundTitle')} body={t('book.notFoundBody')}>
        <Link className="btn" href="/discover"><Icon name="search" /><span>{t('home.searchLabel')}</span></Link>
      </Empty>
    </div>
  )
}
