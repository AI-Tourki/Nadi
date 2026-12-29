'use client'

import { useLocale, useTranslations } from 'next-intl'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { chooseCover, findCoverCandidates, undoCover } from '@/server/actions/covers'
import type { CoverCandidate } from '@/server/open-library'
import { Poster } from '../art'
import { Waiting } from '../cover-image'
import { Arrived, Button, FailureMsg, LinkButton } from '../form'
import { Empty, Msg, Skeleton } from '../ui'
import { useSubmit } from '../use-submit'
import { CandidateRow } from './cover-candidate'
import { PictureInput, readPicture, UploadHelp, UploadView, type Picked } from './cover-upload'

type Ways = { search: (from: HTMLElement) => void; upload: (file: File, from: HTMLElement) => void; restore: () => void; saving: boolean }
const Choices = createContext<Ways>({ search: () => {}, upload: () => {}, restore: () => {}, saving: false })

/** Nothing is sent to Open Library until this is pressed. */
export function FindCover({ change }: { change: boolean }) {
  const t = useTranslations('cover')
  const { search } = useContext(Choices)
  return (
    <div>
      <Button look="sec small" icon="search" aria-describedby="cover-lookup" onClick={(e) => search(e.currentTarget)}>{t(change ? 'change' : 'find')}</Button>
      <p className="note" id="cover-lookup">{t('lookupNote')}</p>
    </div>
  )
}

/** The reader's own picture instead. */
export function UploadCover() {
  const t = useTranslations('cover')
  const { upload } = useContext(Choices)
  return (
    <div>
      <PictureInput look="sec small" label={t('upload')} describedBy="cover-upload" onPick={upload} />
      <UploadHelp id="cover-upload" />
    </div>
  )
}

/** On the book page itself: taking back one's own picture must not need a search. */
export function RestoreCover({ other }: { other: boolean }) {
  const t = useTranslations('cover')
  const { restore, saving } = useContext(Choices)
  return <LinkButton aria-disabled={saving} onClick={restore}>{t(other ? 'restoreOther' : 'restore')}</LinkButton>
}

type Props = {
  bookId: string
  title: string
  /** Whether a reader's choice shows for the interface language, and whether there is one for the other language. */
  chosen: { here: boolean; other: boolean }
  children: ReactNode
}
/** Wraps the book page and stands in for it while a cover is being chosen. The page only hides, so a half-written thought survives. */
export function CoverFinder({ bookId, title, chosen, children }: Props) {
  const t = useTranslations('cover')
  const locale = useLocale()
  const search = useSubmit()
  const save = useSubmit()
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<'saved' | 'restored' | 'restoredOther' | null>(null)
  const [found, setFound] = useState<CoverCandidate[] | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  /** Set while the reader's own picture is on the screen instead of the search. */
  const [own, setOwn] = useState<Picked | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => { if (!open) opener.current?.focus() }, [open])

  const look = () => search.submit(() => findCoverCandidates({ bookId, language: locale }), setFound)
  function start(from: HTMLElement) {
    opener.current = from
    save.setFailure(null)
    setDone(null)
    setOwn(null)
    setOpen(true)
    // After Cancel, a search still under way carries on and its answer is shown here.
    if (!found) look()
  }
  async function upload(file: File, from: HTMLElement) {
    if (!open) opener.current = from
    const picture = await readPicture(file)
    save.setFailure(null)
    setDone(null)
    setOwn(picture)
    setOpen(true)
  }
  function close() {
    save.setFailure(null)
    setOpen(false)
  }
  function finish(outcome: typeof done) {
    opener.current = null // Focus goes to the message instead.
    setDone(outcome)
    setOpen(false)
  }
  function choose(coverId: number) {
    if (save.pending) return
    setPicked(coverId)
    save.submit(() => chooseCover({ bookId, language: locale, coverId }), () => finish('saved'))
  }
  function restore() {
    if (save.pending) return
    setDone(null)
    setPicked(null)
    save.submit(() => undoCover({ bookId, language: locale }), () => finish(chosen.other ? 'restoredOther' : 'restored'))
  }

  const back = <Button look="sec" off={save.pending} onClick={close}>{t('backToBook')}</Button>
  // Offered however the search ended: undoing a mistake must not depend on Open Library.
  const undo = chosen.here && <Button look="sec" pending={save.pending && picked === null} off={save.pending} onClick={restore}>{t(chosen.other ? 'restoreOther' : 'restore')}</Button>
  const instead = (look: string) => <PictureInput look={look} label={t('upload')} off={save.pending} onPick={upload} />
  function content() {
    if (search.pending) return <Searching onCancel={close} />
    const problem = save.failure && <Arrived><FailureMsg failure={save.failure} title={t(save.failure.error === 'cover_removed' ? 'removed' : 'saveFailed')} /></Arrived>
    if (search.failure) return <>{problem}<SearchFailed failure={search.failure} onRetry={look}>{instead('sec')}{undo}{back}</SearchFailed></>
    if (!found?.length) {
      return (
        <>
          {problem}
          <Arrived>
            <div role="status">
              <Empty art="gap" title={t('emptyTitle')} body={t(chosen.here || chosen.other ? 'emptyBodyChosen' : 'emptyBody')}>
                {instead('')}{undo}{back}
              </Empty>
            </div>
          </Arrived>
        </>
      )
    }
    return (
      <>
        {problem}
        <Arrived>
          <div><p role="status" className="lead">{t('found', { count: found.length })}<span className="vh">. {t('picturesComing')}</span></p><p>{t('check')}</p></div>
        </Arrived>
        <ul className="candidates">
          {found.map((c) => (
            <CandidateRow key={c.coverId} candidate={c} src={`/api/covers/${bookId}/${locale}?candidate=${c.coverId}`}
              busy={save.pending} saving={save.pending && picked === c.coverId} onUse={() => choose(c.coverId)} />
          ))}
        </ul>
        <div className="row">
          {instead('sec')}
          {undo}
          {chosen.here || chosen.other ? back : <Button look="sec" off={save.pending} onClick={close}>{t('keep')}</Button>}
        </div>
      </>
    )
  }
  return (
    <Choices value={{ search: start, upload, restore, saving: save.pending }}>
      {open && (
        <div className="form-page finding">
          {own ? <UploadView bookId={bookId} title={title} first={own} onDone={() => finish('saved')} onBack={close} />
            : <><h1 className="quiet">{t('heading', { title })}</h1>{content()}</>}
        </div>
      )}
      {save.failure && !open && <Arrived className="said"><FailureMsg failure={save.failure} title={t('saveFailed')} /></Arrived>}
      {done && !open && <Arrived className="said"><Msg title={t(done)} /></Arrived>}
      <div hidden={open}>{children}</div>
    </Choices>
  )
}

function Searching({ onCancel }: { onCancel: () => void }) {
  const t = useTranslations()
  return (
    <>
      <Arrived><p role="status" className="lead">{t('cover.searching')}</p></Arrived>
      <ul className="candidates" aria-hidden="true">
        {['k1', 'm5', 'x9'].map((id) => (
          <li key={id}>
            <span className="w"><span className="cover"><Waiting><Poster id={id} /></Waiting></span></span>
            <div><Skeleton widths={[60, 35, 45]} /></div>
          </li>
        ))}
      </ul>
      <div className="row"><Button look="sec" onClick={onCancel}>{t('common.cancel')}</Button></div>
    </>
  )
}

type Failure = NonNullable<ReturnType<typeof useSubmit>['failure']>
function SearchFailed({ failure, onRetry, children }: { failure: Failure; onRetry: () => void; children: ReactNode }) {
  const t = useTranslations()
  // Trying again would only fail again until some time has passed.
  if (failure.error === 'rate_limited') {
    return (
      <>
        <Arrived><Msg kind="wait" title={t('cover.tooManyTitle')}><p className="plain">{t('cover.tooManyBody')}</p></Msg></Arrived>
        <div className="row">{children}</div>
      </>
    )
  }
  return (
    <>
      <Arrived>
        {failure.error === 'covers_unavailable'
          ? <Msg kind="bad" title={t('cover.unavailableTitle')}><p className="plain">{t('cover.unavailableBody')}</p></Msg>
          : <FailureMsg failure={failure} title={t('errors.generic')} />}
      </Arrived>
      <div className="row"><Button onClick={onRetry}>{t('common.retry')}</Button>{children}</div>
    </>
  )
}
