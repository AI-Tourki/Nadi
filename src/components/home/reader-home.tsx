import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { bookText, pick } from '@/lib/text'
import type { getHome } from '@/server/shelf'
import { Icon } from '../icon'
import { Composer } from '../journal/composer'
import { BookCard, Cover, Empty, Name, Prose, ReadingLine, useSectionName } from '../ui'

type Home = Awaited<ReturnType<typeof getHome>>

export function ReaderHome({ home }: { home: Home }) {
  const t = useTranslations('reader')
  const tHome = useTranslations('home')
  const tStatus = useTranslations('status')
  const [current, ...otherReading] = home.reading
  const nothingYet = !home.reading.length && !home.want.length && !home.finished.length && !home.clubs.length
  if (nothingYet) {
    return (
      <Empty art="shelf-gap" title={t('emptyTitle')} body={t('emptyBody')}>
        <Link className="btn" href="/discover"><Icon name="search" />{tHome('searchLabel')}</Link>
      </Empty>
    )
  }
  return (
    <>
      {home.awaitingReflection.slice(0, 1).map((entry) => <WaitingThought key={entry.id} entry={entry} />)}
      {current
        ? <CurrentBook entry={current} clubs={home.clubs} />
        : <>
            <section className="stack">
              <h2>{t('noneTitle')}</h2>
              {home.want.length > 0 ? <p>{t('noneBody')}</p>
                : <div><Link className="btn" href="/discover"><Icon name="search" />{tHome('searchLabel')}</Link></div>}
            </section>
            <Clubs clubs={home.clubs} heading="h2" />
          </>}
      {otherReading.length > 0 && (
        <section className="stack g2"><h2>{t('otherReading')}</h2><ul className="books">{otherReading.map((e) => <BookCard key={e.id} book={e.book} />)}</ul></section>
      )}
      {home.want.length > 0 && (
        <section className="stack g2"><h2>{t('wantTitle')}</h2><ul className="books">{home.want.map((e) => <BookCard key={e.id} book={e.book} />)}</ul></section>
      )}
      {home.finished.length > 0 && (
        <section className="stack g2"><h2>{tStatus('finished')}</h2><ul className="books">{home.finished.map((e) => <BookCard key={e.id} book={e.book} />)}</ul></section>
      )}
    </>
  )
}

function WaitingThought({ entry }: { entry: Home['finished'][number] }) {
  const t = useTranslations('reader')
  const { title } = bookText(entry.book, useLocale())
  return (
    <section className="panel private stack g2">
      <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'start' }}>
        <span className="w-s"><Cover book={entry.book} /></span>
        <div className="stack grow"><h2>{t('finishedTitle')}</h2><p>{t('finishedBody', { title })}</p></div>
      </div>
      <Link className="btn" href={`/books/${entry.book_id}/reflection`}>{t('finishedAction')}</Link>
    </section>
  )
}

function CurrentBook({ entry, clubs }: { entry: Home['reading'][number]; clubs: Home['clubs'] }) {
  const t = useTranslations()
  const locale = useLocale()
  const nameOf = useSectionName()
  const { title } = bookText(entry.book, locale)
  const section = entry.sections.find((s) => s.id === entry.current_section_id)
  const total = entry.sections.length - 1
  const here = section ? nameOf(section) : entry.current_label
  return (
    <section className="stack">
      <h2>{t('reader.currentBook')}</h2>
      <div className="cols a" style={{ alignItems: 'start' }}>
        <div className="panel private stack" style={{ '--gap': '1.25rem' } as React.CSSProperties}>
          <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'start' }}>
            <span className="w-s"><Cover book={entry.book} /></span>
            <div className="grow stack g05">
              <h3 style={{ fontSize: 'var(--text-title)' }}><Link className="t-link" href={`/books/${entry.book_id}`}><Name>{title}</Name></Link></h3>
              <p>{here ? t('progress.now', { section: here }) : t('progress.unknown')}</p>
              {section && section.position > 0 && <p className="note">{t('progress.order', { current: section.position, total })}</p>}
            </div>
          </div>
          {section && <div><ReadingLine total={total} at={[section.position]} /></div>}
          {/* Remounted when the place changes, so the composer starts from it. */}
          <Composer key={`${entry.current_section_id}${entry.current_label}`} shelfEntryId={entry.id} sections={entry.sections} showAudience
            sectionId={entry.current_section_id} label={entry.current_label} />
        </div>
        <div className="stack g2">
          <section className="stack">
            {entry.lastThought && (
              <>
                <h3>{t('reader.lastThought')}</h3>
                <div className="entry">
                  <span className="at"><bdi>{pick(locale, entry.lastThought.section_label_ar, entry.lastThought.section_label_en)}</bdi></span>
                  <div className="line-clamp-6"><Prose>{entry.lastThought.body}</Prose></div>
                </div>
              </>
            )}
            <Link className="link" href={`/books/${entry.book_id}`}>{t('reader.openBook')}</Link>
          </section>
          <Clubs clubs={clubs} heading="h3" />
        </div>
      </div>
    </section>
  )
}

function Clubs({ clubs, heading: Heading }: { clubs: Home['clubs']; heading: 'h2' | 'h3' }) {
  const t = useTranslations()
  if (!clubs.length) return null
  return (
    <section className="stack">
      <Heading>{t('reader.clubsTitle')}</Heading>
      <ul className="rows">
        {clubs.map((club) => (
          <li key={club.id}>
            <Link className="t-link read" href={`/clubs/${club.id}`}><Name>{club.name}</Name></Link>
            <p className="note soft">{t(club.role === 'pending' ? 'club.pendingTitle' : club.hasNews ? 'reader.clubNew' : 'reader.clubQuiet')}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
