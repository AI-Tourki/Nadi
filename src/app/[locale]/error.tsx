'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { Button } from '@/components/form'
import { Empty } from '@/components/ui'
import { Link } from '@/i18n/navigation'

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations()
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="wrap pad" role="alert">
      <Empty as="h1" art="tipped" title={t('errors.crashTitle')} body={t('errors.crashBody')}>
        <Button onClick={reset}>{t('common.retry')}</Button><Link className="link" href="/">{t('errors.goHome')}</Link>
      </Empty>
    </div>
  )
}
