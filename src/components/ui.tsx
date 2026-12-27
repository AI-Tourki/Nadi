import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { realCover } from '@/lib/covers'
import type { SectionView } from '@/lib/spoilers'
import { bookText, coverNumber, langOf, pick, type BookFacts } from '@/lib/text'
import type { Person } from '@/server/people'
import { CoverImage } from './cover-image'
import { Icon, type IconName } from './icon'

/** A name or title a person typed: isolated, so it cannot reorder the words around it. */
export function Name({ children }: { children: string }) {
  return <bdi lang={langOf(children)}>{children}</bdi>
}

/** Paragraphs a person typed. Line breaks are theirs; everything is plain text. */
export function Prose({ children, className = 'read' }: { children: string; className?: string }) {
  return <p className={`${className} whitespace-pre-line`} lang={langOf(children)} dir="auto">{children}</p>
}

/** Always left to right, and kept in one piece unless it is longer than the line. */
export function Address({ children }: { children: string }) {
  return <bdi dir="ltr" className="inline-block max-w-full">{children}</bdi>
}

export function Who({ audience }: { audience: 'you' | 'members' | 'public' }) {
  const t = useTranslations('common')
  const [icon, label] = ({
    you: ['lock', t('onlyYou')], members: ['people', t('membersOnly')], public: ['globe', t('publicToAll')],
  } satisfies Record<string, [IconName, string]>)[audience]
  return <span className="who"><Icon name={icon} />{label}</span>
}

export function Msg({ kind = 'ok', title, children }: { kind?: 'ok' | 'bad' | 'wait'; title: ReactNode; children?: ReactNode }) {
  const icon = ({ ok: 'check', bad: 'alert', wait: 'clock' } as const)[kind]
  return (
    <div className={kind === 'ok' ? 'msg' : `msg ${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>
      <Icon name={icon} />
      <div className="grow stack g05"><p>{title}</p>{children}</div>
    </div>
  )
}

type Art = 'club-empty' | 'shelf-gap' | 'journal-empty' | 'door'
export function Empty({ art, title, body, children, as: Heading = 'h2' }: { art: Art; title: string; body: string; children?: ReactNode; as?: 'h1' | 'h2' | 'h3' }) {
  return (
    <div className="empty">
      <img src={`/art/${art}.svg`} alt="" />
      <div className="stack">
        <Heading>{title}</Heading>
        <p className="measure">{body}</p>
        {children && <div className="row">{children}</div>}
      </div>
    </div>
  )
}

export function Skeleton({ widths }: { widths: number[] }) {
  return widths.map((w, i) => <span key={i} className="skel" style={{ inlineSize: `${w}%` }} />)
}

type CoverProps = { book: BookFacts; small?: boolean; described?: boolean; language?: string }
/** The published cover when there is one, over its cloth cover until it loads, else the cloth one. A club passes its language, so every member sees the same cover. */
export function Cover({ book, small = false, described = false, language }: CoverProps) {
  const t = useTranslations('common')
  const locale: Locale = useLocale()
  const { title, author } = bookText(book, locale)
  const real = realCover(book, language === 'ar' || language === 'en' ? language : locale)
  const cloth = (
    <span className={small ? 'cover xs' : 'cover'} {...(described ? { role: 'img', 'aria-label': t('coverAlt', { title }) } : { 'aria-hidden': true })}>
      <img src={`/art/covers/cover-${coverNumber(book.id)}.svg`} alt="" />
      <span lang={langOf(title)} dir="auto">
        <span className="line-clamp-4">{title}</span>
        {author && <small className="line-clamp-2" lang={langOf(author)}>{author}</small>}
      </span>
    </span>
  )
  if (!real) return cloth
  const alt = described ? t(real.language === locale ? 'coverAlt' : 'coverAltOther', { title }) : ''
  return <CoverImage key={real.src} src={real.src} alt={alt} eager={described}>{cloth}</CoverImage>
}

export function BookCard({ book, as: Heading = 'h3', note }: { book: BookFacts; as?: 'h2' | 'h3'; note?: string }) {
  const t = useTranslations('common')
  const { title, author } = bookText(book, useLocale())
  return (
    <li>
      <Link href={`/books/${book.id}`}>
        <Cover book={book} />
        <Heading style={{ font: 'inherit' }}><b lang={langOf(title)}>{title}</b></Heading>
        {author && <span className="note soft">{t('by', { author })}</span>}
        {note && <span className="note">{note}</span>}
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
export function ClubRow({ club, as: Heading = 'h3', withBook = true }: { club: ClubSummary; as?: 'h2' | 'h3'; withBook?: boolean }) {
  const t = useTranslations()
  const { title } = bookText(club.book, useLocale())
  return (
    <li className="club-row">
      {withBook ? <span className="w-thumb"><Cover book={club.book} small language={club.language} /></span> : <Avatar name={club.name} />}
      <div className="stack g05">
        <Heading><Link href={`/clubs/${club.id}`}><Name>{club.name}</Name></Link></Heading>
        {withBook && <p>{t('club.readsBook', { title })}</p>}
        <ul className="facts">
          {club.host && <li>{t('club.hostedBy', { host: club.host.name })}</li>}
          <li>{t(club.language === 'ar' ? 'language.discussionAr' : 'language.discussionEn')}</li>
          <li>{t(club.join_policy === 'approval' ? 'participation.shortApproval' : 'participation.shortOpen')}</li>
        </ul>
      </div>
    </li>
  )
}

export function Avatar({ name, url, large = false }: { name: string; url?: string | null; large?: boolean }) {
  return (
    <span className={large ? 'avatar l' : 'avatar'} aria-hidden="true">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : [...name.trim()][0]}
    </span>
  )
}

export function PersonLink({ person }: { person: Person }) {
  return <Link className="t-link" style={{ fontWeight: 600 }} href={`/people/${person.id}`}><Name>{person.name}</Name></Link>
}

/** The reading order as a rule with one tick per section, and a ribbon at each place given. Decorative. */
export function ReadingLine({ total, at }: { total: number; at: number[] }) {
  if (total < 1) return null
  // Past two dozen, ticks blur together; show the thirds and let the ribbon carry the position.
  const ticks = total > 24 ? 4 : total + 1
  return (
    <div className="line" aria-hidden="true">
      <span className="ticks">{Array.from({ length: ticks }, (_, i) => <i key={i} />)}</span>
      {at.map((place, i) => (
        <span key={i} className={i ? 'rib late' : 'rib'} style={{ '--at': Math.min(place / total, 1) } as React.CSSProperties} />
      ))}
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
  return <p><Link className="link" style={{ color: 'inherit' }} href={href}><Icon name="back" flip /><Name>{children}</Name></Link></p>
}
