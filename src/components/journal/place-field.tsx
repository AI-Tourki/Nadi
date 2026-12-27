'use client'

import { useTranslations } from 'next-intl'
import type { SectionView } from '@/lib/spoilers'
import { SelectField, TextField } from '../form'
import { useSectionName } from '../ui'

/** Either a section of the book or the reader's own words for where they are. */
export type PlaceDraft = { sectionId: string; custom: string | null }
const OWN = 'own'

export function draftFrom(sections: SectionView[], sectionId: string | null, label: string | null): PlaceDraft {
  return { sectionId: sectionId ?? '', custom: label ?? (sections.some((s) => s.position > 0) ? null : '') }
}

/** Null when nothing usable was chosen. */
export function placeFrom(draft: PlaceDraft): { sectionId: string } | { label: string } | null {
  if (draft.custom !== null) return draft.custom.trim() ? { label: draft.custom.trim() } : null
  return draft.sectionId ? { sectionId: draft.sectionId } : null
}

export function PlaceField({ sections, value, onValue, label, error }: {
  sections: SectionView[]; value: PlaceDraft; onValue: (value: PlaceDraft) => void; label: string; error?: string | null
}) {
  const t = useTranslations()
  const nameOf = useSectionName()
  const ordered = sections.some((s) => s.position > 0)
  const own = value.custom !== null
  return (
    <div className="stack g05">
      {ordered && (
        <SelectField label={label} value={own ? OWN : value.sectionId} placeholder={t('section.choose')} error={own ? null : error}
          options={[...sections.map((s) => ({ value: s.id, label: nameOf(s) })), { value: OWN, label: t('book.customPlace') }]}
          onValue={(id) => onValue(id === OWN ? { ...value, custom: '' } : { sectionId: id, custom: null })} />
      )}
      {own && (
        <TextField label={t('book.customPlace')} value={value.custom ?? ''} maxLength={120} placeholder={t('section.opening')} error={error}
          onValue={(custom) => onValue({ ...value, custom })} />
      )}
    </div>
  )
}
