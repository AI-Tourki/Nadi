'use client'

import { useLocale, useTranslations } from 'next-intl'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { chooseCover, findCoverCandidates, undoCover } from '@/server/actions/covers'
import type { CoverCandidate } from '@/server/open-library'
import { Waiting } from '../cover-image'
import { Button, FailureMsg } from '../form'
import { Empty, Msg, Skeleton } from '../ui'
import { useSubmit } from '../use-submit'
import { CandidateRow } from './cover-candidate'

const OpenFinder = createContext<(from: HTMLElement) => void>(() => {})

/** Nothing is sent to Open Library until this is pressed. */
export function FindCover({ change }: { change: boolean }) {
  const t = useTranslations('cover')
  const open = useContext(OpenFinder)
  return (
    <>
      <div className="row"><Button look="sec" icon="search" aria-describedby="cover-lookup" onClick={(e) => open(e.currentTarget)}>{t(change ? 'change' : 'find')}</Button></div>
      <p className="note soft measure" id="cover-lookup">{t('lookupNote')}</p>
    </>
  )
}

/** Moves the reader's focus to what just appeared, so it is read out and the keyboard continues from there. */
function Arrived({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return <div ref={ref} tabIndex={-1}>{children}</div>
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
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => { if (!open) opener.current?.focus() }, [open])

  const look = () => search.submit(() => findCoverCandidates({ bookId, language: locale }), setFound)
  function start(from: HTMLElement) {
    opener.current = from
    save.setFailure(null)
    setDone(null)
    setOpen(true)
    // After Cancel, a search still under way carries on and its answer is shown here.
    if (!found) look()
  }
  const close = () => setOpen(false)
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
    setPicked(null)
    save.submit(() => undoCover({ bookId, language: locale }), () => finish(chosen.other ? 'restoredOther' : 'restored'))
  }

  const back = <Button look="sec" pending={save.pending} onClick={close}>{t('backToBook')}</Button>
  // Offered however the search ended: undoing a mistake must not depend on Open Library.
  const undo = chosen.here && <Button look="sec" pending={save.pending} onClick={restore}>{t(chosen.other ? 'restoreOther' : 'restore')}</Button>
  function content() {
    if (search.pending) return <Searching onCancel={close} />
    const problem = save.failure && <Arrived><FailureMsg failure={save.failure} title={t(save.failure.error === 'cover_removed' ? 'removed' : 'saveFailed')} /></Arrived>
    if (search.failure) return <>{problem}<SearchFailed failure={search.failure} onRetry={look}>{undo}{back}</SearchFailed></>
    if (!found?.length) {
      return (
        <>
          {problem}
          <Arrived>
            <div role="status">
              <Empty art="shelf-gap" title={t('emptyTitle')} body={t(chosen.here || chosen.other ? 'emptyBodyChosen' : 'emptyBody')}>
                <Button onClick={close}>{t('backToBook')}</Button>{undo}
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
          <div className="stack g05"><p role="status">{t('found', { count: found.length })}<span className="vh">. {t('picturesComing')}</span></p><p>{t('check')}</p></div>
        </Arrived>
        <ul className="rows">
          {found.map((c) => (
            <CandidateRow key={c.coverId} candidate={c} src={`/api/covers/${bookId}/${locale}?candidate=${c.coverId}`}
              busy={save.pending} saving={save.pending && picked === c.coverId} onUse={() => choose(c.coverId)} />
          ))}
        </ul>
        <div className="row">
          {undo}
          {chosen.here || chosen.other ? back : <Button look="sec" pending={save.pending} onClick={close}>{t('keep')}</Button>}
        </div>
      </>
    )
  }
  return (
    <OpenFinder value={start}>
      {open && <div className="stack g2 measure"><h1>{t('heading', { title })}</h1>{content()}</div>}
      {done && !open && <Arrived><Msg title={t(done)} /></Arrived>}
      <div className="stack g2" hidden={open}>{children}</div>
    </OpenFinder>
  )
}

function Searching({ onCancel }: { onCancel: () => void }) {
  const t = useTranslations()
  return (
    <>
      <Arrived><p role="status">{t('cover.searching')}</p></Arrived>
      <ul className="rows" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="row cover-row">
            <span className="w-s"><span className="cover"><Waiting /></span></span>
            <div className="grow stack"><Skeleton widths={[60, 35, 45]} /></div>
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
        <Arrived><Msg kind="wait" title={<b>{t('cover.tooManyTitle')}</b>}><p>{t('cover.tooManyBody')}</p></Msg></Arrived>
        <div className="row">{children}</div>
      </>
    )
  }
  return (
    <>
      <Arrived>
        {failure.error === 'covers_unavailable'
          ? <Msg kind="bad" title={<b>{t('cover.unavailableTitle')}</b>}><p>{t('cover.unavailableBody')}</p></Msg>
          : <FailureMsg failure={failure} title={t('errors.generic')} />}
      </Arrived>
      <div className="row"><Button onClick={onRetry}>{t('common.retry')}</Button>{children}</div>
    </>
  )
}
