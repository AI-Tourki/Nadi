'use client'

import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'

const sections = { profile: 'sectionProfile', visibility: 'sectionVisibility', language: 'sectionLanguage', account: 'sectionAccount' } as const

export function SettingsNav() {
  const t = useTranslations('settings')
  const pathname = usePathname()
  return (
    <nav className="subnav side" aria-label={t('title')}>
      {(Object.keys(sections) as (keyof typeof sections)[]).map((key) => {
        const here = pathname.startsWith(`/settings/${key}`) || (key === 'account' && pathname === '/settings/password')
        return <Link key={key} href={`/settings/${key}`} aria-current={here ? 'page' : undefined}>{t(sections[key])}</Link>
      })}
    </nav>
  )
}
