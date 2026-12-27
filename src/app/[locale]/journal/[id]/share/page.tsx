import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { ShareForm } from '@/components/clubs/share-form'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam } from '@/lib/params'
import { pick } from '@/lib/text'
import { getShareTargets } from '@/server/clubs'
import { findEntry } from '@/server/journal'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('share'))('title') }
}

export default async function SharePage({ params }: PageProps<'/[locale]/journal/[id]/share'>) {
  const id = idParam((await params).id)
  const { db, userId } = await requireUser(`/journal/${id}/share`)
  const [t, locale, entry] = await Promise.all([getTranslations(), getLocale(), findEntry(db, id)])
  if (!entry) notFound()
  const bookId = entry.shelf.book.id
  const targets = await getShareTargets(db, userId, bookId)
  if (!targets.length) {
    return (
      <div className="wrap page">
        <Empty as="h1" art="club-empty" title={t('share.noClubTitle')} body={t('share.noClubBody')}>
          <Link className="btn" href={`/books/${bookId}`}>{t('share.findClub')}</Link>
          <Link className="btn sec" href={{ pathname: '/clubs/new', query: { book: bookId } }}>{t('nav.createClub')}</Link>
        </Empty>
      </div>
    )
  }
  return (
    <div className="wrap page stack g2">
      <ShareForm bookId={bookId} entry={{
        id, body: entry.body, bookSectionId: entry.book_section_id,
        at: entry.kind === 'reflection' ? t('journal.reflectionTag') : pick(locale, entry.section_label_ar, entry.section_label_en),
      }} targets={targets.map(({ club, sections }) => ({ id: club.id, name: club.name, sections }))} />
    </div>
  )
}
