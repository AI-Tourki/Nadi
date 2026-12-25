import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { signOut } from '@/server/actions/auth'
import { getOwnProfile } from '@/server/people'

// Bare on purpose: this phase only exercises sign-in. The designed home replaces it.
export default async function HomePage() {
  const t = await getTranslations()
  const userId = await currentUserId()
  if (!userId) {
    return (
      <main>
        <h1>{t('home.title')}</h1>
        <Link href="/sign-in">{t('nav.signIn')}</Link>
      </main>
    )
  }
  const profile = await getOwnProfile(await createClient(), userId)
  return (
    <main>
      <h1>{t('reader.title')}</h1>
      <p><bdi>{profile.name}</bdi></p>
      <form action={signOut}><button type="submit">{t('nav.signOut')}</button></form>
    </main>
  )
}
