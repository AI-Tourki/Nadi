import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { PostBody, ReachedButton, ReplyForm } from '@/components/clubs/post'
import { Icon } from '@/components/icon'
import { BackLink, Empty, Who } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam, one } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { pick } from '@/lib/text'
import { getClubAccess } from '@/server/clubs'
import { getReader } from '@/server/reader'
import { getThread } from '@/server/threads'

type Props = PageProps<'/[locale]/clubs/[id]/threads/[threadId]'>

/** The club's name only. A title here would reach link previews and browser history before any choice. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [db, userId, t] = await Promise.all([createClient(), currentUserId(), getTranslations('meta')])
  const access = await getClubAccess(db, idParam((await params).id), userId)
  return access ? { title: t('threadTitle', { club: access.club.name }), robots: { index: false } } : {}
}

export default async function ThreadPage({ params, searchParams }: Props) {
  const raw = await params
  const [id, threadId] = [idParam(raw.id), idParam(raw.threadId)]
  const revealing = one((await searchParams).reveal) !== undefined
  const [t, locale, db, reader] = await Promise.all([getTranslations(), getLocale(), createClient(), getReader()])
  const page = await getThread(db, id, threadId, reader, revealing)
  if (!page) notFound()
  const { club, membership } = page

  if (page.state === 'unavailable') {
    return (
      <div className="wrap page">
        <Empty as="h1" art="door" title={t('thread.membersOnlyTitle')} body={t('thread.membersOnlyBody')}>
          <Link className="btn" href={`/clubs/${id}`}>{t('thread.seeClub')}</Link>
        </Empty>
      </div>
    )
  }

  const nameOf = (s: (typeof page.sections)[number]) => (s.nameHidden ? t('section.hiddenName', { number: s.position }) : pick(locale, s.labelAr, s.labelEn))
  const here = `/clubs/${id}/threads/${threadId}`
  const section = page.section ? nameOf(page.section) : ''
  if (page.state === 'gated') {
    const current = page.sections.find((s) => s.position === page.place)
    return (
      <Column club={club}>
        <section className="panel shared stack">
          <h1 style={{ fontSize: 'var(--text-title)' }}>{current ? t('spoiler.revealTitle', { section }) : t('spoiler.revealTitleUnknown')}</h1>
          <p>{current ? t('spoiler.revealBody', { current: nameOf(current) }) : t('spoiler.revealBodyUnknown')}</p>
          <div className="stack g05" style={{ justifyItems: 'start' }}>
            {current && page.section && <ReachedButton clubId={id} sectionId={page.section.id} label={t('spoiler.reached', { section })} />}
            <Link className="btn sec" href={`${here}?reveal=1`} prefetch={false}>{t('spoiler.revealOnce')}</Link>
            <Link className="link" href={`/clubs/${id}`}>{t('spoiler.goBack')}</Link>
          </div>
        </section>
      </Column>
    )
  }

  const { thread, replies } = page
  const own = (authorId?: string) => reader.userId !== null && authorId === reader.userId
  const open = !club.archived_at
  const shared = { threadId, clubId: id, clubName: club.name }
  return (
    <Column club={club}>
      {page.revealed && (
        <div className="msg wait" role="status">
          <Icon name="eye" />
          <div className="grow row between"><p>{t('spoiler.revealed', { section })}</p><Link className="link" href={here}>{t('spoiler.hideAgain')}</Link></div>
        </div>
      )}
      <article className="stack">
        {thread.body === null ? (
          <>
            <b className="note" style={{ color: 'var(--color-fig)' }}><bdi>{section}</bdi></b>
            <h1 className="soft" style={{ fontSize: 'var(--text-title)' }}>{t(thread.removed_by === 'host' ? 'thread.removedByHost' : 'thread.removedByAuthor')}</h1>
          </>
        ) : (
          <PostBody key={thread.edited_at} post={{
            ...shared, replyId: null, title: thread.title, body: thread.body, author: thread.author,
            createdAt: thread.created_at, edited: thread.edited_at !== null, visibility: thread.visibility,
          }} rights={{
            own: own(thread.author?.id), mayEdit: own(thread.author?.id) && page.canStart, isCopy: page.fromJournalEntryId !== null,
            mayReport: open && reader.userId !== null && !own(thread.author?.id), mayPin: open && membership === 'host', pinned: thread.pinned_at !== null,
          }} heading={
            <div className="row note"><b style={{ color: 'var(--color-fig)' }}><bdi>{section}</bdi></b><Who audience={thread.visibility === 'public' ? 'public' : 'members'} /></div>
          }>
            {page.fromJournalEntryId && <p className="note who"><Icon name="lock" />{t('thread.fromJournal')}</p>}
          </PostBody>
        )}
      </article>
      {!replies ? (
        <section className="panel shared stack">
          <h2>{t('thread.visitorTitle')}</h2>
          <p>{t('thread.visitorBody')}</p>
          <Link className="btn" href={`/clubs/${id}`}>{t('thread.seeClub')}</Link>
        </section>
      ) : (
        <section className="stack">
          <h2>{replies.length ? t('club.replyCount', { count: replies.filter((r) => r.body !== null).length }) : t('thread.noReplies')}</h2>
          {replies.length > 0 ? (
            <ul className="rows">
              {replies.map((reply) => (
                <li key={`${reply.id}${reply.edited_at}`} className="stack">
                  {reply.body === null ? <p className="soft">{t(reply.removed_by === 'host' ? 'thread.removedByHost' : 'thread.removedByAuthor')}</p> : (
                    <PostBody post={{
                      ...shared, replyId: reply.id, title: null, body: reply.body, author: reply.author,
                      createdAt: reply.created_at, edited: reply.edited_at !== null, visibility: 'members',
                    }} rights={{
                      own: own(reply.author?.id), mayEdit: own(reply.author?.id) && page.canReply, isCopy: false,
                      mayReport: open && !own(reply.author?.id), mayPin: false, pinned: false,
                    }} />
                  )}
                </li>
              ))}
            </ul>
          ) : page.canReply && <p>{t('thread.noRepliesBody')}</p>}
          {page.canReply && thread.body !== null ? <ReplyForm threadId={threadId} sectionName={section} />
            : !open ? <p>{t('club.archivedBody')}</p> : !page.canReply && <p>{t('club.readOnly')}</p>}
        </section>
      )}
    </Column>
  )
}

function Column({ club, children }: { club: { id: string; name: string }; children: React.ReactNode }) {
  return (
    <div className="wrap page">
      <div className="measure stack g2" style={{ marginInline: 'auto' }}><BackLink href={`/clubs/${club.id}`}>{club.name}</BackLink>{children}</div>
    </div>
  )
}
