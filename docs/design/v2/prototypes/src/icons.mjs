// NADI's mark: the letter ن, drawn for NADI and not taken from a font. Its sides sit on even lines of a 32 grid, so they stay sharp at 16px.
import { C } from './shapes.mjs'

const bowl = 'M4 15.500L10 14V17C10 20.300 12.500 22 16 22C19.500 22 22 20.300 22 17V12.500L28 11V17C28 24 23.200 28 16 28C8.800 28 4 24 4 17Z'
const dot = 'M16 3L21.500 8.500L16 14L10.500 8.500Z'
const svg = (box, body, label = 'NADI') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="${label}"><title>${label}</title>${body}</svg>\n`

/** Tab icon. The blue tile and white letter carry it on any tab; the lime dot is a bonus. */
export const favicon = svg('0 0 32 32', `<rect width="32" height="32" rx="7" fill="${C.blue}"/><path fill="#fff" d="${bowl}"/><path fill="${C.lime}" d="${dot}"/>`)
/** Home screen icon. Square and full, because iOS rounds the corners itself. */
export const touch = svg('0 0 32 32', `<rect width="32" height="32" fill="${C.blue}"/><g transform="translate(3.700 3) scale(.77)"><path fill="#fff" d="${bowl}"/><path fill="${C.lime}" d="${dot}"/></g>`)
/** Small mark for light surfaces: ink over a swipe of the marker, like the wordmark. */
export const mark = svg('0 0 32 32', `<path fill="${C.lime}" d="M1.200 15.200C8 14.300 14 15.600 20 14.700S28 15 31 14.500L30.200 18L31.600 20.500L30 24.400C22 25.300 16 24.200 10 25S4 24.800 1.400 25.200L.6 21L1.800 18.600Z"/><path fill="${C.ink}" d="${bowl}"/><path fill="${C.ink}" d="${dot}"/>`)
