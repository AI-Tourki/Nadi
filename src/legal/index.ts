import type { Locale } from '@/i18n/routing'
import { parse } from './parse'
import { privacyAr } from './privacy.ar'
import { privacyEn } from './privacy.en'
import { termsAr } from './terms.ar'
import { termsEn } from './terms.en'

const texts = { privacy: { ar: privacyAr, en: privacyEn }, terms: { ar: termsAr, en: termsEn } }
export type LegalPage = keyof typeof texts

/** `draft` while anything in square brackets is left to fill in, so an unfinished text can never pass for a finished one. */
export function legalText(page: LegalPage, locale: Locale, contact: string | null) {
  const text = contact ? texts[page][locale].replaceAll(/\[(CONTACT EMAIL|بريد التواصل)\]/g, contact) : texts[page][locale]
  return { draft: /\[[^\]]+\]/.test(text), blocks: parse(text) }
}
