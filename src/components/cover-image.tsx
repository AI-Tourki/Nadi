'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Spinner } from './icon'

/** A picture that arrives sooner than this was at hand already: it appears at once. The waiting signs in nadi.css start after it too. */
const AT_HAND = 200

/**
 * Follows one picture: `unknown` until React has looked at it, then `loading`, `fading` in and `shown`, or `failed`
 * after one more try. While `unknown` the picture is not hidden, so it also shows when React is late or never comes.
 */
export function usePicture(src: string) {
  const [picture, setPicture] = useState<'unknown' | 'loading' | 'fading' | 'shown' | 'failed'>('unknown')
  const [retried, setRetried] = useState(false)
  const since = useRef(0)

  function fail() {
    if (retried) setPicture('failed')
    else setRetried(true)
  }
  // It may have loaded or failed before React was listening.
  function look(img: HTMLImageElement | null) {
    if (!img || picture !== 'unknown') return
    if (!img.complete) {
      since.current = performance.now()
      setPicture('loading')
    } else if (img.naturalWidth) setPicture('shown')
    else fail()
  }
  return {
    picture,
    waiting: picture !== 'shown' && picture !== 'failed',
    restart: () => { setRetried(false); setPicture('unknown') },
    img: {
      ref: look,
      // Its own address, because a missing cover's answer is cached for a minute and asking the same way would not ask at all.
      src: retried ? `${src}${src.includes('?') ? '&' : '?'}retry=1` : src,
      // React can report the arrival of a picture that `look` has already found complete. Only one that was awaited fades in.
      onLoad: () => setPicture(picture === 'loading' && performance.now() - since.current >= AT_HAND ? 'fading' : 'shown'),
      onError: fail,
      onTransitionEnd: () => setPicture('shown'),
    },
  }
}

/** NADI's poster (`children`) under a picture until it has arrived. The browser leaves it alone while it is off screen. */
export function Waiting({ still = false, children }: { still?: boolean; children: ReactNode }) {
  return <span className={still ? 'behind' : 'behind coming'} aria-hidden="true">{children}{!still && <Spinner />}</span>
}

/** A published cover in its 2:3 frame, over NADI's poster (`children`) until it has arrived. If it never does, the poster stays. */
export function CoverImage({ src, alt, eager = false, children }: { src: string; alt: string; eager?: boolean; children: ReactNode }) {
  const { picture, waiting, img } = usePicture(src)
  if (picture === 'failed') return <span className="cover" {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}>{children}</span>
  return (
    <span className={`cover real ${picture}`}>
      {waiting && <Waiting still={picture === 'fading'}>{children}</Waiting>}
      <img {...img} alt={alt} loading={eager ? 'eager' : 'lazy'} />
    </span>
  )
}
