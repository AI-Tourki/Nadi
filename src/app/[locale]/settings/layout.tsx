import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { SettingsNav } from '@/components/settings/nav'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('settings'))('title') }
}

export default async function SettingsLayout({ children }: LayoutProps<'/[locale]/settings'>) {
  const t = await getTranslations('settings')
  return (
    <div className="wrap pad desk settings">
      <h1 className="quiet">{t('title')}</h1>
      <div className="cols side"><SettingsNav /><div className="main form-page">{children}</div></div>
    </div>
  )
}
