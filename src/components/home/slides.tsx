'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Icon } from '../icon'

const STAY = 7000
const CALM = '(prefers-reduced-motion: reduce)'
const watchCalm = (changed: () => void) => {
  const query = matchMedia(CALM)
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}

type Props = { slides: { name: string; body: ReactNode }[] }
/** Slides that move the way the page reads: towards the left in Arabic, towards the right in English. */
export function Slides({ slides }: Props) {
  const t = useTranslations('home')
  const track = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false)
  const calm = useSyncExternalStore(watchCalm, () => matchMedia(CALM).matches, () => true)
  const moving = playing && !held && !calm

  const show = (index: number) => {
    const box = track.current
    if (!box) return
    // Browsers count a right-to-left scroller down from zero.
    const way = getComputedStyle(box).direction === 'rtl' ? -1 : 1
    box.scrollTo({ left: way * index * box.clientWidth, behavior: matchMedia(CALM).matches ? 'instant' : 'smooth' })
  }
  const choose = (index: number) => { setPlaying(false); show(index) }

  useEffect(() => {
    if (!moving) return
    const timer = setInterval(() => {
      const box = track.current?.getBoundingClientRect()
      // Nobody is looking, so nothing should be missed.
      if (!box || document.hidden || box.top > innerHeight * 0.6 || box.bottom < innerHeight * 0.4) return
      show((at + 1) % slides.length)
    }, STAY)
    return () => clearInterval(timer)
  }, [moving, at, slides.length])

  return (
    <section className="room how" aria-label={t('slides')}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHeld(true) }} onPointerLeave={() => setHeld(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setHeld(true) }} onBlur={() => setHeld(false)}>
      <div className="slides" ref={track} onPointerDown={(e) => { if (e.pointerType !== 'mouse') setPlaying(false) }}
        onScroll={(e) => setAt(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}>
        {slides.map(({ name, body }) => <div className="wrap" role="group" aria-label={name} key={name}>{body}</div>)}
      </div>
      <div className="wrap steer">
        <div className="names">
          {slides.map(({ name }, i) => <button type="button" key={name} aria-current={i === at || undefined} onClick={() => choose(i)}>{name}</button>)}
        </div>
        <div className="arrows">
          {!calm && <button type="button" aria-label={t(playing ? 'pause' : 'play')} onClick={() => setPlaying(!playing)}><Icon name={playing ? 'pause' : 'play'} /></button>}
          <button type="button" aria-label={t('previous')} onClick={() => choose((at || slides.length) - 1)}><Icon name="back" flip /></button>
          <button type="button" aria-label={t('next')} onClick={() => choose((at + 1) % slides.length)}><Icon name="forward" flip /></button>
        </div>
      </div>
    </section>
  )
}
