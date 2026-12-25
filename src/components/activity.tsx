'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { markActivityRead } from '@/server/actions/account'
import { FailureMsg, LinkButton } from './form'
import { useSubmit } from './use-submit'

/** Opening an item is what marks it read. If that fails it simply stays new. */
export function ActivityLink({ id, unread, href, children }: { id: string; unread: boolean; href: string; children: ReactNode }) {
  const t = useTranslations('activity')
  return (
    <Link className="t-link row" style={{ flexWrap: 'nowrap', alignItems: 'start' }} href={href}
      onClick={() => { if (unread) markActivityRead(id).catch(() => {}) }}>
      <span style={{ inlineSize: '.65rem', blockSize: '.65rem', borderRadius: '99px', marginBlockStart: '.55rem', flex: 'none', background: unread ? 'var(--color-green)' : undefined }}>
        {unread && <span className="vh">{t('new')}</span>}
      </span>
      <span className="grow">{children}</span>
    </Link>
  )
}

export function MarkAllRead() {
  const t = useTranslations()
  const { submit, pending, failure } = useSubmit()
  return (
    <>
      <LinkButton aria-disabled={pending} onClick={() => submit(() => markActivityRead())}>{t('activity.markAllRead')}</LinkButton>
      <FailureMsg failure={failure} title={t('errors.generic')} />
    </>
  )
}
