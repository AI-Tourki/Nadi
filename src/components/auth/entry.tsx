import type { ReactNode } from 'react'
import { CutOut, Scrap, Sparks } from '../art'

/** Every page about getting in: the form, and on a wide screen the book that is a door. */
export function EntryPage({ children }: { children: ReactNode }) {
  return (
    <div className="wrap pad entry-page">
      <div className="form-page">{children}</div>
      <div className="beside" aria-hidden="true">
        <span className="p"><Scrap seed={204} w={420} h={460} color="blue" /></span>
        <span className="q"><Scrap seed={88} w={260} h={240} color="lime" /></span>
        <CutOut name="door" />
        <Sparks lime />
      </div>
    </div>
  )
}
