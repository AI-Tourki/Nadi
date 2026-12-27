import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { CreateClubForm } from '@/components/clubs/create-club-form'
import { SignInLink } from '@/components/nav'
import { Title } from '@/components/marker'
import { Empty } from '@/components/ui'
import { one } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { getBook, searchBooks } from '@/server/books'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('createClub'))('title') }
}

export default async function NewClubPage({ searchParams }: PageProps<'/[locale]/clubs/new'>) {
  const [t, locale, db, userId, query] = await Promise.all([getTranslations(), getLocale(), createClient(), currentUserId(), searchParams])
  if (!userId) {
    return (
      <div className="wrap pad">
        <Empty as="h1" art="door" title={t('createClub.signInTitle')} body={t('createClub.signInBody')}><SignInLink className="btn">{t('nav.signIn')}</SignInLink></Empty>
      </div>
    )
  }
  const bookId = one(query.book)
  const loaded = bookId && /^[0-9a-f-]{36}$/i.test(bookId) ? await getBook(db, bookId, userId) : null
  const search = one(query.q)
  return (
    <div className="wrap pad">
      <div className="stack"><Title>{t('createClub.title')}</Title><p className="lead">{t('createClub.intro')}</p></div>
      <CreateClubForm book={loaded?.book ?? null} sections={loaded?.sections.filter((s) => s.position > 0) ?? []}
        defaultLanguage={locale} search={search ?? ''} found={!loaded && search ? await searchBooks(db, search) : []} />
    </div>
  )
}
