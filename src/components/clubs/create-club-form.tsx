'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import type { SectionView } from '@/lib/spoilers'
import { bookText, langOf, type BookFacts } from '@/lib/text'
import { createClub } from '@/server/actions/clubs'
import { Button, Check, FailureMsg, LinkButton, Radios, SelectField, TextArea, TextField } from '../form'
import { Icon } from '../icon'
import { Cover, Msg, Name, useParticipation, useSectionName } from '../ui'
import { useClientId, useSubmit } from '../use-submit'
import { PolicyFields, type PolicyDraft } from './policy-fields'

type Stop = { key: string; label: string; from: SectionView | null }
type Props = { book: BookFacts | null; sections: SectionView[]; defaultLanguage: 'ar' | 'en'; search: string; found: BookFacts[] }

export function CreateClubForm({ book, sections, defaultLanguage, search, found }: Props) {
  const t = useTranslations()
  const router = useRouter()
  const describe = useParticipation()
  const nameOf = useSectionName()
  const { submit, pending, failure } = useSubmit()
  const [clientId, renewClientId] = useClientId()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState<string>(defaultLanguage)
  const [rules, setRules] = useState('')
  const [policies, setPolicies] = useState<PolicyDraft>({ joinPolicy: 'approval', startPolicy: 'members', replyPolicy: 'members' })
  // A book without a reading order leaves only one way to protect readers: the host's own stops.
  const [own, setOwn] = useState(sections.length === 0)
  const stopsOfBook = (): Stop[] => (sections.length
    ? sections.map((s) => ({ key: s.id, label: nameOf(s), from: s }))
    : [{ key: 'first', label: t('section.opening'), from: null }, { key: 'last', label: t('section.end'), from: null }])
  const [stops, setStops] = useState(stopsOfBook)
  const [revealing, setRevealing] = useState(false)
  // Everything typed stays when the book changes, except what describes the book itself. Without a book, while the host is
  // looking for one, the last book's stops wait in case they come back to it.
  const chosen = book && [book.id, ...sections.map((s) => s.id)].join()
  const [stopsFor, setStopsFor] = useState(chosen)
  if (chosen && chosen !== stopsFor) {
    setStopsFor(chosen)
    setOwn(sections.length === 0)
    setStops(stopsOfBook())
    setRevealing(false)
    renewClientId() // A club for another book is another club, even if the answer to the first attempt was lost.
  }
  const [checked, setChecked] = useState(false)

  const named = stops.filter((s) => s.label.trim())
  const errors = {
    book: !book && t('validation.bookRequired'),
    name: !name.trim() && t('validation.nameRequired'),
    rules: !rules.trim() && t('validation.rulesRequired'),
    sections: own && !named.length && t('validation.required'),
  }
  const problems = Object.values(errors).filter(Boolean).length
  function create() {
    setChecked(true)
    if (problems || !book) return
    submit(() => createClub({
      clientId, bookId: book.id, name, description, rules, language: language === 'ar' ? 'ar' : 'en', ...policies,
      sections: own ? named.map(({ label, from }) => {
        // An untouched section keeps the book's names, in both languages, and its link to the book; a renamed one is the host's own.
        const untouched = from && label === nameOf(from)
        return untouched
          ? { bookSectionId: from.id, revealsPlot: revealing }
          : { [langOf(label) === 'ar' ? 'labelAr' : 'labelEn']: label.trim(), bookSectionId: from?.id ?? null, revealsPlot: revealing }
      }) : null,
    }), ({ clubId }) => router.push(`/clubs/${clubId}/created`))
  }
  return (
    <>
      {checked && problems > 0 && <Msg kind="bad" title={t('validation.summary', { count: problems })} />}
      <FailureMsg failure={failure} title={t('createClub.error')} />
      {!book && <BookPicker search={search} found={found} error={checked && errors.book} />}
      <form className="cols b" noValidate onSubmit={(e) => { e.preventDefault(); create() }}>
        <div className="stack g2 min0">
          {book && <ChosenBook book={book} />}
          <TextField label={t('createClub.name')} help={t('createClub.nameHelp')} value={name} onValue={setName} maxLength={80} error={checked && errors.name} />
          <TextArea label={t('createClub.description')} optional rows={2} value={description} onValue={setDescription} maxLength={500} />
          <SelectField label={t('createClub.language')} help={t('createClub.languageHelp')} value={language} onValue={setLanguage}
            options={[{ value: 'ar', label: t('language.arName') }, { value: 'en', label: t('language.enName') }]} />
          <TextArea label={t('createClub.rules')} help={t('createClub.rulesHelp')} value={rules} onValue={setRules} maxLength={1000} error={checked && errors.rules} />
          <PolicyFields value={policies} onValue={setPolicies} />
          {book && (sections.length > 0 ? (
            <Radios legend={t('createClub.sections')} help={t('createClub.sectionsHelp')} value={own ? 'own' : 'book'} onValue={(v) => setOwn(v === 'own')}
              options={[{ value: 'book', label: t('createClub.sectionsUseBook') }, { value: 'own', label: t('createClub.sectionsOwn') }]} />
          ) : <div><p className="label">{t('createClub.sections')}</p><p className="help">{t('createClub.sectionsHelp')}</p></div>)}
          {book && own && (
            <div>
              <StopsEditor stops={stops} onStops={setStops} error={checked && errors.sections} />
              <Check label={t('section.mayReveal')} checked={revealing} onChange={(e) => setRevealing(e.target.checked)} />
            </div>
          )}
        </div>
        <aside className="stack">
          <div className="panel shared stack" style={{ position: 'sticky', insetBlockStart: '1rem' }}>
            <h2>{t('createClub.previewTitle')}</h2>
            <p>{describe({ join_policy: policies.joinPolicy, start_policy: policies.startPolicy, reply_policy: policies.replyPolicy })}</p>
            <Button type="submit" pending={pending} pendingLabel={t('createClub.submitting')}>{t('createClub.submit')}</Button>
          </div>
        </aside>
      </form>
    </>
  )
}

function ChosenBook({ book }: { book: BookFacts }) {
  const t = useTranslations()
  const { title } = bookText(book, useLocale())
  return (
    <div className="stack g05">
      <p className="label">{t('createClub.book')}</p>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <span className="w-thumb"><Cover book={book} small /></span>
        <p className="read grow"><Name>{title}</Name><br /><span className="note soft font-ui">{t('createClub.bookHelp')}</span></p>
        <Link className="link" href="/clubs/new">{t('common.change')}</Link>
      </div>
    </div>
  )
}

/** Comes before the rest: the book cannot change later, and its sections shape the form. */
function BookPicker({ search, found, error }: { search: string; found: BookFacts[]; error: string | false }) {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const [q, setQ] = useState(search)
  return (
    <form className="stack measure" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.replace({ pathname: '/clubs/new', query: { q: q.trim() } }) }}>
      <div className="row" style={{ alignItems: 'end' }}>
        <div className="grow" style={{ minInlineSize: '12rem' }}>
          <TextField label={t('createClub.bookChoose')} type="search" value={q} onValue={setQ} maxLength={200} placeholder={t('home.searchPlaceholder')} error={error} />
        </div>
        <button className="btn sec" type="submit"><Icon name="search" />{t('home.searchButton')}</button>
      </div>
      {found.length > 0 && (
        <ul className="rows">
          {found.map((book) => {
            const { title, author } = bookText(book, locale)
            return (
              <li key={book.id} className="row" style={{ flexWrap: 'nowrap' }}>
                <span className="w-thumb"><Cover book={book} small /></span>
                <p className="grow read"><Link className="t-link" href={{ pathname: '/clubs/new', query: { book: book.id } }}><Name>{title}</Name></Link>
                  {author && <><br /><span className="note soft font-ui">{t('common.by', { author })}</span></>}</p>
              </li>
            )
          })}
        </ul>
      )}
      {search && !found.length && (
        <p role="status">{t('discover.emptyTitle')}. <Link className="link" href={{ pathname: '/books/new', query: { title: search } }}>{t('discover.addMissing')}</Link></p>
      )}
    </form>
  )
}

function StopsEditor({ stops, onStops, error }: { stops: Stop[]; onStops: (stops: Stop[]) => void; error: string | false }) {
  const t = useTranslations('createClub')
  const id = useId()
  function move(from: number, to: number) {
    const next = [...stops]
    const [item] = next.splice(from, 1)
    if (item) onStops(next.toSpliced(to, 0, item))
  }
  return (
    <div className="stack g05">
      <ol className="rows">
        {stops.map((stop, i) => (
          <li key={stop.key} className="row" style={{ flexWrap: 'nowrap', paddingBlock: '.5rem', gap: '.25rem' }}>
            <span className="note" aria-hidden="true">{i + 1}</span>
            <div className="grow">
              <label className="vh" htmlFor={`${id}${stop.key}`}>{t('sectionName')} {i + 1}</label>
              <input id={`${id}${stop.key}`} type="text" dir="auto" placeholder=" " maxLength={120} value={stop.label}
                onChange={(e) => onStops(stops.map((s) => (s === stop ? { ...s, label: e.target.value } : s)))} />
            </div>
            {([['up', 'moveUp', i > 0, () => move(i, i - 1)], ['down', 'moveDown', i < stops.length - 1, () => move(i, i + 1)],
              ['x', 'removeSection', stops.length > 1, () => onStops(stops.filter((s) => s !== stop))]] as const).map(([icon, key, allowed, run]) => (
              <LinkButton key={key} aria-disabled={!allowed} style={{ minInlineSize: '44px', justifyContent: 'center', opacity: allowed ? 1 : 0.4 }}
                aria-label={t(key, { section: stop.label || String(i + 1) })} onClick={() => { if (allowed) run() }}><Icon name={icon} /></LinkButton>
            ))}
          </li>
        ))}
      </ol>
      {error && <p className="err"><Icon name="alert" />{error}</p>}
      {stops.length < 200 && <LinkButton onClick={() => onStops([...stops, { key: crypto.randomUUID(), label: '', from: null }])}>{t('sectionsAdd')}</LinkButton>}
    </div>
  )
}
