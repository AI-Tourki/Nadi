import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { PostBody, ReachedButton, ReplyForm } from '@/components/clubs/post'
import { Icon } from '@/components/icon'
import { BackLink, Empty, Here, Msg, Who } from '@/components/ui'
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
      <div className="wrap pad">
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
        <section className="closed gate">
          <span className="shut" aria-hidden="true"><Icon name="shut" /></span>
          <h1>{current ? t('spoiler.revealTitle', { section }) : t('spoiler.revealTitleUnknown')}</h1>
          <p className="lead">{current ? t('spoiler.revealBody', { current: nameOf(current) }) : t('spoiler.revealBodyUnknown')}</p>
          <div className="row">
            {current && page.section && <ReachedButton clubId={id} sectionId={page.section.id} label={t('spoiler.reached', { section })} />}
            <Link className="btn line" href={`${here}?reveal=1`} prefetch={false}>{t('spoiler.revealOnce')}</Link>
            <Link className="link light" href={`/clubs/${id}`}>{t('spoiler.goBack')}</Link>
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
        <Msg kind="eye" title={t('spoiler.revealed', { section })}><Link className="link" href={here}>{t('spoiler.hideAgain')}</Link></Msg>
      )}
      {thread.body === null ? (
          <article className="post stack">
            <p><Here>{section}</Here></p>
            <h1 className="quiet">{t(thread.removed_by === 'host' ? 'thread.removedByHost' : 'thread.removedByAuthor')}</h1>
          </article>
        ) : (
          <PostBody key={thread.edited_at} post={{
            ...shared, replyId: null, title: thread.title, body: thread.body, author: thread.author,
            createdAt: thread.created_at, edited: thread.edited_at !== null, visibility: thread.visibility,
          }} rights={{
            own: own(thread.author?.id), mayEdit: own(thread.author?.id) && page.canStart, isCopy: page.fromJournalEntryId !== null,
            mayReport: open && reader.userId !== null && !own(thread.author?.id), mayPin: open && membership === 'host', pinned: thread.pinned_at !== null,
          }} heading={
            <p className="facts"><Here>{section}</Here><Who audience={thread.visibility === 'public' ? 'public' : 'members'} /></p>
          }>
            {page.fromJournalEntryId && <p className="who wide"><Icon name="lock" />{t('thread.fromJournal')}</p>}
          </PostBody>
        )}
      {!replies ? (
        <section className="ours">
          <h2>{t('thread.visitorTitle')}</h2>
          <p>{t('thread.visitorBody')}</p>
          <Link className="btn" href={`/clubs/${id}`}>{t('thread.seeClub')}</Link>
        </section>
      ) : (
        <section>
          <h2>{replies.length ? t('club.replyCount', { count: replies.filter((r) => r.body !== null).length }) : t('thread.noReplies')}</h2>
          {replies.length > 0 ? (
            <ul className="replies">
              {replies.map((reply) => (
                <li key={`${reply.id}${reply.edited_at}`} className={reply.body === null ? 'gone' : undefined}>
                  {reply.body === null ? <p className="note">{t(reply.removed_by === 'host' ? 'thread.removedByHost' : 'thread.removedByAuthor')}</p> : (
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
          ) : page.canReply && <p className="lead">{t('thread.noRepliesBody')}</p>}
          {page.canReply && thread.body !== null ? <ReplyForm threadId={threadId} sectionName={section} />
            : !open ? <p>{t('club.archivedBody')}</p> : !page.canReply && <p>{t('club.readOnly')}</p>}
        </section>
      )}
    </Column>
  )
}

function Column({ club, children }: { club: { id: string; name: string }; children: React.ReactNode }) {
  return (
    <div className="wrap thread"><BackLink href={`/clubs/${club.id}`}>{club.name}</BackLink>{children}</div>
  )
}
