import type { Metadata } from 'next'
import { getFormatter, getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { Sparks } from '@/components/art'
import { ChooseThought } from '@/components/journal/choose-thought'
import { ReflectionForm } from '@/components/journal/reflection-form'
import { Sheet } from '@/components/journal/sheet'
import { marked } from '@/components/marker'
import { Cover, Hand, Msg, Way, Who } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { idParam, one } from '@/lib/params'
import { bookText, pick } from '@/lib/text'
import { getReflection } from '@/server/journal'
import { requireUser } from '@/server/require-user'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('reflection'))('pageTitle') }
}

const days = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000))

export default async function ReflectionPage({ params, searchParams }: PageProps<'/[locale]/books/[id]/reflection'>) {
  const id = idParam((await params).id)
  const { db } = await requireUser(`/books/${id}/reflection`)
  const [t, tSection, locale, format, query] = await Promise.all([getTranslations('reflection'), getTranslations('section'), getLocale(), getFormatter(), searchParams])
  const editing = one(query.edit) !== undefined
  const page = await getReflection(db, id, one(query.thought))
  // Nothing to look back on yet: the book page is where finishing starts.
  if (page?.shelf.status !== 'finished') redirect(`/${locale}/books/${id}`)
  const { shelf, thoughts, reflection, original } = page
  const { title } = bookText(shelf.book, locale)
  const total = Math.max(1, ...shelf.book.book_sections.map((s) => s.position))
  const written = (date: string) => t('writtenOn', { date: format.dateTime(new Date(date), { dateStyle: 'long' }) })
  const writing = !reflection || editing
  const justSaved = one(query.saved) !== undefined && !writing

  // Both halves are set at the size the longer one needs, so neither thought outranks the other.
  const size = [original?.body ?? '', writing ? '' : reflection.body].some((body) => body.length > 160) ? 'long' : 'thought'
  const from = original && (original.section_position ?? 0)
  const originalAt = original ? pick(locale, original.section_label_ar, original.section_label_en) : ''

  return (
    <div className="room">
      <div className="wrap">
        <header className="done">
          <span className="w"><Cover book={shelf.book} /></span>
          <div><p>{t('pageTitle')}</p><h1>{t.rich('finishedLine', { title, ...marked })}</h1></div>
          {!writing && <Sparks />}
        </header>
        {from !== null && <Way total={total} from={from} to={total} labels={[originalAt, tSection('end')]} />}
        {justSaved && <Msg title={t('saved')} />}
        <Sheet look={`${writing && !editing ? 'apart' : 'joined'}${original ? '' : ' blank'}${justSaved ? ' arrive' : ''}`}
          tape={original && !writing ? t('between', { count: days(original.created_at, reflection.created_at) }) : undefined}
          first={original ? (
            <article aria-labelledby="then">
              <div className="tag-row"><h2 id="then">{t('then', { section: originalAt })}</h2><Who audience="you" /></div>
              <Hand className={size}>{original.body}</Hand>
              <footer className="note">
                <p>{written(original.created_at)}</p>
                {reflection ? <p>{t('originalKept')}</p>
                  : thoughts.length > 1 && <ChooseThought bookId={id} thoughts={thoughts} currentId={original.id} />}
              </footer>
            </article>
          ) : <p className="lead">{t(reflection?.original_deleted ? 'originalDeleted' : 'none')}</p>}
          second={writing ? (
            <ReflectionForm bookId={id} shelfEntryId={shelf.id} originalId={original?.id ?? null} hasOriginal={original !== null} initial={reflection?.body ?? ''} />
          ) : (
            <article aria-labelledby="now">
              <div className="tag-row"><h2 id="now">{t('now')}</h2><Who audience="you" /></div>
              <Hand className={size}>{reflection.body}</Hand>
              <footer className="note">
                <p>{written(reflection.created_at)}</p>
                <Link className="link" href={`/books/${id}/reflection?edit=1`}>{t('edit')}</Link>
              </footer>
            </article>
          )} />
        {!writing && (
          <div className="row foot">
            <Link className="link" href={`/books/${id}`}>{t('backToBook')}</Link>
            <Link className="link" href={`/journal/${reflection.id}/share`}>{t('shareReflection')}</Link>
          </div>
        )}
      </div>
    </div>
  )
}
