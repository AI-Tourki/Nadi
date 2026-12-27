import { clubScrap, poster, posterTitleSize, scrap } from '@/lib/shapes'
import { langOf } from '@/lib/text'

/** Paper grain and squared paper, which every scrap and poster on the page refers to. Rendered once, by the layout. */
export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <pattern id="grain" width="110" height="110" patternUnits="userSpaceOnUse"><image href="/art/grain.webp" width="110" height="110" /></pattern>
        <pattern id="squares" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M0 0H20V20H0Z" fill="var(--private)" /><path d="M20 0H0V20" fill="none" stroke="#c3b0f5" />
        </pattern>
      </defs>
    </svg>
  )
}

function Torn({ w, h, fibre, face, color }: { w: number; h: number; fibre: string; face: string; color: string }) {
  return (
    <svg className="scrap" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={fibre} fill="var(--sheet)" />
      {color === 'squares' ? <path d={face} fill="url(#squares)" /> : <><path d={face} fill={`var(--${color})`} /><path d={face} fill="url(#grain)" /></>}
    </svg>
  )
}

export function Scrap({ seed, w, h, color }: { seed: number; w: number; h: number; color: 'blue' | 'lime' | 'lilac' | 'squares' }) {
  return <Torn {...{ w, h, color }} {...scrap(seed, w, h)} />
}

/** A club's own scrap, behind the cover of its book (`children`). */
export function Patch({ clubId, large = false, children }: { clubId: string; large?: boolean; children: React.ReactNode }) {
  const { color, turn, fibre, face } = clubScrap(clubId)
  return (
    <span className={large ? 'patch lg' : 'patch'} style={{ '--turn': `${turn}deg` } as React.CSSProperties}>
      <Torn w={300} h={260} {...{ color, fibre, face }} />{children}
    </span>
  )
}

/** NADI's own cover: shapes and inks from the book's id, with its title. Without a title it has shapes only. */
export function Poster({ id, title = '', author = '' }: { id: string; title?: string; author?: string }) {
  const { paper, words, mirrored, shapes } = poster(id)
  return (
    <>
      <svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true" style={mirrored ? { scale: '-1 1' } : undefined}>
        <path d="M0 0H200V300H0Z" fill={`var(--${paper})`} />
        {shapes.map(({ ink, d }) => <path key={d} d={d} fill={`var(--${ink})`} />)}
        <path d="M0 0H200V300H0Z" fill="url(#grain)" />
      </svg>
      {title && (
        <span className="lettering" style={{ color: `var(--${words})`, '--fs': posterTitleSize(title) } as React.CSSProperties} lang={langOf(title)} dir="auto">
          <b className="line-clamp-6">{title}</b>
          {author && <small className="line-clamp-2" lang={langOf(author)}>{author}</small>}
        </span>
      )}
    </>
  )
}

/** Three quick strokes: in the main picture, and when a reflection has been saved. Nowhere else. */
export function Sparks({ lime = false }: { lime?: boolean }) {
  return (
    <svg className={lime ? 'sparks lime-ink' : 'sparks'} viewBox="0 0 90 90" aria-hidden="true">
      <path d="M13 60C11 47 9 33 9 17" /><path d="M34 63C43 49 52 37 63 25" /><path d="M46 77C58 72 70 68 84 66" />
    </svg>
  )
}

const cutOuts = { many: [1040, 814], one: [900, 800], gap: [820, 456], door: [680, 836], tipped: [620, 400], pencil: [640, 144] } as const
export type CutOutName = keyof typeof cutOuts
/** All but the main picture load lazily. Otherwise every page would fetch the one on its own unseen "not found" view. */
export function CutOut({ name }: { name: CutOutName }) {
  const [width, height] = cutOuts[name]
  return <img src={`/art/${name}.webp`} width={width} height={height} alt="" loading={name === 'many' ? 'eager' : 'lazy'} fetchPriority={name === 'many' ? 'high' : undefined} />
}
