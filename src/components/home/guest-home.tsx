import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import type { searchBooks } from '@/server/books'
import type { searchClubs } from '@/server/clubs'
import { CutOut, Scrap, Sparks } from '../art'
import { Finder } from '../finder'
import { Icon } from '../icon'
import { marked } from '../marker'
import { BookCard, ClubCard, Hand } from '../ui'
import { WhatNadiDoes } from './what-nadi-does'

type Props = { books: Awaited<ReturnType<typeof searchBooks>>; clubs: Awaited<ReturnType<typeof searchClubs>> }

export function GuestHome({ books, clubs }: Props) {
  const t = useTranslations('home')
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="say">
            <h1 className="giant">{t.rich('title', marked)}</h1>
            <p className="lead">{t('intro')}</p>
            <Link className="btn large" href="/discover?tab=clubs">{t('explore')}</Link>
            <Finder quiet />
          </div>
          <Collage />
        </div>
      </section>
      {clubs.length > 0 && (
        <Shelf title={t('clubsTitle')} more={t('allClubs')} href="/discover?tab=clubs">
          <ul className="clubs">{clubs.map((club) => <ClubCard key={club.id} club={club} />)}</ul>
        </Shelf>
      )}
      {books.length > 0 && (
        <Shelf title={t('booksTitle')} more={t('allBooks')} href="/discover">
          <ul className="books">{books.map((book) => <BookCard key={book.id} book={book} />)}</ul>
        </Shelf>
      )}
      <WhatNadiDoes />
      {!clubs.length && <NoClubs />}
    </>
  )
}

function Shelf({ title, more, href, children }: { title: string; more: string; href: string; children: ReactNode }) {
  return (
    <section className="wrap pad">
      <div className="split"><h2>{title}</h2><Link className="link" href={href}><span>{more}</span><Icon name="forward" flip /></Link></div>
      {children}
    </section>
  )
}

/** The main picture: a book that is a table, with empty seats around it. True on a day with no members. */
function Collage() {
  const t = useTranslations('home')
  return (
    <div className="collage" aria-hidden="true">
      <span className="lime"><Scrap seed={12} w={300} h={340} color="lime" /></span>
      <span className="blue"><Scrap seed={31} w={420} h={400} color="blue" /></span>
      <span className="squares"><Scrap seed={58} w={240} h={200} color="squares" /><Hand>{t('note')}</Hand></span>
      <span className="art"><CutOut name="many" /></span>
      <Sparks lime />
    </div>
  )
}

function NoClubs() {
  const t = useTranslations()
  return (
    <section className="band blue">
      <div className="wrap">
        <div>
          <h2 className="big">{t('home.noClubsTitle')}</h2>
          <p className="lead">{t('home.noClubsBody')}</p>
          <Link className="btn paper" href="/clubs/new">{t('nav.createClub')}</Link>
        </div>
        <span className="seat" aria-hidden="true"><Scrap seed={77} w={340} h={300} color="lime" /><CutOut name="one" /></span>
      </div>
    </section>
  )
}
