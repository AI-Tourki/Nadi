'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { AVATAR_TYPES } from '@/lib/image-type'
import { uploadCover } from '@/server/actions/covers'
import { Arrived, Button, FailureMsg } from '../form'
import { Icon } from '../icon'
import { useSubmit } from '../use-submit'

const MAX_MB = 20
const LONG_SIDE = 1600

export type Picture = { file: Blob; url: string; shape: number }
/** What came of choosing a file: a picture ready to send, or why there is none. */
export type Picked = Picture | 'large' | 'type'

/** Phone photos are often larger than a request may be, so the browser sends a smaller one. The server still cleans it. */
export async function readPicture(file: File): Promise<Picked> {
  if (file.size > MAX_MB * 1024 * 1024) return 'large'
  try {
    const photo = await createImageBitmap(file) // Turns it upright, and refuses what is not a picture.
    const scale = Math.min(1, LONG_SIDE / Math.max(photo.width, photo.height))
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(photo.width * scale)), height: Math.max(1, Math.round(photo.height * scale)) })
    const paper = canvas.getContext('2d')
    if (!paper) return 'type'
    paper.fillStyle = '#fff' // Under anything see-through, which a JPEG would turn black.
    paper.fillRect(0, 0, canvas.width, canvas.height)
    paper.drawImage(photo, 0, 0, canvas.width, canvas.height)
    photo.close()
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.88))
    return small ? { file: small, url: URL.createObjectURL(small), shape: canvas.width / canvas.height } : 'type'
  } catch {
    return 'type'
  }
}

/** Opens the device's own chooser at once. Without `capture`, so a phone offers its photos as well as the camera. */
export function PictureInput({ look, label, off, describedBy, onPick }: { look: string; label: string; off?: boolean; describedBy?: string; onPick: (file: File, from: HTMLElement) => void }) {
  return (
    <label className={`btn ${look} file`} aria-disabled={off || undefined}>
      <span>{label}</span>
      <input type="file" accept={AVATAR_TYPES.join(',')} aria-describedby={describedBy} disabled={off}
        onChange={(e) => { const file = e.target.files?.[0]; if (file) onPick(file, e.target); e.target.value = '' }} />
    </label>
  )
}

export function UploadHelp({ id }: { id: string }) {
  return <p className="note" id={id}>{useTranslations('cover')('uploadHelp', { size: MAX_MB })}</p>
}

type Props = { bookId: string; title: string; first: Picked; onDone: () => void; onBack: () => void }
/** The picture as the book page will show it, before anyone else sees it. */
export function UploadView({ bookId, title, first, onDone, onBack }: Props) {
  const t = useTranslations()
  const locale = useLocale()
  const { submit, pending, failure, setFailure } = useSubmit()
  const [picture, setPicture] = useState(typeof first === 'string' ? null : first)
  const [problem, setProblem] = useState(typeof first === 'string' ? first : null)
  const leave = (then: () => void) => () => { if (picture) URL.revokeObjectURL(picture.url); then() }

  async function another(file: File) {
    const next = await readPicture(file)
    setFailure(null)
    setProblem(typeof next === 'string' ? next : null)
    if (typeof next === 'string') return
    if (picture) URL.revokeObjectURL(picture.url)
    setPicture(next)
  }
  function use() {
    if (!picture) return
    const form = new FormData()
    form.set('bookId', bookId)
    form.set('language', locale)
    form.set('picture', picture.file)
    submit(() => uploadCover(form), leave(onDone))
  }
  const closed = failure?.error === 'cover_removed' // Trying again would only be refused again.
  const buttons = (
    <div className="row">
      {picture && !closed && <Button pending={pending} pendingLabel={t('cover.uploading')} onClick={use}>{t('cover.use')}</Button>}
      {!closed && <PictureInput look="sec" label={t('cover.uploadAnother')} off={pending} onPick={another} />}
      <Button look="sec" off={pending} onClick={leave(onBack)}>{t('cover.backToBook')}</Button>
    </div>
  )
  return (
    <>
      <Arrived><h1 className="quiet">{t('cover.uploadHeading', { title })}</h1></Arrived>
      {failure && <Arrived><FailureMsg failure={failure} title={t(closed ? 'cover.uploadClosed' : 'cover.uploadFailed')} /></Arrived>}
      {problem && <p className="err" role="alert"><Icon name="alert" /><span>{problem === 'large' ? t('cover.uploadTooLarge', { size: MAX_MB }) : t('settings.photoWrongType')}</span></p>}
      {!picture ? buttons : (
        <div className="book-head">
          <span className="w"><span className="cover real shown"><img src={picture.url} alt={t('common.coverAlt', { title })} /></span></span>
          <div className="stack">
            {Math.abs(picture.shape / (2 / 3) - 1) > 0.1 && <p>{t('cover.uploadShape')}</p>}
            <p>{t('cover.uploadNote')}</p>
            {buttons}
          </div>
        </div>
      )}
    </>
  )
}
