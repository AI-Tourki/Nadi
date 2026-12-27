'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Dialog, LinkButton } from '../form'
import { Address } from '../ui'

/** For rights holders, signed in or not. */
export function CoverRemoval({ contact }: { contact: string }) {
  const t = useTranslations('cover')
  const [open, setOpen] = useState(false)
  const [before, after] = t('removalBody', { contact }).split(contact)
  return (
    <div className="row">
      <LinkButton onClick={() => setOpen(true)}>{t('removalLink')}</LinkButton>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('removalTitle')}>
        <p>{before}<Address>{contact}</Address>{after}</p>
        <p>{t('removalAfter')}</p>
      </Dialog>
    </div>
  )
}
