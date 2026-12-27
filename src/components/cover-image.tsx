'use client'

import { useState, type ReactNode } from 'react'

/** A published cover in its 2:3 frame. If the picture does not load, `children`, the cloth cover, takes the same place. */
export function CoverImage({ src, alt, eager = false, children }: { src: string; alt: string; eager?: boolean; children: ReactNode }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (failed === src) return children
  // A picture can fail before React is listening, so look once at what already happened.
  const check = (img: HTMLImageElement | null) => { if (img?.complete && !img.naturalWidth) setFailed(src) }
  return (
    <span className="cover real">
      <img ref={check} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(src)} />
    </span>
  )
}
