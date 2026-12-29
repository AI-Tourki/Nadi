import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { LanguageFilter } from '@/components/books/language-filter'
import { Finder } from '@/components/finder'
import { LoadError } from '@/components/load-error'
import { BookCard, ClubCard, Empty, Skeleton } from '@/components/ui'
import { Poster } from '@/components/art'
import { Title } from '@/components/marker'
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
  // One search for both: whether to offer the filter depends on there being any clubs at all.
  const found = clubs ? findClubs(search) : null
  return (
    <div className="wrap pad find-page">
      <div className="find-head"><Title>{t('title')}</Title><Finder query={q} tab={clubs ? 'clubs' : undefined} /></div>
      <nav className="subnav" aria-label={t('title')}>
        {(['books', 'clubs'] as const).map((tab) => (
          <Link key={tab} href={{ pathname: '/discover', query: { ...(q && { q }), ...(tab === 'clubs' && { tab }) } }}
            aria-current={(tab === 'clubs') === clubs ? 'page' : undefined}>{t(tab === 'clubs' ? 'tabClubs' : 'tabBooks')}</Link>
        ))}
      </nav>
      {found && <Suspense><ClubFilter search={search} found={found} /></Suspense>}
      <Suspense key={JSON.stringify([clubs, search])} fallback={<Loading />}>
        {found ? <ClubResults search={search} found={found} /> : <BookResults {...search} />}
      </Suspense>
    </div>
  )
}

async function Loading() {
  const t = await getTranslations('discover')
  return (
    <>
      <p role="status" className="lead">{t('loading')}</p>
      <ul className="books" aria-hidden="true">
        {['a1', 'b7', 'c3'].map((id) => <li key={id}><span className="cover"><Waiting><Poster id={id} /></Waiting></span><Skeleton widths={[75, 45]} /></li>)}
      </ul>
    </>
  )
}

async function loadPages<T>(pages: number, load: (offset: number) => Promise<T[]>) {
  return (await Promise.all(Array.from({ length: pages }, (_, i) => load(i * PAGE)))).flat()
}

async function findClubs({ q, language, pages }: Search) {
  const db = await createClient()
  return attempt(loadPages(pages, (offset) => searchClubs(db, { query: q, language, offset })))
}
type FoundClubs = { search: Search; found: ReturnType<typeof findClubs> }
const isUnfiltered = ({ q, language }: Search) => !q && !language

/** Outside the results, so it keeps the reader's focus while they reload. Not offered when there is nothing to filter. */
async function ClubFilter({ search, found }: FoundClubs) {
  if (isUnfiltered(search) && (await found)?.data.length === 0) return null
  return <LanguageFilter q={search.q} value={search.language ?? ''} />
}

async function BookResults({ q, pages }: Search) {
  const [t, locale, db, userId] = await Promise.all([getTranslations(), getLocale(), createClient(), currentUserId()])
  const found = await attempt(loadPages(pages, (offset) => searchBooks(db, q, offset)))
  if (!found) return <LoadError title={t('discover.errorTitle')} body={t('discover.errorBody')} />
  const books = found.data
  // The book form comes back here with what was searched, in the field for its own script.
  const add = { pathname: '/books/new', query: q ? { title: q } : {} }
  const next = `/${locale}/books/new${q ? `?title=${encodeURIComponent(q)}` : ''}`
  if (!books.length) {
    return (
      <Empty art="gap" title={t('discover.emptyTitle')} body={t(userId ? 'discover.emptyBody' : 'discover.emptyGuestBody')}>
        {userId ? <Link className="btn" href={add}>{t('discover.addMissing')}</Link> : (
          <>
            <Link className="btn" href={{ pathname: '/sign-in', query: { next } }}>{t('discover.signInToAdd')}</Link>
            <Link className="link" href={{ pathname: '/sign-up', query: { next } }}>{t('auth.goSignUp')}</Link>
          </>
        )}
      </Empty>
    )
  }
  return (
    <>
      {q && <p role="status" className="lead">{t('discover.resultsFor', { query: q })}: {t('discover.bookCount', { count: books.length })}</p>}
      <ul className="books">{books.map((book) => <BookCard key={book.id} book={book} as="h2" />)}</ul>
      <More shown={books.length} pages={pages} query={{ q }} />
      {userId && <p>{t('discover.missingPrompt')} <Link className="link" href={add}>{t('addBook.title')}</Link></p>}
    </>
  )
}

async function ClubResults({ search, found }: FoundClubs) {
  const { q, language, pages } = search
  const [t, userId, loaded] = await Promise.all([getTranslations(), currentUserId(), found])
  if (!loaded) return <LoadError title={t('discover.errorTitle')} body={t('discover.errorBody')} />
  const clubs = loaded.data
  if (!clubs.length && isUnfiltered(search)) {
    return (
      <Empty art="one" title={t('home.noClubsTitle')} body={t('discover.clubsEmptyBody')}>
        <Link className="btn" href="/clubs/new">{t('nav.createClub')}</Link><Link className="link" href="/discover">{t('home.allBooks')}</Link>
      </Empty>
    )
  }
  if (!clubs.length) {
    return (
      <Empty art="one" title={t('discover.clubsEmptyTitle')} body={t('discover.clubsEmptyBody')}>
        {userId ? <Link className="btn" href="/clubs/new">{t('nav.createClub')}</Link> : <SignInLink className="btn">{t('nav.signIn')}</SignInLink>}
      </Empty>
    )
  }
  return (
    <>
      {q && <p role="status" className="lead">{t('discover.resultsFor', { query: q })}: {t('discover.clubCount', { count: clubs.length })}</p>}
      <ul className="clubs">{clubs.map((club) => <ClubCard key={club.id} club={club} as="h2" />)}</ul>
      <More shown={clubs.length} pages={pages} query={{ q, tab: 'clubs', language }} />
      <p><Link className="btn sec" href="/clubs/new">{t('nav.createClub')}</Link></p>
    </>
  )
}

async function More({ shown, pages, query }: { shown: number; pages: number; query: Record<string, string | undefined> }) {
  const t = await getTranslations('common')
  if (shown < pages * PAGE || pages >= 10) return null
  const kept = Object.fromEntries(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])))
  return <p><Link className="btn sec" scroll={false} href={{ pathname: '/discover', query: { ...kept, pages: pages + 1 } }}>{t('loadMore')}</Link></p>
}
