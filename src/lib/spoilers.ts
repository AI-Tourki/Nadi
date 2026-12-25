/**
 * Spoiler rules, with no database or framework in them. A place is a position in the club's own reading
 * order. Null means the reader has not told us: then only position 0, "Before you start", is open.
 */
export type Stop = { id: string; position: number; book_section_id: string | null }

type ShelfPlace = { status: string; current_section_id: string | null; progress_updated_at: string | null; finished_at: string | null }
type ClubPlace = { club_section_id: string; updated_at: string }

export function resolvePlace(stops: Stop[], shelf: ShelfPlace | null, club: ClubPlace | null): number | null {
  const fromClub = stops.find((s) => s.id === club?.club_section_id)?.position ?? null

  let fromShelf: number | null = null
  let shelfTime = shelf?.progress_updated_at ?? null
  if (shelf?.status === 'finished') {
    // The end of the book is the end of every club's order too, so no section match is needed.
    fromShelf = Math.max(0, ...stops.map((s) => s.position))
    shelfTime = shelf.finished_at
  } else if (shelf?.current_section_id) {
    // Exact match only. Similar labels or numbers in another edition are not evidence.
    fromShelf = stops.find((s) => s.book_section_id === shelf.current_section_id)?.position ?? null
  }

  if (fromShelf === null || shelfTime === null) return fromClub
  if (fromClub === null || !club) return fromShelf
  return Date.parse(shelfTime) > Date.parse(club.updated_at) ? fromShelf : fromClub
}

export function isReached(position: number, place: number | null): boolean {
  return position <= (place ?? 0)
}

export type SectionLabel = { id: string; position: number; label_ar: string | null; label_en: string | null; label_reveals_plot: boolean }
export type SectionView = { id: string; position: number; labelAr: string | null; labelEn: string | null; reached: boolean; nameHidden: boolean }

/** A section as it may be sent to this reader: a name that gives something away is dropped, not styled away. */
export function sectionView(section: SectionLabel, place: number | null): SectionView {
  const reached = isReached(section.position, place)
  const nameHidden = section.label_reveals_plot && !reached
  return {
    id: section.id,
    position: section.position,
    labelAr: nameHidden ? null : section.label_ar,
    labelEn: nameHidden ? null : section.label_en,
    reached,
    nameHidden,
  }
}
