import { useTranslations } from 'next-intl'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function ClubNotFound() {
  const t = useTranslations()
  return (
    <div className="wrap pad">
      <Empty as="h1" art="one" title={t('club.notFoundTitle')} body={t('club.notFoundBody')}>
        <Link className="btn" href="/discover?tab=clubs">{t('home.allClubs')}</Link>
      </Empty>
    </div>
  )
}
