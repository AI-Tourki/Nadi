import { getLocale, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { env } from '@/lib/env'
import { legalText, type LegalPage } from '@/legal'
import { Msg } from './ui'

/** **bold**, an email address, and [what is still to be filled in]. */
function Inline({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('[')) return <mark key={i}>{part}</mark>
    if (i % 2) return <a key={i} href={`mailto:${part}`} dir="ltr">{part}</a>
    return part
  })
}

export async function Legal({ page }: { page: LegalPage }) {
  const [t, locale] = await Promise.all([getTranslations('legal'), getLocale()])
  const { draft, blocks } = legalText(page, locale, env.rightsContact)
  return (
    <article className="wrap pad legal">
      {draft && <Msg kind="wait" title={t('draftTitle')}><p className="plain">{t('draftBody')}</p></Msg>}
      {blocks.map((b, i) => {
        if (b.kind === 'title') return <h1 key={i} className="quiet">{b.text}</h1>
        if (b.kind === 'heading') return <h2 key={i}>{b.text}</h2>
        if (b.kind === 'list') return <ul key={i}>{b.items.map((item) => <li key={item}><Inline text={item} /></li>)}</ul>
        if (b.kind === 'table') return (
          <table key={i}>
            <thead><tr>{b.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{b.rows.map((row) => <tr key={row[0]}>{row.map((cell, c) => <td key={c}><Inline text={cell} /></td>)}</tr>)}</tbody>
          </table>
        )
        return <p key={i}><Inline text={b.text} /></p>
      })}
      <p><Link className="link" href={page === 'privacy' ? '/terms' : '/privacy'}>{t(page === 'privacy' ? 'terms' : 'privacy')}</Link></p>
    </article>
  )
}
