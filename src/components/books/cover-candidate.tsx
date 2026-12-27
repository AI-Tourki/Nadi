'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'
import type { CoverCandidate } from '@/server/open-library'
import { Poster } from '../art'
import { usePicture, Waiting } from '../cover-image'
import { Button } from '../form'
import { Icon } from '../icon'
import { Name } from '../ui'

type Props = { candidate: CoverCandidate; src: string; busy: boolean; saving: boolean; onUse: () => void }

/** One cover to choose. It cannot be chosen until its picture has been seen. */
export function CandidateRow({ candidate, src, busy, saving, onUse }: Props) {
  const t = useTranslations()
  const id = useId()
  const languages = new Intl.DisplayNames([useLocale()], { type: 'language', fallback: 'none' })
  const { picture, waiting, restart, img } = usePicture(src)
  const language = candidate.languages.map((code) => languages.of(code)).find(Boolean)
  const about = `${id}-t ${id}-f`
  return (
    <li>
      <span className="w">
        {picture === 'failed' ? <span className="cover real missing"><Icon name="alert" /></span> : (
          <span className={`cover real ${picture}`}>
            {waiting && <Waiting still={picture === 'fading'}><Poster id={String(candidate.coverId)} title={candidate.title} author={candidate.author ?? ''} /></Waiting>}
            <img {...img} alt="" loading="lazy" />
          </span>
        )}
      </span>
      <div>
        <h2 id={`${id}-t`}><Name>{candidate.title}</Name></h2>
        {candidate.author && <p className="note">{t('common.by', { author: candidate.author })}</p>}
        <p className="facts" id={`${id}-f`}>
          <span>{candidate.year ?? t('cover.yearUnknown')}</span>
          <span>{language ? t('cover.editionIn', { language }) : t('cover.editionUnknown')}</span>
        </p>
        {picture === 'failed' ? (
          <>
            <p className="note" role="status"><b>{t('cover.imageFailed')}.</b> {t('cover.imageFailedNote')}</p>
            <Button look="sec small" aria-describedby={about} onClick={restart}>{t('common.retry')}</Button>
          </>
        ) : (
          <Button look="small" aria-describedby={about} pending={saving} pendingLabel={t('common.saving')} off={busy || (waiting && picture !== 'fading')} onClick={onUse}>{t('cover.use')}</Button>
        )}
      </div>
    </li>
  )
}
