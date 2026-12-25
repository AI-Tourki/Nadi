import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { firstWords } from '@/lib/text'
import type { ThreadSummary } from '@/server/clubs'
import { Icon } from '../icon'
import { Name, useSectionName, Who } from '../ui'

export function ThreadRow({ clubId, thread, section, revealed = false }: { clubId: string; thread: ThreadSummary; section: SectionView; revealed?: boolean }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const title = thread.title ?? (thread.excerpt && firstWords(thread.excerpt))
  return (
    <li className="stack g05">
      <div className="row note">
        <b style={{ color: 'var(--color-fig)', fontWeight: 600 }}><bdi>{nameOf(section)}</bdi></b>
        {thread.pinned && <span className="who"><Icon name="pin" />{t('club.pinned')}</span>}
        {thread.visibility === 'public' && !thread.removedBy && <Who audience="public" />}
      </div>
      <h3>
        <Link className="t-link" href={`/clubs/${clubId}/threads/${thread.id}${revealed ? '?reveal=1' : ''}`}>
          {title ? <Name>{title}</Name> : <span className="soft">{t(thread.removedBy === 'host' ? 'thread.removedByHost' : 'thread.removedByAuthor')}</span>}
        </Link>
      </h3>
      <p className="note soft">
        {thread.author && <><Name>{thread.author.name}</Name> <span aria-hidden="true">·</span> </>}
        {thread.replyCount === null ? t('thread.visitorTitle') : t('club.replyCount', { count: thread.replyCount })}
      </p>
    </li>
  )
}
