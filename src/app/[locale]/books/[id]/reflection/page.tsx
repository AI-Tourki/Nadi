import type { Metadata } from 'next'
import { getFormatter, getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { ChooseThought } from '@/components/journal/choose-thought'
import { ReflectionForm } from '@/components/journal/reflection-form'
import { Cover, Msg, Prose, ReadingLine } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam, one } from '@/lib/params'
import { bookText, pick } from '@/lib/text'
import { getReflection } from '@/server/journal'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('reflection'))('pageTitle') }
}

const small = { font: '600 1rem/1.5 var(--font-ui)' }
const days = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000))

export default async function ReflectionPage({ params, searchParams }: PageProps<'/[locale]/books/[id]/reflection'>) {
  const id = idParam((await params).id)
  const { db } = await requireUser(`/books/${id}/reflection`)
  const [t, locale, format, query] = await Promise.all([getTranslations('reflection'), getLocale(), getFormatter(), searchParams])
  const editing = one(query.edit) !== undefined
  const page = await getReflection(db, id, one(query.thought))
  // Nothing to look back on yet: the book page is where finishing starts.
  if (page?.shelf.status !== 'finished') redirect(`/${locale}/books/${id}`)
  const { shelf, thoughts, reflection, original } = page
  const { title } = bookText(shelf.book, locale)
  const total = Math.max(1, ...shelf.book.book_sections.map((s) => s.position))
  const written = (date: string) => t('writtenOn', { date: format.dateTime(new Date(date), { dateStyle: 'long' }) })
  const writing = !reflection || editing

  return (
    <div className="wrap page stack g2">
      <header className="row" style={{ flexWrap: 'nowrap', gap: '1rem' }}>
        <span className="w-thumb"><Cover book={shelf.book} small /></span>
        <div className="grow"><p className="soft">{t('pageTitle')}</p><h1 style={{ fontSize: 'var(--text-title)' }}>{t('finishedLine', { title })}</h1></div>
      </header>
      {one(query.saved) && reflection && !editing && <Msg title={t('saved')} />}
      <div className="spread">
        <ReadingLine total={total} at={original ? [original.section_position ?? 0, total] : [total]} />
        {original ? (
          <article className="leaf then" aria-labelledby="then">
            <h2 id="then" style={small}>{t('then', { section: pick(locale, original.section_label_ar, original.section_label_en) })}</h2>
            <Prose className="thought">{original.body}</Prose>
            <div className="meta stack g05 note">
              <p>{written(original.created_at)}</p>
              {reflection ? <p>{t('originalKept')}</p>
                : thoughts.length > 1 && <ChooseThought bookId={id} thoughts={thoughts} currentId={original.id} />}
            </div>
          </article>
        ) : (
          <div className="leaf then"><p className={reflection?.original_deleted ? undefined : 'thought'}>{t(reflection?.original_deleted ? 'originalDeleted' : 'none')}</p></div>
        )}
        {original && reflection && !editing && <p className="gap-label">{t('between', { count: days(original.created_at, reflection.created_at) })}</p>}
        {writing ? (
          <ReflectionForm bookId={id} shelfEntryId={shelf.id} originalId={original?.id ?? null} hasOriginal={original !== null} initial={reflection?.body ?? ''} />
        ) : (
          <article className="leaf now" aria-labelledby="now">
            <h2 id="now" style={small}>{t('now')}</h2>
            <Prose className="thought">{reflection.body}</Prose>
            <div className="meta stack g05 note">
              <p>{written(reflection.created_at)}</p>
              <Link className="link" href={`/books/${id}/reflection?edit=1`}>{t('edit')}</Link>
            </div>
          </article>
        )}
      </div>
      {!writing && (
        <div className="row">
          <Link className="link" href={`/books/${id}`}>{t('backToBook')}</Link>
          <Link className="link" href={`/journal/${reflection.id}/share`}>{t('shareReflection')}</Link>
        </div>
      )}
    </div>
  )
}
