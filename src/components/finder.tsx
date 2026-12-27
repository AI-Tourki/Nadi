import { useLocale, useTranslations } from 'next-intl'
import { getPathname } from '@/i18n/navigation'
import { Icon } from './icon'

/** A plain GET form: works before JavaScript loads, and the search can be linked to. `quiet` where another button is the main one. */
export function Finder({ query = '', tab, quiet = false }: { query?: string; tab?: 'clubs'; quiet?: boolean }) {
  const t = useTranslations('home')
  return (
    <form className="find" role="search" action={getPathname({ href: '/discover', locale: useLocale() })}>
      <label htmlFor="q">{t('searchLabel')}</label>
      <div>
        <input id="q" name="q" type="search" dir="auto" defaultValue={query} key={query} maxLength={200} placeholder={t('searchPlaceholder')} />
        {tab && <input type="hidden" name="tab" value={tab} />}
        <button className={quiet ? 'btn sec' : 'btn'} type="submit"><Icon name="search" /><span>{t('searchButton')}</span></button>
      </div>
    </form>
  )
}
