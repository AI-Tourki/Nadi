'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { bookText, langOf } from '@/lib/text'
import { createBook, findSimilarBooks } from '@/server/actions/books'
import type { similarBooks } from '@/server/books'
import { Button, FailureMsg, TextField } from '../form'
import { Cover, Name } from '../ui'
import { useClientId, useSubmit } from '../use-submit'
import { SectionsFields, useSectionsDraft } from './sections-fields'

type Similar = Awaited<ReturnType<typeof similarBooks>>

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
  const division = useSectionsDraft()
  const [checked, setChecked] = useState(false)
  const [similar, setSimilar] = useState<Similar>([])

  const titleError = !titleAr.trim() && !titleEn.trim() ? t('validation.titleRequired') : null
  function add() {
    submit(() => createBook({ clientId, titleAr, titleEn, authorAr, authorEn, sections: division.sections() }), ({ bookId }) => router.push(`/books/${bookId}`))
  }
  function review() {
    setChecked(true)
    if (titleError || division.error) return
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
        <TextField label={t('addBook.titleAr')} value={titleAr} onValue={(v) => { setTitleAr(v); setSimilar([]) }} maxLength={200} error={checked && titleError} />
        <TextField label={t('addBook.titleEn')} value={titleEn} onValue={(v) => { setTitleEn(v); setSimilar([]) }} maxLength={200} />
        <TextField label={t('addBook.authorAr')} optional value={authorAr} onValue={setAuthorAr} maxLength={200} />
        <TextField label={t('addBook.authorEn')} optional value={authorEn} onValue={setAuthorEn} maxLength={200} />
        <SectionsFields draft={division} checked={checked} mayBeUnknown />
        <div className="row">
          <Button type="submit" pending={pending} pendingLabel={t('addBook.submitting')}>{t('addBook.submit')}</Button>
          <Link className="btn sec" href="/discover">{t('common.cancel')}</Link>
        </div>
      </form>
    </>
  )
}
