import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { bookText } from '@/lib/text'
import type { searchBooks } from '@/server/books'
import type { searchClubs } from '@/server/clubs'
import { Finder } from '../finder'
import { BookCard, ClubRow, Empty, Name, ReadingLine } from '../ui'

type Props = { books: Awaited<ReturnType<typeof searchBooks>>; clubs: Awaited<ReturnType<typeof searchClubs>> }

export function GuestHome({ books, clubs }: Props) {
  const t = useTranslations()
  const locale = useLocale()
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <div className="hero-text stack g2">
            <div className="stack">
              <h1 className="display">{t('home.title')}</h1>
              <p className="read measure">{t('home.intro')}</p>
            </div>
            <Finder>
              {books.length > 0 && (
                <p className="note">
                  {t('home.searchExamples')}{' '}
                  {books.slice(0, 3).map((book) => {
                    const { title } = bookText(book, locale)
                    return (
                      <Link key={book.id} href={{ pathname: '/discover', query: { q: title } }} style={{ display: 'inline-block', paddingBlock: '.6rem', marginInlineEnd: '.6rem' }}>
                        <Name>{title}</Name>
                      </Link>
                    )
                  })}
                </p>
              )}
            </Finder>
          </div>
          <img className="hero-shelf" src="/art/shelf.svg" alt="" />
        </div>
      </div>
      <div className="wrap stack" style={{ '--gap': '4rem', paddingBlock: '3rem 5rem' } as React.CSSProperties}>
        {books.length > 0 && (
          <section className="stack g2">
            <div className="row between"><h2>{t('home.booksTitle')}</h2><Link className="link" href="/discover">{t('home.allBooks')}</Link></div>
            <ul className="books">{books.map((book) => <BookCard key={book.id} book={book} />)}</ul>
          </section>
        )}
        {clubs.length > 0 ? (
          <section className="stack g2">
            <div className="row between"><h2>{t('home.clubsTitle')}</h2><Link className="link" href="/discover?tab=clubs">{t('home.allClubs')}</Link></div>
            <ul className="rows">{clubs.map((club) => <ClubRow key={club.id} club={club} />)}</ul>
          </section>
        ) : (
          <section>
            <Empty art="club-empty" title={t('home.noClubsTitle')} body={t('home.noClubsBody')}>
              <Link className="btn sec" href="/clubs/new">{t('nav.createClub')}</Link>
            </Empty>
          </section>
        )}
        <section className="stack g2">
          <h2>{t('home.howTitle')}</h2>
          <div>
            <ReadingLine total={10} at={[2, 10]} />
            <div className="twice">
              <div className="panel private stack">
                <p>{t('home.howStart')}</p>
                <p className="read" style={{ fontSize: '1.625rem' }}>{t('home.howExample')}</p>
                <p className="note">{t('home.howExampleNote')}</p>
              </div>
              <div className="panel sheet stack"><p>{t('home.howEnd')}</p></div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
