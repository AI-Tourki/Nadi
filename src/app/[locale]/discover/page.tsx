import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { LanguageFilter } from '@/components/books/language-filter'
import { Finder } from '@/components/finder'
import { LoadError } from '@/components/load-error'
import { BookCard, ClubRow, Empty, Skeleton } from '@/components/ui'
import { Waiting } from '@/components/cover-image'
import { SignInLink } from '@/components/nav'
import { Link } from '@/i18n/navigation'
import { attempt } from '@/lib/attempt'
import { one } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { searchBooks } from '@/server/books'
import { searchClubs } from '@/server/clubs'

const PAGE = 20
type Search = { q: string; pages: number; language?: 'ar' | 'en' }

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('discover'))('title') }
}

export default async function DiscoverPage({ searchParams }: PageProps<'/[locale]/discover'>) {
  const t = await getTranslations('discover')
  const params = await searchParams
  const q = (one(params.q) ?? '').trim().slice(0, 200)
  const clubs = one(params.tab) === 'clubs'
  const lang = one(params.language)
  const search: Search = {
    q, language: lang === 'ar' || lang === 'en' ? lang : undefined,
    pages: Math.min(Math.max(Number.parseInt(one(params.pages) ?? '1', 10) || 1, 1), 10),
  }
  return (
    <div className="wrap page stack g2">
      <h1>{t('title')}</h1>
      <Finder query={q} tab={clubs ? 'clubs' : undefined} />
      <nav className="subnav" aria-label={t('title')}>
        {(['books', 'clubs'] as const).map((tab) => (
          <Link key={tab} href={{ pathname: '/discover', query: { ...(q && { q }), ...(tab === 'clubs' && { tab }) } }}
            aria-current={(tab === 'clubs') === clubs ? 'page' : undefined}>{t(tab === 'clubs' ? 'tabClubs' : 'tabBooks')}</Link>
        ))}
      </nav>
      {clubs && <LanguageFilter q={q} value={search.language ?? ''} />}
      <Suspense key={JSON.stringify([clubs, search])} fallback={<Loading />}>
        {clubs ? <ClubResults {...search} /> : <BookResults {...search} />}
      </Suspense>
    </div>
  )
}

async function Loading() {
  const t = await getTranslations('discover')
  return (
    <>
      <p role="status">{t('loading')}</p>
      <ul className="books" aria-hidden="true">
        {[0, 1, 2].map((i) => <li key={i}><span className="cover"><Waiting /></span><Skeleton widths={[70]} /></li>)}
      </ul>
    </>
  )
}

async function loadPages<T>(pages: number, load: (offset: number) => Promise<T[]>) {
  return (await Promise.all(Array.from({ length: pages }, (_, i) => load(i * PAGE)))).flat()
}

async function BookResults({ q, pages }: Search) {
  const [t, locale, db, userId] = await Promise.all([getTranslations(), getLocale(), createClient(), currentUserId()])
  const found = await attempt(loadPages(pages, (offset) => searchBooks(db, q, offset)))
  if (!found) return <LoadError title={t('discover.errorTitle')} body={t('discover.errorBody')} />
  const books = found.data
  // The book form comes back here with what was searched, in the field for its own script.
  const add = { pathname: '/books/new', query: q ? { title: q } : {} }
  if (!books.length) {
    return (
      <Empty art="shelf-gap" title={t('discover.emptyTitle')} body={t(userId ? 'discover.emptyBody' : 'discover.emptyGuestBody')}>
        {userId ? <Link className="btn" href={add}>{t('discover.addMissing')}</Link>
          : <Link className="btn" href={{ pathname: '/sign-in', query: { next: `/${locale}/books/new${q ? `?title=${encodeURIComponent(q)}` : ''}` } }}>{t('discover.signInToAdd')}</Link>}
      </Empty>
    )
  }
  return (
    <>
      {q && <p role="status">{t('discover.resultsFor', { query: q })}: {t('discover.bookCount', { count: books.length })}</p>}
      <ul className="books">{books.map((book) => <BookCard key={book.id} book={book} as="h2" />)}</ul>
      <More shown={books.length} pages={pages} query={{ q }} />
      {userId && <p>{t('discover.missingPrompt')} <Link className="link" href={add}>{t('addBook.title')}</Link></p>}
    </>
  )
}

async function ClubResults({ q, language, pages }: Search) {
  const [t, db, userId] = await Promise.all([getTranslations(), createClient(), currentUserId()])
  const found = await attempt(loadPages(pages, (offset) => searchClubs(db, { query: q, language, offset })))
  if (!found) return <LoadError title={t('discover.errorTitle')} body={t('discover.errorBody')} />
  const clubs = found.data
  if (!clubs.length) {
    return (
      <Empty art="club-empty" title={t('discover.clubsEmptyTitle')} body={t('discover.clubsEmptyBody')}>
        {userId ? <Link className="btn" href="/clubs/new">{t('nav.createClub')}</Link> : <SignInLink className="btn">{t('nav.signIn')}</SignInLink>}
      </Empty>
    )
  }
  return (
    <>
      {q && <p role="status">{t('discover.resultsFor', { query: q })}: {t('discover.clubCount', { count: clubs.length })}</p>}
      <ul className="rows">{clubs.map((club) => <ClubRow key={club.id} club={club} as="h2" />)}</ul>
      <More shown={clubs.length} pages={pages} query={{ q, tab: 'clubs', language }} />
      <p><Link className="link" href="/clubs/new">{t('nav.createClub')}</Link></p>
    </>
  )
}

async function More({ shown, pages, query }: { shown: number; pages: number; query: Record<string, string | undefined> }) {
  const t = await getTranslations('common')
  if (shown < pages * PAGE || pages >= 10) return null
  const kept = Object.fromEntries(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])))
  return <p><Link className="btn sec" scroll={false} href={{ pathname: '/discover', query: { ...kept, pages: pages + 1 } }}>{t('loadMore')}</Link></p>
}
