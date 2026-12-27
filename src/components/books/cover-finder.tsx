'use client'

import { useLocale, useTranslations } from 'next-intl'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from '@/i18n/navigation'
import { chooseCover, findCoverCandidates } from '@/server/actions/covers'
import type { CoverCandidate } from '@/server/open-library'
import { Button, FailureMsg } from '../form'
import { Empty, Msg, Skeleton } from '../ui'
import { useSubmit } from '../use-submit'
import { CandidateRow } from './cover-candidate'

const OpenFinder = createContext<(from: HTMLElement) => void>(() => {})

/** Nothing is sent to Open Library until this is pressed. */
export function FindCover() {
  const t = useTranslations('cover')
  const open = useContext(OpenFinder)
  return (
    <>
      <div className="row"><Button look="sec" icon="search" aria-describedby="cover-lookup" onClick={(e) => open(e.currentTarget)}>{t('find')}</Button></div>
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

/** Wraps the book page and stands in for it while a cover is being chosen. The page only hides, so a half-written thought survives. */
export function CoverFinder({ bookId, title, children }: { bookId: string; title: string; children: ReactNode }) {
  const t = useTranslations('cover')
  const locale = useLocale()
  const router = useRouter()
  const search = useSubmit()
  const save = useSubmit()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [found, setFound] = useState<CoverCandidate[] | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => { if (!open) opener.current?.focus() }, [open])

  const look = () => search.submit(() => findCoverCandidates({ bookId, language: locale }), setFound)
  function start(from: HTMLElement) {
    opener.current = from
    save.setFailure(null)
    setOpen(true)
    // After Cancel, a search still under way carries on and its answer is shown here.
    if (!found) look()
  }
  function close() {
    setOpen(false)
    if (save.failure?.error === 'cover_exists') router.refresh() // Chosen meanwhile in another tab.
  }
  function choose(coverId: number) {
    if (save.pending) return
    setChosen(coverId)
    save.submit(() => chooseCover({ bookId, language: locale, coverId }), () => {
      opener.current = null // The button is gone; focus goes to the message.
      setSaved(true)
      setOpen(false)
    })
  }

  const back = <Button look="sec" onClick={close}>{t('backToBook')}</Button>
  function content() {
    if (search.pending) return <Searching onCancel={close} />
    if (search.failure) return <SearchFailed failure={search.failure} onRetry={look} back={back} />
    if (!found?.length) {
      return (
        <Arrived>
          <div role="status"><Empty art="shelf-gap" title={t('emptyTitle')} body={t('emptyBody')}><Button onClick={close}>{t('backToBook')}</Button></Empty></div>
        </Arrived>
      )
    }
    const taken = save.failure?.error === 'cover_exists'
    const problem = taken ? 'alreadyChosen' : save.failure?.error === 'cover_removed' ? 'removed' : 'saveFailed'
    return (
      <>
        {save.failure && <Arrived><FailureMsg failure={save.failure} title={t(problem)} /></Arrived>}
        {taken ? <div className="row">{back}</div> : (
          <>
            <Arrived>
              <div className="stack g05"><p role="status">{t('found', { count: found.length })}</p><p>{t('check')}</p></div>
            </Arrived>
            <ul className="rows">
              {found.map((c) => (
                <CandidateRow key={c.coverId} candidate={c} src={`/api/covers/${bookId}/${locale}?candidate=${c.coverId}`}
                  busy={save.pending} saving={save.pending && chosen === c.coverId} onUse={() => choose(c.coverId)} />
              ))}
            </ul>
            <div className="row"><Button look="sec" pending={save.pending} onClick={close}>{t('keep')}</Button></div>
          </>
        )}
      </>
    )
  }
  return (
    <OpenFinder value={start}>
      {open && <div className="stack g2 measure"><h1>{t('heading', { title })}</h1>{content()}</div>}
      {saved && !open && <Arrived><Msg title={t('saved')} /></Arrived>}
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
            <span className="w-s"><span className="skel" style={{ aspectRatio: '2/3', blockSize: 'auto' }} /></span>
            <div className="grow stack"><Skeleton widths={[60, 35, 45]} /></div>
          </li>
        ))}
      </ul>
      <div className="row"><Button look="sec" onClick={onCancel}>{t('common.cancel')}</Button></div>
    </>
  )
}

type Failure = NonNullable<ReturnType<typeof useSubmit>['failure']>
function SearchFailed({ failure, onRetry, back }: { failure: Failure; onRetry: () => void; back: ReactNode }) {
  const t = useTranslations()
  // Trying again would only fail again until some time has passed.
  if (failure.error === 'rate_limited') {
    return (
      <>
        <Arrived><Msg kind="wait" title={<b>{t('cover.tooManyTitle')}</b>}><p>{t('cover.tooManyBody')}</p></Msg></Arrived>
        <div className="row">{back}</div>
      </>
    )
  }
  return (
    <>
      <Arrived>
        {failure.error === 'covers_unavailable'
          ? <Msg kind="bad" title={<b>{t('cover.unavailableTitle')}</b>}><p>{t('cover.unavailableBody')}</p></Msg>
          : <FailureMsg failure={failure} title={t(failure.error === 'cover_exists' ? 'cover.alreadyChosen' : 'errors.generic')} />}
      </Arrived>
      <div className="row"><Button onClick={onRetry}>{t('common.retry')}</Button>{back}</div>
    </>
  )
}
