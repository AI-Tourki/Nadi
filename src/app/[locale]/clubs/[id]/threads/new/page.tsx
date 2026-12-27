import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound, redirect } from 'next/navigation'
import { ThreadForm } from '@/components/clubs/thread-form'
import { BackLink } from '@/components/ui'
import { idParam } from '@/lib/params'
import { sectionView } from '@/lib/spoilers'
import { getClubAccess } from '@/server/clubs'
import { loadPlaces } from '@/server/places'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('thread'))('newTitle') }
}

export default async function NewThreadPage({ params }: PageProps<'/[locale]/clubs/[id]/threads/new'>) {
  const id = idParam((await params).id)
  const { db, userId, reader } = await requireUser(`/clubs/${id}/threads/new`)
  const access = await getClubAccess(db, id, userId)
  if (!access) notFound()
  // The club page explains what this person may do and why.
  if (!access.canStart) redirect(`/${await getLocale()}/clubs/${id}`)
  const { sections, place } = (await loadPlaces(db, reader, [id])).get(id) ?? { sections: [], place: null }
  return (
    <div className="wrap page">
      <div className="measure stack g2" style={{ marginInline: 'auto' }}>
        <BackLink href={`/clubs/${id}`}>{access.club.name}</BackLink>
        <ThreadForm clubId={id} sections={sections.map((s) => sectionView(s, place))} currentId={sections.find((s) => s.position === place)?.id ?? ''} />
      </div>
    </div>
  )
}
