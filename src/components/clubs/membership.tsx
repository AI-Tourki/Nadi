'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { joinClub, leaveClub } from '@/server/actions/clubs'
import type { Membership } from '@/server/clubs'
import { Button, Dialog, FailureMsg, LinkButton } from '../form'
import { Icon } from '../icon'
import { SignInLink } from '../nav'
import { Msg } from '../ui'
import { useSubmit } from '../use-submit'

/** Join, wait, leave or manage: whatever this person can do next, with the rules in plain words. */
export function MembershipBox({ clubId, name, membership, archived, needsApproval, rules }: {
  clubId: string; name: string; membership: Membership; archived: boolean; needsApproval: boolean; rules: string
}) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [leaving, setLeaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const problem = !leaving && <FailureMsg failure={failure} title={failure?.error === 'club_archived' ? t('club.archivedBody') : t('errors.generic')} />
  const said = notice && <p role="status">{notice}</p>

  if (membership === 'removed') return <Msg kind="wait" title={<b>{t('club.removedTitle')}</b>}><p>{t('club.removedBody')}</p></Msg>
  if (membership === 'pending') {
    return (
      <Msg kind="wait" title={<b>{t('club.pendingTitle')}</b>}>
        <p>{t('club.pendingBody')}</p>
        {problem}
        <LinkButton aria-disabled={pending} onClick={() => submit(() => leaveClub(clubId), () => setNotice(t('club.requestWithdrawn')))}>{t('club.cancelRequest')}</LinkButton>
      </Msg>
    )
  }
  if (membership === 'host') {
    return (
      <>
        <p className="who"><Icon name="check" />{t('club.hostStatus')}</p>
        {!archived && <Link className="btn sec" href={`/clubs/${clubId}/manage`}>{t('club.manage')}</Link>}
      </>
    )
  }
  const archivedNote = archived && <Msg kind="wait" title={<b>{t('club.archivedTitle')}</b>}><p>{t('club.archivedBody')}</p></Msg>
  if (membership === 'approved') {
    return (
      <>
        {said}
        {archivedNote}
        <div className="row">
          <p className="who"><Icon name="check" />{t('club.memberStatus')}</p>
          <LinkButton onClick={() => setLeaving(true)}>{t('club.leave')}</LinkButton>
        </div>
        <Dialog open={leaving} onClose={() => setLeaving(false)} title={t('club.leaveTitle', { club: name })} actions={
          <Button look="bad" pending={pending} onClick={() => submit(() => leaveClub(clubId), () => { setLeaving(false); setNotice(t('club.left', { club: name })) })}>{t('club.leave')}</Button>
        }>
          <FailureMsg failure={failure} title={t('errors.generic')} />
          <p>{t('club.leaveBody')}</p>
        </Dialog>
      </>
    )
  }
  if (archived) return archivedNote
  return (
    <>
      {said}
      {problem}
      {membership === 'guest' ? <SignInLink className="btn">{t('club.signInToJoin')}</SignInLink> : (
        <Button pending={pending} onClick={() => submit(() => joinClub(clubId), ({ status }) =>
          setNotice(status === 'approved' ? t('club.joined', { club: name }) : t('club.requestSent')))}>
          {t(needsApproval ? 'club.request' : 'club.join')}
        </Button>
      )}
      <p className="note">{rules}</p>
    </>
  )
}
