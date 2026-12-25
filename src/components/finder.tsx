import { useTranslations } from 'next-intl'
import { getPathname } from '@/i18n/navigation'
import { useLocale } from 'next-intl'
import { Icon } from './icon'

/** A plain GET form: works before JavaScript loads, and the search can be linked to. */
export function Finder({ query = '', tab, children }: { query?: string; tab?: 'clubs'; children?: React.ReactNode }) {
  const t = useTranslations('home')
  return (
    <form className="finder" role="search" action={getPathname({ href: '/discover', locale: useLocale() })}>
      <label htmlFor="q" style={{ fontSize: '1.125rem' }}>{t('searchLabel')}</label>
      <div className="go">
        <input id="q" name="q" type="search" dir="auto" defaultValue={query} key={query} maxLength={200} placeholder={t('searchPlaceholder')} />
        {tab && <input type="hidden" name="tab" value={tab} />}
        <button className="btn" type="submit"><Icon name="search" />{t('searchButton')}</button>
      </div>
      {children}
    </form>
  )
}
