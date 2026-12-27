'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/text'
import { Button, Dialog, LinkButton } from '../form'
import { Hand } from '../ui'

type Thought = { id: string; body: string; section_label_ar: string | null; section_label_en: string | null }

export function ChooseThought({ bookId, thoughts, currentId }: { bookId: string; thoughts: Thought[]; currentId: string }) {
  const t = useTranslations('reflection')
  const locale = useLocale()
  const router = useRouter()
  const name = useId()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState(currentId)
  return (
    <>
      <LinkButton onClick={() => { setPicked(currentId); setOpen(true) }}>{t('chooseAnother')}</LinkButton>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('chooseTitle')} actions={
        <Button onClick={() => { setOpen(false); router.replace(`/books/${bookId}/reflection?thought=${picked}`) }}>{t('useThis')}</Button>
      }>
        <div>
          {thoughts.map((thought, i) => (
            <label key={thought.id} className="pick">
              <input type="radio" name={name} checked={thought.id === picked} onChange={() => setPicked(thought.id)} />
              <span>
                <b><bdi>{pick(locale, thought.section_label_ar, thought.section_label_en)}</bdi></b>{' '}
                {i === 0 && <span className="tag">{t('earliest')}</span>}
                <Hand as="span" className="line-clamp-3">{thought.body}</Hand>
              </span>
            </label>
          ))}
        </div>
      </Dialog>
    </>
  )
}
