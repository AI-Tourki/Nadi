import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { MembershipBox } from '@/components/clubs/membership'
import { LaterSections, PlaceForm, RecordVisit } from '@/components/clubs/place-form'
import { ThreadRow } from '@/components/clubs/thread-row'
import { Icon } from '@/components/icon'
import { LoadError } from '@/components/load-error'
import { Cover, Empty, Prose, Skeleton, useParticipation } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { attempt } from '@/lib/attempt'
import { idParam, one } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { bookText, langOf, pick } from '@/lib/text'
import { getClubAccess, getClubPage } from '@/server/clubs'
import { getReader } from '@/server/reader'

export async function generateMetadata({ params }: PageProps<'/[locale]/clubs/[id]'>): Promise<Metadata> {
  const [db, userId, locale, t] = await Promise.all([createClient(), currentUserId(), getLocale(), getTranslations('meta')])
  const access = await getClubAccess(db, idParam((await params).id), userId)
  if (!access) return {}
  const { club } = access
  const { title } = bookText(club.book, locale)
  return { title: club.name, description: club.description || (club.host ? t('clubDescription', { title, host: club.host.name }) : undefined) }
}

type Access = NonNullable<Awaited<ReturnType<typeof getClubAccess>>>

export default async function ClubPage({ params, searchParams }: PageProps<'/[locale]/clubs/[id]'>) {
  const id = idParam((await params).id)
  const query = await searchParams
  const [db, userId] = await Promise.all([createClient(), currentUserId()])
  const access = await getClubAccess(db, id, userId)
  if (!access) notFound()
  const reveal = one(query.reveal)
  const pages = Math.min(Math.max(Number.parseInt(one(query.pages) ?? '1', 10) || 1, 1), 10)
  return (
    <div className="wrap page">
      <div className="stack g2 flush">
        <ClubHead access={access} />
        <div className="cols b">
          <div className="stack g3 min0">
            <Suspense key={`${reveal}${pages}`} fallback={<TalkLoading />}>
              <Talk id={id} reveal={reveal} pages={pages} />
            </Suspense>
          </div>
          <About access={access} />
        </div>
      </div>
      {(access.membership === 'approved' || access.membership === 'host') && <RecordVisit clubId={id} />}
    </div>
  )
}

function useRules(access: Access) {
  const describe = useParticipation()
  return describe(access.club)
}

async function ClubHead({ access }: { access: Access }) {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()])
  const { club, membership } = access
  const { title } = bookText(club.book, locale)
  return (
    <header className="shared" style={{ marginInline: 'calc(50% - 50vw)', paddingBlock: '1.75rem' }}>
      <div className="wrap cols b" style={{ gap: '1.5rem 3rem', alignItems: 'end' }}>
        <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'start', gap: '1.25rem' }}>
          <Link className="w-s" href={`/books/${club.book.id}`} aria-label={title}><Cover book={club.book} language={club.language} /></Link>
          <div className="grow stack g05">
            <h1 lang={langOf(club.name)} style={{ fontSize: 'clamp(2rem,1.5rem + 2vw,3rem)' }}>{club.name}</h1>
            <p>{t('club.readsBook', { title })}</p>
            <ul className="facts" style={{ color: 'inherit' }}>
              {club.host && <li><Link href={`/people/${club.host.id}`} style={{ color: 'inherit' }}>{t('club.hostedBy', { host: club.host.name })}</Link></li>}
              <li>{t(club.language === 'ar' ? 'language.discussionAr' : 'language.discussionEn')}</li>
            </ul>
          </div>
        </div>
        <div className="stack g05"><Membership access={access} membership={membership} /></div>
      </div>
    </header>
  )
}

function Membership({ access, membership }: { access: Access; membership: Access['membership'] }) {
  const rules = useRules(access)
  const { club } = access
  return (
    <MembershipBox clubId={club.id} name={club.name} membership={membership} archived={club.archived_at !== null}
      needsApproval={club.join_policy === 'approval'} rules={rules} />
  )
}

async function About({ access }: { access: Access }) {
  const t = await getTranslations('club')
  const { club, membership } = access
  return (
    <aside className="stack g2">
      {club.description && <section className="stack g05"><h2>{t('about')}</h2><Prose>{club.description}</Prose></section>}
      <section className="stack g05"><h2>{t('rules')}</h2><Prose>{club.rules}</Prose></section>
      {membership !== 'guest' && membership !== 'none' && <section className="stack g05"><h2>{t('howItWorks')}</h2><HowItWorks access={access} /></section>}
    </aside>
  )
}

function HowItWorks({ access }: { access: Access }) {
  return <p>{useRules(access)}</p>
}

async function TalkLoading() {
  const t = await getTranslations()
  return (
    <section className="stack" aria-busy="true">
      <h2>{t('club.discussions')}</h2>
      <p role="status">{t('common.loading')}</p>
      <Skeleton widths={[80, 45, 70, 35]} />
    </section>
  )
}

const PAGE = 50

/** The reader's place, then the discussions within it. Later sections are named, never described. */
async function Talk({ id, reveal, pages }: { id: string; reveal?: string; pages: number }) {
  const [t, locale, db, reader] = await Promise.all([getTranslations(), getLocale(), createClient(), getReader()])
  const loaded = await attempt(getClubPage(db, id, reader, { revealSectionId: reveal, limit: PAGE * pages }))
  if (!loaded) return <section className="stack"><h2>{t('club.discussions')}</h2><LoadError title={t('club.errorTitle')} /></section>
  if (!loaded.data) notFound()
  const { sections, place, threads, membership, canStart, canReply, club } = loaded.data

  const nameOf = (s: (typeof sections)[number]) => (s.nameHidden ? t('section.hiddenName', { number: s.position }) : pick(locale, s.labelAr, s.labelEn))
  const byId = new Map(sections.map((s) => [s.id, s]))
  const current = place === null ? undefined : sections.find((s) => s.position === place)
  const revealed = sections.find((s) => s.id === reveal && !s.reached)
  const later = sections.filter((s) => !s.reached && s !== revealed)
  const row = (thread: (typeof threads)[number]) => {
    const section = byId.get(thread.sectionId)
    return section && <ThreadRow key={thread.id} clubId={id} thread={thread} section={section} revealed={thread.sectionId === revealed?.id} />
  }
  const inPlace = threads.filter((thread) => thread.sectionId !== revealed?.id)
  const inRevealed = threads.filter((thread) => thread.sectionId === revealed?.id)
  const member = membership === 'approved' || membership === 'host'
  const start = <Link className="btn" href={`/clubs/${id}/threads/new`}>{t('club.startThread')}</Link>

  return (
    <>
      {membership !== 'removed' && <PlaceForm key={current?.id ?? 'none'} clubId={id} sections={sections} currentId={current?.id ?? null} />}
      {revealed && (
        <section className="stack">
          <div className="msg wait" role="status">
            <Icon name="eye" />
            <div className="grow row between">
              <p>{t('spoiler.revealed', { section: nameOf(revealed) })}</p>
              <Link className="link" href={`/clubs/${id}`}>{t('spoiler.hideAgain')}</Link>
            </div>
          </div>
          {inRevealed.length ? <ul className="rows">{inRevealed.map(row)}</ul> : <p>{t('spoiler.revealedEmpty', { section: nameOf(revealed) })}</p>}
        </section>
      )}
      <section className="stack">
        <div className="row between">
          <h2>
            {t('club.discussions')}{' '}
            <span className="soft" style={{ fontWeight: 400 }}>{current && current.position > 0 ? t('club.upTo', { section: nameOf(current) }) : t('club.upToStart')}</span>
          </h2>
          {canStart && inPlace.length > 0 && start}
        </div>
        {member && !club.archived_at && !canStart && <p>{t(canReply ? 'club.canReplyOnly' : 'club.readOnly')}</p>}
        {inPlace.length ? <ul className="rows">{inPlace.map(row)}</ul>
          : canStart ? <Empty as="h3" art="club-empty" title={t('club.emptyTitle')} body={t('club.emptyBody')}>{start}</Empty>
          : member ? <p>{t('club.emptyReadOnlyBody')}</p>
          : <div className="stack g05"><h3>{t('club.emptyVisitorTitle')}</h3><p>{t('club.emptyVisitorBody')}</p></div>}
        {threads.length === PAGE * pages && pages < 10 && (
          <Link className="btn sec" scroll={false} href={{ pathname: `/clubs/${id}`, query: { ...(reveal && { reveal }), pages: pages + 1 } }}>{t('common.loadMore')}</Link>
        )}
      </section>
      {/* Someone who has not answered yet is asked the question first, not offered spoilers. */}
      {place !== null && membership !== 'removed' && <LaterSections clubId={id} sections={later} />}
    </>
  )
}
