import type { Metadata } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { IBM_Plex_Sans_Arabic, Markazi_Text } from 'next/font/google'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import { env } from '@/lib/env'
import '../globals.css'

const markazi = Markazi_Text({ subsets: ['arabic', 'latin'], variable: '--font-markazi' })
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600'], variable: '--font-plex' })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')
  return { metadataBase: new URL(env.siteUrl), title: t('siteTitle'), description: t('siteDescription') }
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${markazi.variable} ${plex.variable}`}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
