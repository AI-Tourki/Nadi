import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Legal } from '@/components/legal'
import { legalText } from '@/legal'
import { env } from '@/lib/env'

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('legal'), getLocale()])
  return { title: t('terms'), robots: { index: !legalText('terms', locale, env.rightsContact).draft } }
}

export default function TermsPage() {
  return <Legal page="terms" />
}
