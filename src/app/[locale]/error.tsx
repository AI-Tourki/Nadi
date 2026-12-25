'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { Button } from '@/components/form'
import { Msg } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations()
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="wrap page">
      <Msg kind="bad" title={<b>{t('errors.crashTitle')}</b>}>
        <p>{t('errors.crashBody')}</p>
        <div className="row"><Button look="sec small" onClick={reset}>{t('common.retry')}</Button><Link className="link" href="/">{t('errors.goHome')}</Link></div>
      </Msg>
    </div>
  )
}
