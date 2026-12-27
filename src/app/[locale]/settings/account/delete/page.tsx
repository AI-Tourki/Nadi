import { getTranslations } from 'next-intl/server'
import { DeleteAccountForm } from '@/components/settings/delete-account-form'
import { getDeletionPreview } from '@/server/account'
import { requireUser } from '@/server/require-user'

export default async function DeleteAccountPage() {
  const { db } = await requireUser('/settings/account/delete')
  const [t, clubs] = await Promise.all([getTranslations('deleteAccount'), getDeletionPreview(db)])
  return (
    <DeleteAccountForm>
      <div className="stack"><h2>{t('title')}</h2><p>{t('intro')}</p></div>
      <section className="stack g05"><h3>{t('goneTitle')}</h3><p>{t('goneBody')}</p></section>
      <section className="stack g05"><h3>{t('postsTitle')}</h3><p>{t('postsBody')}</p></section>
      <section className="stack g05">
        <h3>{t('clubsTitle')}</h3>
        {clubs.length ? (
          <ul className="stack g05">
            {clubs.map((c) => <li key={c.club_id}>{c.outcome === 'archived' ? t('clubArchived', { club: c.name, count: c.other_members }) : t('clubDeleted', { club: c.name })}</li>)}
          </ul>
        ) : <p>{t('clubsNone')}</p>}
        {clubs.some((c) => c.outcome === 'archived') && <p className="note soft">{t('archivedNote')}</p>}
      </section>
    </DeleteAccountForm>
  )
}
