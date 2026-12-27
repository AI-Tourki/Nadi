import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { firstWords } from '@/lib/text'
import type { ThreadSummary } from '@/server/clubs'
import { Icon } from '../icon'
import { Avatar, Here, Name, useSectionName, Who } from '../ui'

/** One discussion as a speech bubble, with its author under the tail. The whole bubble is the link. A pinned one is filled and larger. */
export function ThreadRow({ clubId, thread, section, revealed = false }: { clubId: string; thread: ThreadSummary; section: SectionView; revealed?: boolean }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const title = thread.title ?? (thread.excerpt && firstWords(thread.excerpt))
  return (
    <li className={thread.pinned ? 'lead-post' : undefined}>
      <article className={thread.pinned ? 'bubble' : 'bubble plain'}>
        <p className="facts">
          <Here>{nameOf(section)}</Here>
          {thread.pinned && <span><Icon name="pin" />{t('club.pinned')}</span>}
          {thread.visibility === 'public' && !thread.removedBy && <Who audience="public" />}
        </p>
        <h3>
          <Link href={`/clubs/${clubId}/threads/${thread.id}${revealed ? '?reveal=1' : ''}`}>
            {title ? <Name>{title}</Name> : t(thread.removedBy === 'host' ? 'thread.removedByHost' : 'thread.removedByAuthor')}
          </Link>
        </h3>
      </article>
      <p className="by">
        {thread.author && <><Avatar name={thread.author.name} url={thread.author.avatarUrl} /><Name>{thread.author.name}</Name></>}
        <span className="note">{thread.replyCount === null ? t('thread.visitorTitle') : t('club.replyCount', { count: thread.replyCount })}</span>
      </p>
    </li>
  )
}
