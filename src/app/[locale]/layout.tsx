import type { Metadata, Viewport } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Rubik } from 'next/font/google'
import localFont from 'next/font/local'
import { notFound } from 'next/navigation'
import { ArtDefs } from '@/components/art'
import { Mark } from '@/components/marker'
import { LanguageLink, MainNav, SignInLink } from '@/components/nav'
import { Avatar } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { env } from '@/lib/env'
import { createClient, currentProfile } from '@/lib/supabase/server'
import { countUnread } from '@/server/activity'
import '../globals.css'

const rubik = Rubik({ subsets: ['arabic', 'latin'], variable: '--font-rubik' })
// Handwriting, for a reader's private words. Browsers fetch it only on pages that show some. Google's own Latin file is three times this size.
const handArabic = localFont({
  src: '../fonts/playpen-arabic.woff2', variable: '--font-hand-ar', weight: '100 800', preload: false, adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0600-06FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFC' }],
})
const handLatin = localFont({ src: '../fonts/playpen-latin.woff2', variable: '--font-hand-en', weight: '100 800', preload: false })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t('siteTitle'), template: t('pageTitle', { page: '%s' }) },
    description: t('siteDescription'),
    icons: { icon: '/art/favicon.svg', apple: '/apple-icon.png' },
  }
}

export const viewport: Viewport = { themeColor: '#fff8ee' }

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const [t, db, me] = await Promise.all([getTranslations(), createClient(), currentProfile()])
  const unread = me ? await countUnread(db, me.id) : 0

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${rubik.variable} ${handArabic.variable} ${handLatin.variable}`}>
      <body>
        {/* Nothing would ever tell these that the picture has arrived. */}
        <noscript><style>{'.coming>.spin{display:none}.coming>*{animation:none!important}'}</style></noscript>
        <ArtDefs />
        <NextIntlClientProvider>
          <a className="skip" href="#main">{t('common.skipToContent')}</a>
          <header className="top">
            <div className="wrap">
              <Link className="logo" href="/" aria-label={t('nav.homeLink')}><Mark look="swipe">{locale === 'ar' ? 'نادي' : 'NADI'}</Mark></Link>
              <MainNav userId={me && me.id} unread={unread} />
              <div className="end">
                <LanguageLink />
                {me
                  ? <Link className="me" href="/settings/profile" aria-label={t('nav.settings')}><Avatar name={me.name} url={me.avatarUrl} /></Link>
                  : <SignInLink className="btn small">{t('nav.signIn')}</SignInLink>}
              </div>
            </div>
          </header>
          <main id="main" tabIndex={-1}>{children}</main>
          <footer className={me ? 'foot has-tabs' : 'foot'}>
            <nav className="wrap" aria-label={t('legal.label')}><Link href="/privacy">{t('legal.privacy')}</Link><Link href="/terms">{t('legal.terms')}</Link></nav>
          </footer>
          {me && <MainNav bar userId={me.id} unread={unread} />}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
