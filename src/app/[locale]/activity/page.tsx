import type { Metadata } from 'next'
import { getFormatter, getTranslations } from 'next-intl/server'
import { ActivityLink, MarkAllRead } from '@/components/activity'
import { LoadError } from '@/components/load-error'
import { useSectionName } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { getActivity } from '@/server/activity'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('activity'))('title') }
}

type Item = Awaited<ReturnType<typeof getActivity>>[number]

const words = {
  reply: 'reply', thread_reply: 'threadReply', join_request: 'requestReceived', join_approved: 'requestApproved', join_declined: 'requestDeclined',
  posting_granted: 'postingGranted', posting_revoked: 'postingRevoked', member_removed: 'memberRemoved', report: 'reportReceived',
  report_resolved: 'reportResolved', post_removed: 'postRemoved', post_moved: 'postMoved', club_archived: 'clubArchived',
} as const

function hrefFor({ kind, club, threadId }: Item) {
  if (kind === 'join_request') return `/clubs/${club.id}/manage?tab=requests`
  if (kind === 'report') return `/clubs/${club.id}/manage?tab=reports`
  return threadId && kind !== 'post_removed' ? `/clubs/${club.id}/threads/${threadId}` : `/clubs/${club.id}`
}

export default async function ActivityPage() {
  const { db, reader } = await requireUser('/activity')
  const t = await getTranslations('activity')
  const loaded = await attempt(getActivity(db, reader))
  const fresh = loaded?.data.filter((i) => !i.read) ?? []
  const earlier = loaded?.data.filter((i) => i.read) ?? []
  return (
    <div className="wrap page">
      <div className="measure stack g2">
        <h1>{t('title')}</h1>
        {!loaded && <LoadError title={t('errorTitle')} />}
        {loaded && !loaded.data.length && <div className="stack"><h2>{t('emptyTitle')}</h2><p>{t('emptyBody')}</p></div>}
        {fresh.length > 0 && (
          <section className="stack">
            <div className="row between"><h2>{t('new')}</h2><MarkAllRead /></div>
            <ul className="rows">{fresh.map((item) => <Row key={item.id} item={item} />)}</ul>
          </section>
        )}
        {earlier.length > 0 && (
          <section className="stack"><h2>{t('earlier')}</h2><ul className="rows">{earlier.map((item) => <Row key={item.id} item={item} />)}</ul></section>
        )}
      </div>
    </div>
  )
}

async function Row({ item }: { item: Item }) {
  const [t, format] = await Promise.all([getTranslations('activity'), getFormatter()])
  return (
    <li>
      <ActivityLink id={item.id} unread={!item.read} href={hrefFor(item)}>
        <span style={item.read ? undefined : { fontWeight: 600 }}>{t(words[item.kind as keyof typeof words], { club: item.club.name, name: item.person?.name ?? '' })}</span>
        <br />
        <span className="note soft">
          {item.section && <><Where item={item} /> · </>}{format.dateTime(new Date(item.createdAt), { dateStyle: 'long' })}
        </span>
      </ActivityLink>
    </li>
  )
}

async function Where({ item }: { item: Item }) {
  const t = await getTranslations('activity')
  return item.beyondPlace || !item.section ? t('beyond') : <About section={item.section} />
}

function About({ section }: { section: NonNullable<Item['section']> }) {
  return <SectionNote name={useSectionName()(section)} />
}

async function SectionNote({ name }: { name: string }) {
  return (await getTranslations('activity'))('aboutSection', { section: name })
}
