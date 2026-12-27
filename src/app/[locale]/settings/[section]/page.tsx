import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { LanguageChoice, ProfileForm, SignOutButton, VisibilityForm } from '@/components/settings/forms'
import { Address } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { requireUser } from '@/server/require-user'

export default async function SettingsPage({ params }: PageProps<'/[locale]/settings/[section]'>) {
  const { section } = await params
  const { db, profile, userId } = await requireUser(`/settings/${section}`)
  const t = await getTranslations()
  if (section === 'profile') return <ProfileForm profile={profile} />
  if (section === 'visibility') return <VisibilityForm profile={profile} userId={userId} />
  if (section === 'language') return <><LanguageChoice /><p>{t('settings.languageHelp')}</p></>
  if (section !== 'account') notFound()
  const { data } = await db.auth.getUser()
  return (
    <>
      <section className="stack">
        <div>
          <p className="label">{t('settings.email')}</p>
          <p><Address>{data.user?.email ?? ''}</Address></p>
          <p className="note">{t('auth.emailHelp')}</p>
        </div>
        <div className="row"><Link className="btn sec" href="/settings/password">{t('settings.changePassword')}</Link><SignOutButton /></div>
      </section>
      <section className="stack apart-line">
        <h2>{t('deleteAccount.title')}</h2>
        <p>{t('deleteAccount.goneBody')}</p>
        <Link className="btn bad-line" href="/settings/account/delete">{t('deleteAccount.open')}</Link>
      </section>
    </>
  )
}
