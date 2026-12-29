import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AuthorIntro } from '@/components/books/author-intro'
import { CoverFinder, FindCover, RestoreCover, UploadCover } from '@/components/books/cover-finder'
import { CoverRemoval } from '@/components/books/cover-removal'
import { SectionsEditor } from '@/components/books/sections-editor'
import { AddToShelf, ReadingPlace, ShelfStatusControl } from '@/components/books/shelf-controls'
import { Composer } from '@/components/journal/composer'
import { JournalEntries } from '@/components/journal/entries'
import { LoadError } from '@/components/load-error'
import { SignInLink } from '@/components/nav'
import { ClubCard, Cover, Empty, Name, Who } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { attempt } from '@/lib/attempt'
import { hasKeptCover, realCover } from '@/lib/covers'
import { env } from '@/lib/env'
import { idParam } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { bookText, langOf } from '@/lib/text'
import { getBook, getBookFacts, sectionsOpen } from '@/server/books'
import { searchClubs } from '@/server/clubs'
import type { ShelfStatus } from '@/server/shelf'

export async function generateMetadata({ params }: PageProps<'/[locale]/books/[id]'>): Promise<Metadata> {
  const book = await getBookFacts(await createClient(), idParam((await params).id))
  if (!book) return {}
  const { title, author } = bookText(book, await getLocale())
  const t = await getTranslations('meta')
  return { title, description: author ? t('bookDescription', { title, author }) : t('siteDescription') }
}

type Loaded = NonNullable<Awaited<ReturnType<typeof getBook>>>

export default async function BookPage({ params }: PageProps<'/[locale]/books/[id]'>) {
  const id = idParam((await params).id)
  const [t, locale, db, userId] = await Promise.all([getTranslations(), getLocale(), createClient(), currentUserId()])
  const loaded = await getBook(db, id, userId)
  if (!loaded) notFound()
  const { book, sections, shelf, journal } = loaded
  const { title, otherTitle, author } = bookText(book, locale)
  const cover = realCover(book, locale)
  // Null for everyone but the reader who added the book.
  const open = userId ? await sectionsOpen(db, id) : null
  const chosen = { here: book.covers.some((c) => c.language === locale), other: book.covers.some((c) => c.language !== locale) }
  const total = sections.filter((s) => s.position > 0).length
  const removal = cover && env.rightsContact && <CoverRemoval contact={env.rightsContact} />

  return (
    <div className="wrap pad">
      <CoverFinder bookId={id} title={title} chosen={chosen}>
        <header className="book-head">
          <span className="w"><Cover book={book} described /></span>
          <div className="stack">
            <h1><bdi lang={langOf(title)}>{title}</bdi></h1>
            {otherTitle && <p className="lead"><Name>{otherTitle}</Name></p>}
            {author && <p>{t('common.by', { author })}</p>}
            <p className="facts">
              <span>{total ? t('book.sectionCount', { count: total }) : t('book.sectionsUnset')}</span>
              {cover?.credit && <span>{t('common.coverCredit', { credit: cover.credit })}</span>}
              {cover && !cover.credit && !cover.openLibrary && <span>{t('cover.uploadedSource')}</span>}
              {cover?.openLibrary && <span><a href={cover.openLibrary}>{t('cover.source')}</a></span>}
            </p>
            {userId && (shelf
              ? <ShelfStatusControl key={shelf.status} shelfEntryId={shelf.id} bookId={id} title={title} status={shelf.status as ShelfStatus} thoughtCount={journal.length} />
              : <AddToShelf bookId={id} />)}
          </div>
          {(open !== null || removal) && (
            <div className="keeper">
              {open !== null && <SectionsEditor bookId={id} any={total > 0} open={open} />}
              {open !== null && !hasKeptCover(book) && <><FindCover change={chosen.here} /><UploadCover />{chosen.here && <RestoreCover other={chosen.other} />}</>}
              {removal}
            </div>
          )}
        </header>
        <div className="cols even">
          {shelf ? <Journal bookId={id} sections={sections} shelf={shelf} journal={journal} /> : (
            <section>
              <Empty art="pencil" title={t('book.guestTitle')} body={t('book.guestBody')}>
                {!userId && <SignInLink className="btn">{t('book.guestAction')}</SignInLink>}
              </Empty>
            </section>
          )}
          <BookClubs bookId={id} />
        </div>
        {author && <Suspense><AuthorIntro book={book} /></Suspense>}
      </CoverFinder>
    </div>
  )
}

async function Journal({ bookId, sections, shelf, journal }: { bookId: string; sections: Loaded['sections']; shelf: NonNullable<Loaded['shelf']>; journal: Loaded['journal'] }) {
  const t = await getTranslations()
  const finished = shelf.status === 'finished'
  const reflected = journal.some((e) => e.kind === 'reflection')
  return (
    <section className="mine journal">
      <div className="tag-row"><h2>{t('journal.title')}</h2><Who audience="you" /></div>
      {finished ? (
        <div className="blank">
          {!reflected && journal.length > 0 && <p>{t('book.reflectionReady')}</p>}
          <Link className="btn" href={`/books/${bookId}/reflection`}>
            {t(reflected ? 'book.openReflection' : journal.length ? 'reader.finishedAction' : 'reflection.firstLabel')}
          </Link>
        </div>
      ) : (
        <>
          <ReadingPlace shelfEntryId={shelf.id} bookId={bookId} sections={sections} sectionId={shelf.current_section_id} label={shelf.current_label} />
          {!sections.some((s) => s.position > 0) && <p>{t('book.noSections')}</p>}
          <Composer shelfEntryId={shelf.id} sections={sections} sectionId={shelf.current_section_id} label={shelf.current_label} />
          {!journal.length && <div className="blank"><h3>{t('journal.emptyTitle')}</h3><p>{t('journal.emptyBody')}</p></div>}
        </>
      )}
      <JournalEntries entries={journal} bookId={bookId} />
      <p className="note">{t('journal.privateNote')}</p>
    </section>
  )
}

async function BookClubs({ bookId }: { bookId: string }) {
  const [t, db] = await Promise.all([getTranslations(), createClient()])
  const clubs = await attempt(searchClubs(db, { bookId }))
  const create = { pathname: '/clubs/new', query: { book: bookId } }
  return (
    <section className="ours">
      <div className="tag-row"><h2>{t('book.clubsTitle')}</h2><Who audience="public" /></div>
      {!clubs ? <LoadError title={t('discover.errorTitle')} /> : clubs.data.length ? (
        <>
          <p>{t('book.clubsNote')}</p>
          <ul className="clubs">{clubs.data.map((club) => <ClubCard key={club.id} club={club} withBook={false} />)}</ul>
          <Link className="link" href={create}>{t('nav.createClub')}</Link>
        </>
      ) : (
        <>
          <h3>{t('book.clubsEmptyTitle')}</h3>
          <p>{t('book.clubsEmptyBody')}</p>
          <Link className="btn sec" href={create}>{t('nav.createClub')}</Link>
        </>
      )}
    </section>
  )
}
