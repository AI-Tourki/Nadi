import { depth, markedEnd } from '@/lib/shapes'

/** One stroke of the lime marker under a phrase. It wraps with its words and clears their tails. */
export function Mark({ children, look = 'under' }: { children: string; look?: 'under' | 'swipe' }) {
  // One letter is too narrow for a stroke to have two ends.
  if ([...children].length < 2) return children
  return <span className={`mk ${look} ${depth(children)}`}>{children}</span>
}

/** For `t.rich`: puts the marker on what a message has between <m> and </m>. */
export const marked = { m: (chunks: React.ReactNode) => <Mark>{[chunks].flat().join('')}</Mark> }

/** A page title in our own words, marked at its end, where the stroke has clear space under it. */
export function Title({ children }: { children: string }) {
  const [before, end] = markedEnd(children)
  return <h1>{before}<Mark>{end}</Mark></h1>
}
