import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { MembershipBox } from '@/components/clubs/membership'
import { LaterSections, PlaceForm, RecordVisit } from '@/components/clubs/place-form'
import { ThreadRow } from '@/components/clubs/thread-row'
import { Patch } from '@/components/art'
import { Icon } from '@/components/icon'
import { LoadError } from '@/components/load-error'
import { Avatar, Cover, Empty, Msg, Name, Prose, Skeleton, useParticipation, Who } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { attempt } from '@/lib/attempt'
import { idParam, one } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { bookText, pick } from '@/lib/text'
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
    <>
      <ClubHead access={access} />
      <div className="wrap cols">
        <div className="main">
          <Suspense key={`${reveal}${pages}`} fallback={<TalkLoading />}>
            <Talk id={id} reveal={reveal} pages={pages} />
          </Suspense>
        </div>
        <About access={access} />
      </div>
      {(access.membership === 'approved' || access.membership === 'host') && <RecordVisit clubId={id} />}
    </>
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
    <header className="club-head">
      <div className="wrap">
        <Link href={`/books/${club.book.id}`} aria-label={title}><Patch clubId={club.id} large><Cover book={club.book} language={club.language} /></Patch></Link>
        <div>
          <h1 className={club.name.length > 28 ? 'long' : undefined}><Name>{club.name}</Name></h1>
          <p className="lead">{t('club.readsBook', { title })}</p>
          <p className="facts">
            {club.host && <span><Avatar name={club.host.name} url={club.host.avatarUrl} /><Link href={`/people/${club.host.id}`}>{t('club.hostedBy', { host: club.host.name })}</Link></span>}
            <span>{t(club.language === 'ar' ? 'language.discussionAr' : 'language.discussionEn')}</span>
          </p>
        </div>
        <div className="mine-status"><Membership access={access} membership={membership} /></div>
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
    <aside>
      {club.description && <section><h2>{t('about')}</h2><Prose>{club.description}</Prose></section>}
      <section><h2>{t('rules')}</h2><Prose>{club.rules}</Prose></section>
      {membership !== 'guest' && membership !== 'none' && <section><h2>{t('howItWorks')}</h2><HowItWorks access={access} /></section>}
    </aside>
  )
}

function HowItWorks({ access }: { access: Access }) {
  return <p>{useRules(access)}</p>
}

async function TalkLoading() {
  const t = await getTranslations()
  return (
    <section className="talk" aria-busy="true">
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
  if (!loaded) return <section className="talk"><h2>{t('club.discussions')}</h2><LoadError title={t('club.errorTitle')} /></section>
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
  const start = <Link className="btn" href={`/clubs/${id}/threads/new`}><Icon name="pen" /><span>{t('club.startThread')}</span></Link>

  return (
    <>
      {membership !== 'removed' && <PlaceForm key={current?.id ?? 'none'} clubId={id} sections={sections} currentId={current?.id ?? null} />}
      {revealed && (
        <section className="talk">
          <Msg kind="eye" title={t('spoiler.revealed', { section: nameOf(revealed) })}><Link className="link" href={`/clubs/${id}`}>{t('spoiler.hideAgain')}</Link></Msg>
          {inRevealed.length ? <ul className="posts">{inRevealed.map(row)}</ul> : <p>{t('spoiler.revealedEmpty', { section: nameOf(revealed) })}</p>}
        </section>
      )}
      <section className="talk">
        <div className="split">
          <h2>
            {t('club.discussions')}{' '}
            <span className="upto">{current && current.position > 0 ? t('club.upTo', { section: nameOf(current) }) : t('club.upToStart')}</span>
          </h2>
          {canStart && inPlace.length > 0 && start}
        </div>
        {member && <p><Who audience="members" /></p>}
        {member && !club.archived_at && !canStart && <p>{t(canReply ? 'club.canReplyOnly' : 'club.readOnly')}</p>}
        {inPlace.length ? <ul className="posts">{inPlace.map(row)}</ul>
          : canStart ? <Empty as="h3" art="one" title={t('club.emptyTitle')} body={t('club.emptyBody')}>{start}</Empty>
          : member ? <p>{t('club.emptyReadOnlyBody')}</p>
          : <div className="stack"><h3>{t('club.emptyVisitorTitle')}</h3><p>{t('club.emptyVisitorBody')}</p></div>}
        {threads.length === PAGE * pages && pages < 10 && (
          <p><Link className="btn sec" scroll={false} href={{ pathname: `/clubs/${id}`, query: { ...(reveal && { reveal }), pages: pages + 1 } }}>{t('common.loadMore')}</Link></p>
        )}
      </section>
      {/* Someone who has not answered yet is asked the question first, not offered spoilers. */}
      {place !== null && membership !== 'removed' && <LaterSections clubId={id} sections={later} />}
    </>
  )
}
