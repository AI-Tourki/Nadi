'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { SelectField } from '../form'

export function LanguageFilter({ q, value }: { q: string; value: string }) {
  const t = useTranslations()
  const router = useRouter()
  return (
    <div style={{ maxInlineSize: '16rem' }}>
      <SelectField label={t('discover.filterLanguage')} value={value} placeholder={t('discover.filterAny')}
        options={[{ value: 'ar', label: t('language.arName') }, { value: 'en', label: t('language.enName') }]}
        onValue={(language) => router.replace({ pathname: '/discover', query: { tab: 'clubs', ...(q && { q }), ...(language && { language }) } })} />
    </div>
  )
}
