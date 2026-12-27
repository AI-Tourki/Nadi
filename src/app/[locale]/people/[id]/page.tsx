import type { Metadata } from 'next'
import { getFormatter, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Avatar, BookCard, ClubRow, Msg, Name, Prose } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam } from '@/lib/params'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { findOwnProfile, findPerson, getPublicProfile } from '@/server/people'

export async function generateMetadata({ params }: PageProps<'/[locale]/people/[id]'>): Promise<Metadata> {
  const person = await findPerson(await createClient(), idParam((await params).id))
  return person ? { title: person.display_name } : {}
}

export default async function ProfilePage({ params }: PageProps<'/[locale]/people/[id]'>) {
  const id = idParam((await params).id)
  const [t, format, db, userId] = await Promise.all([getTranslations(), getFormatter(), createClient(), currentUserId()])
  const profile = await getPublicProfile(db, id)
  if (!profile) notFound()
  const own = userId === id ? await findOwnProfile(db, id) : null
  const languages = profile.preferredLanguages.map((l) => t(l === 'ar' ? 'language.arName' : 'language.enName'))
  const quiet = !profile.bio && !profile.hostedClubs.length && !profile.joinedClubs.length && !profile.shelf.length

  return (
    <div className="wrap page stack g3">
      {own && (
        <Msg title={t('profile.selfNote')}>
          {!own.showShelves && <p className="note">{t('profile.shelfHidden')}</p>}
          <Link className="link" href="/settings/visibility">{t('settings.sectionVisibility')}</Link>
        </Msg>
      )}
      <header className="row" style={{ alignItems: 'start', gap: '1.5rem' }}>
        <Avatar name={profile.name} url={profile.avatarUrl} large />
        <div className="grow stack" style={{ minInlineSize: '14rem' }}>
          <h1><Name>{profile.name}</Name></h1>
          {profile.bio && <div className="measure"><Prose>{profile.bio}</Prose></div>}
          {languages.length > 0 && <p className="note soft">{t('profile.reads')}: {format.list(languages)}</p>}
          {own && <Link className="btn sec small" href="/settings/profile">{t('profile.edit')}</Link>}
        </div>
      </header>
      {quiet && !own && <p>{t('profile.quiet')}</p>}
      {(profile.hostedClubs.length > 0 || own) && (
        <section className="stack">
          <h2>{t('profile.hosts')}</h2>
          {profile.hostedClubs.length ? <ul className="rows">{profile.hostedClubs.map((club) => <ClubRow key={club.id} club={club} />)}</ul>
            : <><p>{t('profile.noHosted')}</p><Link className="link" href="/clubs/new">{t('nav.createClub')}</Link></>}
        </section>
      )}
      {profile.shelf.length > 0 && (
        <section className="stack g2">
          <h2>{t('profile.shelf')}</h2>
          <ul className="books">
            {profile.shelf.map(({ book, status, sectionPosition, sectionCount }) => (
              // A number, not a name: a section's name could give the plot away.
              <BookCard key={book.id} book={book} note={`${t(`status.${status as 'want' | 'reading' | 'finished'}`)}${sectionPosition && sectionCount
                ? `. ${t('section.position', { current: sectionPosition, total: sectionCount })}` : ''}`} />
            ))}
          </ul>
        </section>
      )}
      {profile.joinedClubs.length > 0 && (
        <section className="stack"><h2>{t('profile.memberOf')}</h2><ul className="rows">{profile.joinedClubs.map((club) => <ClubRow key={club.id} club={club} />)}</ul></section>
      )}
    </div>
  )
}
