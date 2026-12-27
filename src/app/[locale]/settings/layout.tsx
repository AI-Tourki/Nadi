import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { SettingsNav } from '@/components/settings/nav'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('settings'))('title') }
}

export default async function SettingsLayout({ children }: LayoutProps<'/[locale]/settings'>) {
  const t = await getTranslations('settings')
  return (
    <div className="wrap page stack g2">
      <h1>{t('title')}</h1>
      <div className="cols c"><SettingsNav /><div className="measure stack g2 min0">{children}</div></div>
    </div>
  )
}
