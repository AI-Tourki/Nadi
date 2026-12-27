'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import type { CoverCandidate } from '@/server/open-library'
import { Button } from '../form'
import { Icon } from '../icon'
import { Name } from '../ui'

type Props = { candidate: CoverCandidate; src: string; busy: boolean; saving: boolean; onUse: () => void }

/** One cover to choose. It cannot be chosen until its picture has been seen. */
export function CandidateRow({ candidate, src, busy, saving, onUse }: Props) {
  const t = useTranslations()
  const id = useId()
  const languages = new Intl.DisplayNames([useLocale()], { type: 'language', fallback: 'none' })
  const [picture, setPicture] = useState<'loading' | 'shown' | 'failed'>('loading')
  const language = candidate.languages.map((code) => languages.of(code)).find(Boolean)
  const about = `${id}-t ${id}-f`
  return (
    <li className="row cover-row">
      <span className="w-s">
        {picture === 'failed' ? <span className="cover real missing"><Icon name="alert" /></span> : (
          <span className="cover real">
            <img src={src} alt="" loading="lazy" onLoad={() => setPicture('shown')} onError={() => setPicture('failed')} />
          </span>
        )}
      </span>
      <div className="grow stack g05">
        <h2 className="read" id={`${id}-t`}><Name>{candidate.title}</Name></h2>
        {candidate.author && <p className="note soft">{t('common.by', { author: candidate.author })}</p>}
        <ul className="facts" id={`${id}-f`}>
          <li>{candidate.year ?? t('cover.yearUnknown')}</li>
          <li>{language ? t('cover.editionIn', { language }) : t('cover.editionUnknown')}</li>
        </ul>
        {picture === 'failed' ? (
          <>
            <p className="note" role="status"><b>{t('cover.imageFailed')}.</b> {t('cover.imageFailedNote')}</p>
            <div className="row"><Button look="sec small" aria-describedby={about} onClick={() => setPicture('loading')}>{t('common.retry')}</Button></div>
          </>
        ) : (
          <div className="row">
            <Button look="small" aria-describedby={about} pending={busy || picture === 'loading'} pendingLabel={saving ? t('common.saving') : undefined} onClick={onUse}>{t('cover.use')}</Button>
          </div>
        )}
      </div>
    </li>
  )
}
