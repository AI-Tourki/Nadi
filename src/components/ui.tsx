import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { realCover } from '@/lib/covers'
import { avatarColor } from '@/lib/shapes'
import type { SectionView } from '@/lib/spoilers'
import { bookText, langOf, pick, type BookFacts } from '@/lib/text'
import type { Person } from '@/server/people'
import { CutOut, Patch, Poster, Scrap, type CutOutName } from './art'
import { CoverImage } from './cover-image'
import { Icon, type IconName } from './icon'

/** A name or title a person typed: isolated, so it cannot reorder the words around it. */
export function Name({ children }: { children: string }) {
  return <bdi lang={langOf(children)}>{children}</bdi>
}

/** Paragraphs a person typed. Line breaks are theirs; everything is plain text. */
type ProseProps = { children: string; className?: string; as?: 'p' | 'span' }
export function Prose({ children, className = '', as: Tag = 'p' }: ProseProps) {
  return <Tag className={`${className} whitespace-pre-line`} lang={langOf(children)} dir="auto">{children}</Tag>
}

/** A reader's own private words, and nothing else: handwriting is how NADI says that nobody else can see them. */
export function Hand({ className = '', ...prose }: ProseProps) {
  return <Prose className={`hand ${className}`} {...prose} />
}

/** Always left to right, and kept in one piece unless it is longer than the line. */
export function Address({ children }: { children: string }) {
  return <bdi dir="ltr" className="inline-block max-w-full">{children}</bdi>
}

/** The section something belongs to, or where the reader is. */
export function Here({ children }: { children: string }) {
  return <span className="here"><bdi>{children}</bdi></span>
}

export function Who({ audience }: { audience: 'you' | 'members' | 'public' }) {
  const t = useTranslations('common')
  const [icon, label] = ({
    you: ['lock', t('onlyYou')], members: ['people', t('membersOnly')], public: ['globe', t('publicToAll')],
  } satisfies Record<string, [IconName, string]>)[audience]
  return <span className="who"><Icon name={icon} />{label}</span>
}

/** `eye`: this page is showing something it normally would not, or showing it as someone else sees it. */
export function Msg({ kind = 'ok', title, children }: { kind?: 'ok' | 'bad' | 'wait' | 'eye'; title: ReactNode; children?: ReactNode }) {
  const icon = ({ ok: 'check', bad: 'alert', wait: 'clock', eye: 'eye' } as const)[kind]
  return (
    <div className={kind === 'ok' ? 'msg' : `msg ${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>
      <Icon name={icon} />
      <div><p>{title}</p>{children}</div>
    </div>
  )
}

type EmptyProps = { art: Exclude<CutOutName, 'many'>; title: string; body: string; children?: ReactNode; as?: 'h1' | 'h2' | 'h3' }
/** Nothing here yet, or nothing here at all. The cut-out says which before the words do. */
export function Empty({ art, title, body, children, as: Heading = 'h2' }: EmptyProps) {
  return (
    <div className={`empty ${art}`}>
      <span className="seat" aria-hidden="true">
        <Scrap seed={art.length * 71 + 3} w={340} h={300} color={art === 'tipped' ? 'lilac' : 'lime'} /><CutOut name={art} />
      </span>
      <div>
        <Heading className="big">{title}</Heading>
        <p className="lead">{body}</p>
        {children && <div className="row">{children}</div>}
      </div>
    </div>
  )
}

/** Lines of text that are on their way. */
export function Skeleton({ widths }: { widths: number[] }) {
  return <span className="bars" aria-hidden="true">{widths.map((w, i) => <i key={i} style={{ inlineSize: `${w}%` }} />)}</span>
}

type CoverProps = { book: BookFacts; described?: boolean; language?: string }
/** The published cover when there is one, over NADI's poster until it loads, else the poster. A club passes its language, so every member sees the same cover. */
export function Cover({ book, described = false, language }: CoverProps) {
  const t = useTranslations('common')
  const locale: Locale = useLocale()
  const { title, author } = bookText(book, locale)
  const real = realCover(book, language === 'ar' || language === 'en' ? language : locale)
  const poster = <Poster id={book.id} title={title} author={author} />
  if (!real) return <span className="cover" {...(described ? { role: 'img', 'aria-label': t('coverAlt', { title }) } : { 'aria-hidden': true })}>{poster}</span>
  const alt = described ? t(real.language === locale ? 'coverAlt' : 'coverAltOther', { title }) : ''
  return <CoverImage key={real.src} src={real.src} alt={alt} eager={described}>{poster}</CoverImage>
}

export function BookCard({ book, as: Heading = 'h3', note }: { book: BookFacts; as?: 'h2' | 'h3'; note?: string }) {
  const t = useTranslations('common')
  const { title, author } = bookText(book, useLocale())
  return (
    <li>
      <Link href={`/books/${book.id}`}>
        <Cover book={book} />
        <Heading><Name>{title}</Name></Heading>
        {author && <span>{t('by', { author })}</span>}
        {note && <span className="state">{note}</span>}
      </Link>
    </li>
  )
}

type Policies = { join_policy: string; start_policy: string; reply_policy: string }
/** "Anyone may request to join. Every member can reply." The same sentence before joining and while creating. */
export function useParticipation() {
  const t = useTranslations('participation')
  return (club: Policies) => {
    const start = club.start_policy === 'selected' ? 'Selected' : 'All'
    const reply = club.reply_policy === 'selected' ? 'Selected' : 'All'
    return `${t(club.join_policy === 'approval' ? 'joinApproval' : 'joinOpen')} ${t(`post${start}${reply}`)}`
  }
}

type ClubSummary = { id: string; name: string; language: string; join_policy: string; book: BookFacts; host?: Person | null }
export function ClubCard({ club, as: Heading = 'h3', withBook = true }: { club: ClubSummary; as?: 'h2' | 'h3'; withBook?: boolean }) {
  const t = useTranslations()
  const { title } = bookText(club.book, useLocale())
  const approval = club.join_policy === 'approval'
  return (
    <li className="club">
      <Patch clubId={club.id}><Cover book={club.book} language={club.language} /></Patch>
      <div>
        <Heading><Link href={`/clubs/${club.id}`}><Name>{club.name}</Name></Link></Heading>
        {withBook && <p>{t('club.readsBook', { title })}</p>}
        {club.host && <p className="note">{t('club.hostedBy', { host: club.host.name })}</p>}
        <p className="facts">
          <span><Icon name={approval ? 'user' : 'people'} />{t(approval ? 'participation.shortApproval' : 'participation.shortOpen')}</span>
          <span>{t(club.language === 'ar' ? 'language.discussionAr' : 'language.discussionEn')}</span>
        </p>
      </div>
    </li>
  )
}

export function Avatar({ name, url, large = false }: { name: string; url?: string | null; large?: boolean }) {
  return (
    <span className={large ? 'avatar xl' : 'avatar'} style={{ background: `var(--${avatarColor(name)})` }} aria-hidden="true">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : [...name.trim()][0]}
    </span>
  )
}

export function PersonLink({ person }: { person: Person }) {
  return <Link href={`/people/${person.id}`}><Name>{person.name}</Name></Link>
}

type WayProps = { total: number; from?: number; to: number; /** Named under the line's start and end. */ labels?: [string, string] }
/** The way through the book, one tick per section. What was read, `from` to `to`, is inked; the rest is still blank. Decorative. */
export function Way({ total, from = 0, to, labels }: WayProps) {
  if (total < 1) return null
  const [a, b] = [from, to].map((place) => Math.min(place / total, 1)) as [number, number]
  const set = (vars: Record<string, number>) => vars as React.CSSProperties
  // Past two dozen, ticks blur together; show the thirds and let the ink carry the position.
  const ticks = total > 24 ? 4 : total + 1
  return (
    <div className="way" aria-hidden="true" style={set({ '--a': a, '--b': b })}>
      <i className="done" />
      <span className="ticks">{Array.from({ length: ticks }, (_, i) => <i key={i} />)}</span>
      <b style={set({ '--at': b })} />
      {labels && (
        <>
          <b style={set({ '--at': a })} />
          <small style={set({ '--at': a })}><bdi>{labels[0]}</bdi></small>
          {/* The two would meet. The end needs its name least. */}
          {a < 0.4 && <small className="last">{labels[1]}</small>}
        </>
      )}
    </div>
  )
}

/** Prints a section in the interface language, or says that its name is hidden. */
export function useSectionName() {
  const t = useTranslations('section')
  const locale = useLocale()
  return (section: Pick<SectionView, 'position' | 'labelAr' | 'labelEn' | 'nameHidden'>) =>
    section.nameHidden ? t('hiddenName', { number: section.position }) : pick(locale, section.labelAr, section.labelEn)
}

export function BackLink({ href, children }: { href: string; children: string }) {
  return <p><Link className="link" href={href}><Icon name="back" flip /><Name>{children}</Name></Link></p>
}
