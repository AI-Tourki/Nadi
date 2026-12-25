'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { getPathname } from '@/i18n/navigation'
import { Button } from '../form'
import { Msg } from '../ui'

export function CopyClubLink({ clubId }: { clubId: string }) {
  const t = useTranslations('host')
  const locale = useLocale()
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = window.location.origin + getPathname({ href: `/clubs/${clubId}`, locale })
    setLink(url)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false) // Blocked by the browser: the address is shown to copy by hand.
    }
  }
  return (
    <div className="stack g05">
      <Button look="sec" onClick={copy}>{t('copyLink')}</Button>
      {link && (copied ? <Msg title={t('linkCopied')} /> : <p className="note" dir="ltr">{link}</p>)}
    </div>
  )
}
