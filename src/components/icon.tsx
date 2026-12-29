const paths = {
  lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3.2 2.6 3.5 5.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.5 3.6-7 8-7s7.4 2.5 8 7"/>',
  check: '<path d="M5 13l4.5 4.5L19 7"/>',
  alert: '<path d="M12 4l9 16H3zM12 10v4.5M12 17.2v.1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M8 4h8l-1.5 6 3 4h-11l3-4zM12 14v6"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  eye: '<path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  forward: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  open: '<path d="M6 9l6 6 6-6"/>',
  pen: '<path d="M4 20l1-5L16.5 3.5l4 4L9 19zM14 6l4 4"/>',
  shut: '<path d="M2.5 9c2.5 3.8 5.7 5.7 9.5 5.7S19 12.8 21.5 9M12 14.7V18.5M6.7 13.4L5 16.8M17.3 13.4L19 16.8"/>',
} as const
export type IconName = keyof typeof paths

export function Icon({ name, flip = false }: { name: IconName; flip?: boolean }) {
  // The markup is the constant above, never anything a person typed.
  return <svg className={flip ? 'i flip' : 'i'} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: paths[name] }} />
}

/** Turns; for people who asked for less motion it is a still clock instead. */
export function Spinner() {
  return <span className="spin"><i className="turn" /><Icon name="clock" /></span>
}
