import { getLocale, getTranslations } from 'next-intl/server'
import { bookText, langOf, type BookFacts } from '@/lib/text'
import { authorIntro } from '@/server/author'

const LICENCE = 'https://creativecommons.org/licenses/by-sa/4.0/'

/** Arrives after the page, and only when it is surely the right person. */
export async function AuthorIntro({ book }: { book: Omit<BookFacts, 'covers'> }) {
  const locale = await getLocale()
  const intro = await authorIntro(book, locale)
  if (!intro) return null
  const t = await getTranslations('author')
  const { author } = bookText(book, locale)
  return (
    <section className="author apart-line stack" aria-labelledby="author">
      <h2 id="author">{t.rich('title', { author, name: (words) => <span lang={langOf(author)}>{words}</span> })}</h2>
      <p lang={locale} dir="auto">{intro.text}</p>
      <p><a className="link" href={intro.url}>{t('link', { author })}</a></p>
      <p className="note">{t.rich('credit', { licence: (words) => <a className="link" href={LICENCE}><bdi lang="en">{words}</bdi></a> })}</p>
    </section>
  )
}
