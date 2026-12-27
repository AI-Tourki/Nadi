'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { bookText, langOf } from '@/lib/text'
import { createBook, findSimilarBooks } from '@/server/actions/books'
import type { similarBooks } from '@/server/books'
import { Button, Check, FailureMsg, Radios, TextArea, TextField } from '../form'
import { Cover, Name } from '../ui'
import { useClientId, useSubmit } from '../use-submit'

type Similar = Awaited<ReturnType<typeof similarBooks>>
const MAX_SECTIONS = 200

export function AddBookForm({ title }: { title: string }) {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const { submit, pending, failure } = useSubmit()
  const [clientId] = useClientId()
  const arabic = title !== '' && langOf(title) === 'ar'
  const [titleAr, setTitleAr] = useState(arabic ? title : '')
  const [titleEn, setTitleEn] = useState(arabic ? '' : title)
  const [authorAr, setAuthorAr] = useState('')
  const [authorEn, setAuthorEn] = useState('')
  const [division, setDivision] = useState<'chapters' | 'named' | 'unknown'>('chapters')
  const [chapters, setChapters] = useState('')
  const [names, setNames] = useState('')
  const [revealing, setRevealing] = useState(false)
  const [checked, setChecked] = useState(false)
  const [similar, setSimilar] = useState<Similar>([])

  const count = /^\d+$/.test(chapters.trim()) ? Number(chapters) : 0
  const lines = names.split('\n').map((line) => line.trim()).filter(Boolean)
  const errors = {
    title: !titleAr.trim() && !titleEn.trim() ? t('validation.titleRequired') : null,
    chapters: division === 'chapters' && (count < 1 || count > MAX_SECTIONS) ? t('validation.numberRange', { min: 1, max: MAX_SECTIONS }) : null,
    names: division === 'named' && !lines.length ? t('validation.required')
      : lines.length > MAX_SECTIONS ? t('validation.numberRange', { min: 1, max: MAX_SECTIONS }) : null,
  }
  function sections() {
    // Both languages, so a chapter reads properly in either interface.
    if (division === 'chapters') return Array.from({ length: count }, (_, i) => ({ labelAr: `الفصل ${i + 1}`, labelEn: `Chapter ${i + 1}` }))
    if (division === 'named') return lines.map((line) => ({ [langOf(line) === 'ar' ? 'labelAr' : 'labelEn']: line.slice(0, 120), revealsPlot: revealing }))
    return []
  }
  function add() {
    submit(() => createBook({ clientId, titleAr, titleEn, authorAr, authorEn, sections: sections() }), ({ bookId }) => router.push(`/books/${bookId}`))
  }
  function review() {
    setChecked(true)
    if (Object.values(errors).some(Boolean)) return
    submit(() => findSimilarBooks({ titleAr, titleEn }), (books) => {
      setSimilar(books)
      if (!books.length) add()
    })
  }
  return (
    <>
      <FailureMsg failure={failure} title={t('addBook.error')} />
      {similar.length > 0 && (
        <div className="panel sheet stack" role="status">
          <h2>{t('addBook.similarTitle')}</h2>
          <p>{t('addBook.similarBody')}</p>
          <ul className="rows">
            {similar.map((book) => {
              const text = bookText(book, locale)
              return (
                <li key={book.id} className="row" style={{ flexWrap: 'nowrap', alignItems: 'start' }}>
                  <span className="w-thumb"><Cover book={book} small /></span>
                  <div className="stack g05 grow">
                    <p className="read"><b><Name>{text.title}</Name></b> {text.otherTitle && <Name>{text.otherTitle}</Name>}</p>
                    {text.author && <p className="note soft">{t('common.by', { author: text.author })}</p>}
                    <Link className="btn small" href={`/books/${book.id}`}>{t('addBook.useThis')}</Link>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="row"><Button look="sec" pending={pending} pendingLabel={t('addBook.submitting')} onClick={add}>{t('addBook.different')}</Button></div>
        </div>
      )}
      {/* Changing a title withdraws the comparison: it was about the old one. */}
      <form className="stack g2" noValidate onSubmit={(e) => { e.preventDefault(); review() }}>
        <TextField label={t('addBook.titleAr')} value={titleAr} onValue={(v) => { setTitleAr(v); setSimilar([]) }} maxLength={200} error={checked && errors.title} />
        <TextField label={t('addBook.titleEn')} value={titleEn} onValue={(v) => { setTitleEn(v); setSimilar([]) }} maxLength={200} />
        <TextField label={t('addBook.authorAr')} optional value={authorAr} onValue={setAuthorAr} maxLength={200} />
        <TextField label={t('addBook.authorEn')} optional value={authorEn} onValue={setAuthorEn} maxLength={200} />
        <Radios legend={t('addBook.sectionsLegend')} value={division} onValue={setDivision} options={[
          { value: 'chapters', label: t('addBook.sectionsChapters') }, { value: 'named', label: t('addBook.sectionsNamed') }, { value: 'unknown', label: t('addBook.sectionsUnknown') },
        ]} />
        {division === 'chapters' && (
          <TextField label={t('addBook.chapterCount')} inputMode="numeric" dir="ltr" value={chapters} onValue={setChapters} maxLength={3} error={checked && errors.chapters} />
        )}
        {division === 'named' && (
          <div>
            <TextArea label={t('addBook.sectionNames')} rows={5} value={names} onValue={setNames} error={checked && errors.names} />
            <Check label={t('section.mayReveal')} checked={revealing} onChange={(e) => setRevealing(e.target.checked)} />
          </div>
        )}
        <div className="row">
          <Button type="submit" pending={pending} pendingLabel={t('addBook.submitting')}>{t('addBook.submit')}</Button>
          <Link className="btn sec" href="/discover">{t('common.cancel')}</Link>
        </div>
      </form>
    </>
  )
}
