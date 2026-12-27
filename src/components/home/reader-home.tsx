import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { bookText, pick, type BookFacts } from '@/lib/text'
import type { getHome } from '@/server/shelf'
import { Icon } from '../icon'
import { Composer } from '../journal/composer'
import { BookCard, Cover, Empty, Hand, Here, Name, useSectionName, Way, Who } from '../ui'

type Home = Awaited<ReturnType<typeof getHome>>

export function ReaderHome({ home }: { home: Home }) {
  const t = useTranslations('reader')
  const tStatus = useTranslations('status')
  const [current, ...otherReading] = home.reading
  const nothingYet = !home.reading.length && !home.want.length && !home.finished.length && !home.clubs.length
  if (nothingYet) return <div className="wrap pad"><Empty art="gap" title={t('emptyTitle')} body={t('emptyBody')}><FindBook /></Empty></div>
  return (
    <>
      {home.awaitingReflection.slice(0, 1).map((entry) => <WaitingThought key={entry.id} entry={entry} />)}
      {current ? (
        <>
          <CurrentBook entry={current} />
          <div className="wrap pad pair"><LastThought entry={current} /><Clubs clubs={home.clubs} /></div>
        </>
      ) : (
        <>
          <section className="wrap pad">
            <div className="stack">
              <h2 className={home.awaitingReflection.length ? undefined : 'big'}>{t('noneTitle')}</h2>
              {home.want.length > 0 ? <p className="lead">{t('noneBody')}</p> : <FindBook />}
            </div>
          </section>
          {home.clubs.length > 0 && <div className="wrap pad"><Clubs clubs={home.clubs} /></div>}
        </>
      )}
      <Shelf title={t('otherReading')} books={otherReading} />
      <Shelf title={t('wantTitle')} books={home.want} />
      <Shelf title={tStatus('finished')} books={home.finished} />
    </>
  )
}

function FindBook() {
  return <Link className="btn" href="/discover"><Icon name="search" /><span>{useTranslations('home')('searchLabel')}</span></Link>
}

function Shelf({ title, books }: { title: ReactNode; books: { id: string; book: BookFacts }[] }) {
  if (!books.length) return null
  return <section className="wrap pad"><h2>{title}</h2><ul className="books">{books.map((e) => <BookCard key={e.id} book={e.book} />)}</ul></section>
}

function WaitingThought({ entry }: { entry: Home['finished'][number] }) {
  const t = useTranslations('reader')
  const { title } = bookText(entry.book, useLocale())
  return (
    <section className="room waiting">
      <div className="wrap">
        <span className="w"><Cover book={entry.book} /></span>
        <div>
          <h2 className="big">{t('finishedTitle')}</h2>
          <p className="lead">{t('finishedBody', { title })}</p>
          <Link className="btn large" href={`/books/${entry.book_id}/reflection`}>{t('finishedAction')}</Link>
        </div>
      </div>
    </section>
  )
}

function CurrentBook({ entry }: { entry: Home['reading'][number] }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const { title } = bookText(entry.book, useLocale())
  const section = entry.sections.find((s) => s.id === entry.current_section_id)
  const total = entry.sections.length - 1
  const here = section ? nameOf(section) : entry.current_label
  return (
    <section className="room now">
      <div className="wrap">
        <div className="reading">
          <span className="w"><Cover book={entry.book} /></span>
          <div>
            <h2>{t('reader.currentBook')}</h2>
            <h3><Link href={`/books/${entry.book_id}`}><Name>{title}</Name></Link></h3>
            <p>{here ? t('progress.now', { section: here }) : t('progress.unknown')}</p>
            {section && section.position > 0 && <p className="note">{t('progress.order', { current: section.position, total })}</p>}
          </div>
          {section && <Way total={total} to={section.position} />}
        </div>
        <div className="mine">
          <Composer key={entry.id} shelfEntryId={entry.id} sections={entry.sections} showAudience
            sectionId={entry.current_section_id} label={entry.current_label} />
        </div>
      </div>
    </section>
  )
}

function LastThought({ entry }: { entry: Home['reading'][number] }) {
  const t = useTranslations('reader')
  const locale = useLocale()
  const thought = entry.lastThought
  return (
    <section>
      {thought && (
        <>
          <h2>{t('lastThought')}</h2>
          <div className="mine note-paper">
            <div className="tag-row"><Here>{pick(locale, thought.section_label_ar, thought.section_label_en)}</Here><Who audience="you" /></div>
            <Hand className="line-clamp-6">{thought.body}</Hand>
          </div>
        </>
      )}
      <Link className="link" href={`/books/${entry.book_id}`}>{t('openBook')}</Link>
    </section>
  )
}

function Clubs({ clubs }: { clubs: Home['clubs'] }) {
  const t = useTranslations()
  if (!clubs.length) return null
  return (
    <section>
      <h2>{t('reader.clubsTitle')}</h2>
      <ul className="lines">
        {clubs.map((club) => (
          <li key={club.id} className={club.role !== 'pending' && club.hasNews ? 'news fresh' : 'news'}>
            <Link href={`/clubs/${club.id}`}><Name>{club.name}</Name></Link>
            <span className="note">{t(club.role === 'pending' ? 'club.pendingTitle' : club.hasNews ? 'reader.clubNew' : 'reader.clubQuiet')}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
