import { getTranslations } from 'next-intl/server'
import { GuestHome } from '@/components/home/guest-home'
import { ReaderHome } from '@/components/home/reader-home'
import { LoadError } from '@/components/load-error'
import { attempt } from '@/lib/attempt'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { searchBooks } from '@/server/books'
import { searchClubs } from '@/server/clubs'
import { findOwnProfile } from '@/server/people'
import { getHome } from '@/server/shelf'

export default async function HomePage() {
  const db = await createClient()
  const userId = await currentUserId()
  if (!userId || !(await findOwnProfile(db, userId))) {
    const [books, clubs] = await Promise.all([attempt(searchBooks(db, '')), attempt(searchClubs(db, {}))])
    return <GuestHome books={books?.data.slice(0, 6) ?? []} clubs={clubs?.data.slice(0, 4) ?? []} />
  }
  const t = await getTranslations('reader')
  const home = await attempt(getHome(db, userId))
  return (
    <div className="wrap page">
      <h1 className="vh">{t('title')}</h1>
      <div className="stack g3">
        {home ? <ReaderHome home={home.data} /> : <LoadError title={t('errorTitle')} body={t('errorBody')} />}
      </div>
    </div>
  )
}
