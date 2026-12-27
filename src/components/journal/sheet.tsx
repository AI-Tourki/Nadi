import type { ReactNode } from 'react'

type Props = { first: ReactNode; second: ReactNode; look: string; /** Written on the tape over the seam. */ tape?: string }
/** Two halves of one torn sheet: `apart` until the second is written, `joined` once it is. */
export function Sheet({ first, second, look, tape }: Props) {
  return (
    <div className={`sheet ${look}`}>
      <div className="half one">{first}</div>
      <div className="half two">{tape && <p className="tape"><span>{tape}</span></p>}{second}</div>
    </div>
  )
}
