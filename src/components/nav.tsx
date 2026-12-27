'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, usePathname } from '@/i18n/navigation'
import { Icon } from './icon'

const items = [
  { key: 'home', icon: 'home' }, { key: 'discover', icon: 'search' }, { key: 'activity', icon: 'bell' }, { key: 'profile', icon: 'user' },
] as const

/** The same four places in the header on wide screens and in the bottom bar on phones. */
export function MainNav({ userId, unread, bar = false }: { userId: string | null; unread: number; bar?: boolean }) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const hrefs = { home: '/', discover: '/discover', activity: '/activity', profile: `/people/${userId}` }
  const current = pathname === '/' || pathname.startsWith('/journal') ? 'home'
    : pathname === hrefs.profile || pathname.startsWith('/settings') ? 'profile'
    : pathname === '/activity' ? 'activity'
    : /^\/(discover|books|clubs)(\/|$)/.test(pathname) ? 'discover' : null
  return (
    <nav aria-label={t('label')} className={bar ? 'tabs' : undefined}>
      {items.filter((i) => userId || i.key === 'discover').map(({ key, icon }) => {
        const dot = key === 'activity' && unread > 0
        return (
          <Link key={key} href={hrefs[key]} aria-current={key === current ? 'page' : undefined}>
            {bar && <span className={dot ? 'dot' : undefined}><Icon name={icon} /></span>}
            <span className={dot && !bar ? 'dot' : undefined}>{t(key)}</span>
            {dot && <span className="vh">{t('unread', { count: unread })}</span>}
          </Link>
        )
      })}
    </nav>
  )
}

/** The page the reader is on, in the other language. */
export function LanguageLink() {
  const t = useTranslations('language')
  const other = useLocale() === 'ar' ? 'en' : 'ar'
  const query = Object.fromEntries(useSearchParams())
  return <Link className="lang" href={{ pathname: usePathname(), query }} locale={other} lang={other} hrefLang={other}>{t('switchTo')}</Link>
}

/** Sends people back to where they were after signing in. */
export function SignInLink({ className = 'link', children }: { className?: string; children: React.ReactNode }) {
  const locale = useLocale()
  const pathname = usePathname()
  const query = useSearchParams().toString()
  const authPage = /^\/(sign-in|sign-up|forgot-password|new-password|link-expired|account-deleted)/.test(pathname)
  const next = `/${locale}${pathname === '/' ? '' : pathname}${query ? `?${query}` : ''}`
  return <Link className={className} href={authPage ? '/sign-in' : { pathname: '/sign-in', query: { next } }}>{children}</Link>
}
