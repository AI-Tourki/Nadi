'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { langOf, pick } from '@/lib/text'
import { Button, Dialog, LinkButton } from '../form'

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
        <div className="opts">
          {thoughts.map((thought, i) => (
            <label key={thought.id} className="opt">
              <input type="radio" name={name} checked={thought.id === picked} onChange={() => setPicked(thought.id)} />
              <span>
                <span className="note" style={{ fontWeight: 600, color: 'var(--color-fig)' }}><bdi>{pick(locale, thought.section_label_ar, thought.section_label_en)}</bdi></span>{' '}
                {i === 0 && <span className="tag">{t('earliest')}</span>}
                <span className="read line-clamp-3" style={{ display: 'block' }} lang={langOf(thought.body)} dir="auto">{thought.body}</span>
              </span>
            </label>
          ))}
        </div>
      </Dialog>
    </>
  )
}
