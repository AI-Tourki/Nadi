import { useTranslations } from 'next-intl'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function ClubNotFound() {
  const t = useTranslations()
  return (
    <div className="wrap page">
      <Empty as="h1" art="door" title={t('club.notFoundTitle')} body={t('club.notFoundBody')}>
        <Link className="btn" href="/discover?tab=clubs">{t('home.allClubs')}</Link>
      </Empty>
    </div>
  )
}
