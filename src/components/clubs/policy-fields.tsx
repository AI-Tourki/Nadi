'use client'

import { useTranslations } from 'next-intl'
import { Radios } from '../form'

export type PolicyDraft = { joinPolicy: 'open' | 'approval'; startPolicy: 'members' | 'selected'; replyPolicy: 'members' | 'selected' }

export function PolicyFields({ value, onValue }: { value: PolicyDraft; onValue: (value: PolicyDraft) => void }) {
  const t = useTranslations('createClub')
  const who = [{ value: 'members' as const, label: t('allMembers') }, { value: 'selected' as const, label: t('selectedMembers') }]
  return (
    <>
      <Radios legend={t('joinLegend')} value={value.joinPolicy} onValue={(joinPolicy) => onValue({ ...value, joinPolicy })}
        options={[{ value: 'open', label: t('joinOpen') }, { value: 'approval', label: t('joinApproval') }]} />
      <Radios legend={t('startLegend')} value={value.startPolicy} onValue={(startPolicy) => onValue({ ...value, startPolicy })} options={who} />
      <Radios legend={t('replyLegend')} value={value.replyPolicy} onValue={(replyPolicy) => onValue({ ...value, replyPolicy })} options={who} />
    </>
  )
}
