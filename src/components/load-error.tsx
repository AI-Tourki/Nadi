'use client'

import { useTranslations } from 'next-intl'
import { useTransition } from 'react'
import { useRouter } from '@/i18n/navigation'
import { Button } from './form'
import { Msg } from './ui'

/** A part of the page that failed to load. The rest of the page, and what was typed in it, stays. */
export function LoadError({ title, body }: { title: string; body?: string }) {
  const t = useTranslations('common')
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Msg kind="bad" title={title}>
      {body && <p className="plain">{body}</p>}
      <Button look="sec small" pending={pending} pendingLabel={t('loading')} onClick={() => start(() => router.refresh())}>{t('retry')}</Button>
    </Msg>
  )
}
