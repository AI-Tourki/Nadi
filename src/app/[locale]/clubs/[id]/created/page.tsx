import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { CopyClubLink } from '@/components/clubs/copy-link'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam } from '@/lib/params'
import { getClubAccess } from '@/server/clubs'
import { requireUser } from '@/server/require-user'

export default async function ClubCreatedPage({ params }: PageProps<'/[locale]/clubs/[id]/created'>) {
  const id = idParam((await params).id)
  const { db, userId } = await requireUser(`/clubs/${id}`)
  const access = await getClubAccess(db, id, userId)
  if (access?.membership !== 'host') redirect(`/${await getLocale()}/clubs/${id}`)
  const t = await getTranslations()
  return (
    <div className="wrap page">
      <Empty as="h1" art="club-empty" title={t('createClub.created', { club: access.club.name })} body={t('host.noMembersBody')}>
        <Link className="btn" href={`/clubs/${id}`}>{t('thread.seeClub')}</Link>
        <CopyClubLink clubId={id} />
      </Empty>
    </div>
  )
}
