import { useEffect, useEffectEvent, useRef } from 'react'

/**
 * A page can be used before its scripts run: on a slow phone, or by a password manager. React keeps what the browser shows then, but
 * our state still holds the first value, so "This is required" would greet someone who had filled everything in.
 * `settle` runs once, when the scripts arrive, to make the two agree.
 */
export function useEarlyInput<E extends HTMLElement>(settle: (element: E) => void) {
  const ref = useRef<E>(null)
  const once = useEffectEvent(() => { if (ref.current) settle(ref.current) })
  useEffect(() => { once() }, [])
  return ref
}
