'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { SectionView } from '@/lib/spoilers'
import { manageMember, updateClub } from '@/server/actions/clubs'
import { resolveReport, revealReportedPost } from '@/server/actions/threads'
import type { getHostPage, getReportedPost } from '@/server/clubs'
import { Button, Dialog, FailureMsg, LinkButton, SelectField, TextArea } from '../form'
import { Icon } from '../icon'
import { Avatar, Msg, Name, PersonLink, Prose, useSectionName } from '../ui'
import { useSubmit } from '../use-submit'
import { useNotice } from './notices'
import { PolicyFields, type PolicyDraft } from './policy-fields'

type HostPage = NonNullable<Awaited<ReturnType<typeof getHostPage>>>
type HostPerson = HostPage['members'][number]
type ReportedPost = Awaited<ReturnType<typeof getReportedPost>>

function PersonCell({ person }: { person: HostPerson }) {
  return (
    <div className="row grow" style={{ flexWrap: 'nowrap', minInlineSize: '14rem' }}>
      <Avatar name={person.name} url={person.avatarUrl} /><p className="grow"><PersonLink person={person} /></p>
    </div>
  )
}

export function RequestRow({ clubId, person }: { clubId: string; person: HostPerson }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const notify = useNotice()
  const decide = (action: 'approve' | 'decline') => submit(() => manageMember({ clubId, userId: person.id, action }),
    () => notify(action === 'approve' ? t('host.approved', { name: person.name }) : t('host.declined')))
  return (
    <li className="row between">
      <PersonCell person={person} />
      <div className="row">
        <Button look="small" pending={pending} onClick={() => decide('approve')} aria-label={`${t('host.approve')}: ${person.name}`}>{t('host.approve')}</Button>
        <Button look="small sec" pending={pending} onClick={() => decide('decline')} aria-label={`${t('host.decline')}: ${person.name}`}>{t('host.decline')}</Button>
      </div>
      {/* not_found: they withdrew the request in the meantime. The refreshed list says so. */}
      <FailureMsg failure={failure} title={t('errors.generic')} />
    </li>
  )
}

/** "Can post" appears only where the host chooses who posts; elsewhere every member already can. */
export function MemberRow({ clubId, person, selects }: { clubId: string; person: HostPerson; selects: boolean }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [removing, setRemoving] = useState(false)
  const notify = useNotice()
  function allow(canPost: boolean) {
    submit(() => manageMember({ clubId, userId: person.id, action: canPost ? 'select' : 'deselect' }),
      () => notify(t(canPost ? 'host.postingOn' : 'host.postingOff', { name: person.name })))
  }
  return (
    <li className="row between">
      <PersonCell person={person} />
      <div className="row">
        {selects && <label className="opt" style={{ padding: '.4rem 0' }}>
          <input type="checkbox" checked={person.isSelected} disabled={pending} aria-label={t('host.canPostFor', { name: person.name })} onChange={(e) => allow(e.target.checked)} />
          <b aria-hidden="true">{t('host.canPost')}</b>
        </label>}
        <LinkButton look="bad" onClick={() => setRemoving(true)}>{t('host.removeMember')}</LinkButton>
      </div>
      {!removing && <FailureMsg failure={failure} title={t('errors.generic')} />}
      <Dialog open={removing} onClose={() => setRemoving(false)} title={t('host.removeMemberTitle', { name: person.name })} actions={
        <Button look="bad" pending={pending} onClick={() => submit(() => manageMember({ clubId, userId: person.id, action: 'remove' }), () => { setRemoving(false); notify(t('host.memberRemoved', { name: person.name })) })}>{t('host.removeMember')}</Button>
      }>
        <FailureMsg failure={failure} title={t('errors.generic')} />
        <p>{t('host.removeMemberBody')}</p>
      </Dialog>
    </li>
  )
}

export function ReportCard({ report, sections, post }: { report: HostPage['reports'][number]; sections: SectionView[]; post: ReportedPost }) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const { submit, pending, failure } = useSubmit()
  const notify = useNotice()
  const [shown, setShown] = useState<ReportedPost>(post)
  const [asking, setAsking] = useState<'move' | 'remove' | null>(null)
  const section = sections.find((s) => s.id === report.sectionId)
  const later = sections.filter((s) => section && s.position > section.position)
  const [target, setTarget] = useState(later[0]?.id ?? '')
  const reason = ({ spoiler: 'host.reportSpoiler', inappropriate: 'host.reportInappropriate', other: 'host.reportOther' } as const)[report.reason as 'spoiler' | 'inappropriate' | 'other']
  const at = section ? nameOf(section) : ''
  return (
    <article className="panel sheet stack">
      <div className="stack g05">
        <p className="who"><Icon name="alert" />{t(reason)}</p>
        <p className="note soft">{report.reporter && `${t('host.reportedBy', { name: report.reporter.name })} · `}{t('host.postedIn', { section: at })}</p>
        {report.details && <Prose className="">{report.details}</Prose>}
      </div>
      {!shown ? (
        <>
          <FailureMsg failure={failure} title={t('errors.generic')} />
          <p>{t('host.beyondPlace', { section: at })}</p>
          <Button pending={pending} onClick={() => submit(() => revealReportedPost(report.id), setShown)}>{t('host.showPost')}</Button>
        </>
      ) : (
        <>
          <div className="stack g05">
            {shown.title && <h2><Name>{shown.title}</Name></h2>}
            {shown.body !== null && <Prose>{shown.body}</Prose>}
            {shown.author && <p className="note soft"><Name>{shown.author.name}</Name></p>}
          </div>
          {!asking && <FailureMsg failure={failure} title={t('errors.generic')} />}
          <div className="row">
            {later.length > 0 && <Button onClick={() => setAsking('move')}>{t('host.move')}</Button>}
            <Button look="sec" pending={pending} onClick={() => submit(() => resolveReport({ reportId: report.id, resolution: 'kept' }), () => notify(t('host.kept')))}>{t('host.keep')}</Button>
            <Button look="bad sec" onClick={() => setAsking('remove')}>{t('host.remove')}</Button>
          </div>
        </>
      )}
      <Dialog open={asking === 'move'} onClose={() => setAsking(null)} title={t('host.move')} actions={
        <Button pending={pending} onClick={() => submit(() => resolveReport({ reportId: report.id, resolution: 'moved', sectionId: target }), () => {
          const moved = later.find((s) => s.id === target)
          setAsking(null)
          notify(t('host.moved', { section: moved ? nameOf(moved) : '' }))
        })}>{t('host.moveConfirm')}</Button>
      }>
        <FailureMsg failure={failure} title={t('errors.generic')} />
        <SelectField label={t('host.moveLabel')} value={target} onValue={setTarget} options={later.map((s) => ({ value: s.id, label: nameOf(s) }))} />
      </Dialog>
      <Dialog open={asking === 'remove'} onClose={() => setAsking(null)} title={t('host.removePostTitle')} actions={
        <Button look="bad" pending={pending} onClick={() => submit(() => resolveReport({ reportId: report.id, resolution: 'removed' }), () => { setAsking(null); notify(t('host.removed')) })}>{t('host.remove')}</Button>
      }>
        <FailureMsg failure={failure} title={t('errors.generic')} />
        <p>{t('host.removePostBody')}</p>
      </Dialog>
    </article>
  )
}

export function ClubRules({ club }: { club: HostPage['club'] }) {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  const [rules, setRules] = useState(club.rules)
  const [policies, setPolicies] = useState({ joinPolicy: club.join_policy, startPolicy: club.start_policy, replyPolicy: club.reply_policy } as PolicyDraft)
  const [checked, setChecked] = useState(false)
  const [saved, setSaved] = useState(false)
  function save() {
    setChecked(true)
    setSaved(false)
    if (!rules.trim()) return
    submit(() => updateClub({
      clubId: club.id, name: club.name, description: club.description, language: club.language === 'ar' ? 'ar' : 'en', rules, ...policies,
    }), () => setSaved(true))
  }
  return (
    <form className="stack g2" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      {saved && <Msg title={t('host.settingsSaved')} />}
      <FailureMsg failure={failure} title={t('settings.saveError')} />
      <TextArea label={t('createClub.rules')} value={rules} onValue={setRules} maxLength={1000} error={checked && !rules.trim() && t('validation.rulesRequired')} />
      <PolicyFields value={policies} onValue={setPolicies} />
      <Button type="submit" pending={pending} pendingLabel={t('common.saving')}>{t('common.save')}</Button>
    </form>
  )
}
