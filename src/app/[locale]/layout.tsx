import type { Metadata, Viewport } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { IBM_Plex_Sans_Arabic, Markazi_Text } from 'next/font/google'
import { notFound } from 'next/navigation'
import { LanguageLink, MainNav, SignInLink } from '@/components/nav'
import { Avatar } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { env } from '@/lib/env'
import { createClient, currentProfile } from '@/lib/supabase/server'
import { countUnread } from '@/server/activity'
import '../globals.css'

const markazi = Markazi_Text({ subsets: ['arabic', 'latin'], variable: '--font-markazi' })
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600'], variable: '--font-plex' })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t('siteTitle'), template: t('pageTitle', { page: '%s' }) },
    description: t('siteDescription'),
    icons: { icon: '/art/favicon.svg' },
  }
}

export const viewport: Viewport = { themeColor: '#f8f3e6' }

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const [t, db, me] = await Promise.all([getTranslations(), createClient(), currentProfile()])
  const unread = me ? await countUnread(db, me.id) : 0

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${markazi.variable} ${plex.variable}`}>
      <body>
        {/* Nothing would ever tell these that the picture has arrived. */}
        <noscript><style>{'.arriving::after,.spin{display:none}'}</style></noscript>
        <NextIntlClientProvider>
          <a className="skip" href="#main">{t('common.skipToContent')}</a>
          <header className="top">
            <div className="wrap">
              <Link className="logo" href="/" aria-label={t('nav.homeLink')}><img src={`/art/wordmark-${locale}.svg`} alt="" /></Link>
              <MainNav userId={me && me.id} unread={unread} />
              <div className="end">
                <LanguageLink />
                {me
                  ? <Link className="lang" href="/settings/profile" aria-label={t('nav.settings')}><Avatar name={me.name} url={me.avatarUrl} /></Link>
                  : <SignInLink>{t('nav.signIn')}</SignInLink>}
              </div>
            </div>
          </header>
          <main id="main" tabIndex={-1} className={me ? 'has-tabs' : undefined}>{children}</main>
          {me && <MainNav bar userId={me.id} unread={unread} />}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
