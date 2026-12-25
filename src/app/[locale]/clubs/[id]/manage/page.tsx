import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { CopyClubLink } from '@/components/clubs/copy-link'
import { ClubRules, MemberRow, ReportCard, RequestRow } from '@/components/clubs/host-controls'
import { Notices } from '@/components/clubs/notices'
import { BackLink, Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam, one } from '@/lib/params'
import { getClubAccess, getHostPage, getReportedPost } from '@/server/clubs'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('host'))('title') }
}

const tabs = { requests: 'tabRequests', reports: 'tabReports', members: 'tabMembers', settings: 'tabSettings' } as const
type Tab = keyof typeof tabs

export default async function ManagePage({ params, searchParams }: PageProps<'/[locale]/clubs/[id]/manage'>) {
  const id = idParam((await params).id)
  const asked = one((await searchParams).tab)
  const tab: Tab = asked && asked in tabs ? (asked as Tab) : 'requests'
  const { db, userId, reader } = await requireUser(`/clubs/${id}/manage`)
  const t = await getTranslations()
  const access = await getClubAccess(db, id, userId)
  if (!access) notFound()
  if (access.membership !== 'host' || access.club.archived_at) {
    return (
      <div className="wrap page">
        <Empty as="h1" art="door" title={t('host.deniedTitle')} body={t('host.deniedBody')}><Link className="btn" href={`/clubs/${id}`}>{t('thread.seeClub')}</Link></Empty>
      </div>
    )
  }
  const page = await getHostPage(db, id, reader)
  if (!page) notFound()
  const { club, requests, reports, members, sections } = page
  const counts: Record<Tab, number> = { requests: requests.length, reports: reports.length, members: 0, settings: 0 }
  return (
    <div className="wrap page stack g2">
      <div className="stack g05"><BackLink href={`/clubs/${id}`}>{club.name}</BackLink><h1>{t('host.title')}</h1></div>
      <div className="cols c">
        <nav className="subnav side" aria-label={t('host.title')}>
          {(Object.keys(tabs) as Tab[]).map((key) => (
            <Link key={key} href={{ pathname: `/clubs/${id}/manage`, query: { tab: key } }} aria-current={key === tab ? 'page' : undefined}>
              {t(`host.${tabs[key]}`)}{counts[key] > 0 && <span className="note"> ({counts[key]})</span>}
            </Link>
          ))}
        </nav>
        <div className="stack g2 min0" style={{ maxInlineSize: '44rem' }}>
          <Notices key={tab}>
          {tab === 'requests' && (requests.length
            ? <ul className="rows">{requests.map((p) => <RequestRow key={p.id} clubId={id} person={p} />)}</ul>
            : <Nothing title={t('host.noRequests')} body={t('host.noRequestsBody')} />)}
          {tab === 'reports' && (reports.length
            ? await Promise.all(reports.map(async (r) => (
                // Null when the post is past the host's own place: they are asked before it is sent.
                <ReportCard key={r.id} report={r} sections={sections} post={await getReportedPost(db, reader, r.id, false)} />
              )))
            : <Nothing title={t('host.noReports')} body={t('host.noReportsBody')} />)}
          {tab === 'members' && (
            <div className="stack">
              <h2>{t('host.memberCount', { count: members.length })}</h2>
              {members.length ? <ul className="rows">{members.map((p) => <MemberRow key={p.id} clubId={id} person={p} selects={club.start_policy === 'selected' || club.reply_policy === 'selected'} />)}</ul> : <p>{t('host.noMembersBody')}</p>}
              <CopyClubLink clubId={id} />
              <p className="note soft">{t('host.privacyNote')}</p>
            </div>
          )}
          {tab === 'settings' && <ClubRules club={club} />}
          </Notices>
        </div>
      </div>
    </div>
  )
}

function Nothing({ title, body }: { title: string; body: string }) {
  return <div className="stack"><h2>{title}</h2><p>{body}</p></div>
}
