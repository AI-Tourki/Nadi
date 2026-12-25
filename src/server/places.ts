import 'server-only'
import { check, unwrap } from '@/lib/result'
import { resolvePlace, type SectionLabel, type Stop } from '@/lib/spoilers'
import type { Db } from '@/lib/supabase/server'
import type { Reader } from './reader'

export type ClubPlace = { sections: (SectionLabel & Stop)[]; place: number | null }

/** Each club's reading order and how far this reader has got in it. Every spoiler decision starts here. */
export async function loadPlaces(db: Db, reader: Reader, clubIds: string[]): Promise<Map<string, ClubPlace>> {
  const ids = [...new Set(clubIds)]
  if (!ids.length) return new Map()
  const [clubs, progress] = await Promise.all([
    db.from('clubs').select('id, book_id, club_sections(id, position, label_ar, label_en, label_reveals_plot, book_section_id)')
      .in('id', ids).order('position', { referencedTable: 'club_sections' }).then(unwrap),
    reader.userId
      ? db.from('club_progress').select('club_id, club_section_id, updated_at').eq('user_id', reader.userId).in('club_id', ids).then(unwrap)
      : [],
  ])
  const shelf = reader.userId
    ? unwrap(await db.from('shelf_entries').select('book_id, status, current_section_id, progress_updated_at, finished_at')
        .eq('user_id', reader.userId).in('book_id', [...new Set(clubs.map((c) => c.book_id))]))
    : []
  return new Map(clubs.map((club) => {
    const sections = club.club_sections
    const guestStop = sections.find((s) => s.id === reader.guestPlaces[club.id])
    return [club.id, {
      sections,
      place: reader.userId
        ? resolvePlace(sections, shelf.find((s) => s.book_id === club.book_id) ?? null, progress.find((p) => p.club_id === club.id) ?? null)
        : guestStop?.position ?? null,
    }]
  }))
}

/** For signed-in readers. Guests keep their place in a cookie. */
export async function setClubPlace(db: Db, userId: string, input: { clubId: string; sectionId: string }) {
  const update = () => db.from('club_progress').update({ club_section_id: input.sectionId })
    .eq('club_id', input.clubId).eq('user_id', userId).select('club_id').maybeSingle()
  if (check(await update())) return
  const inserted = await db.from('club_progress').insert({ club_id: input.clubId, club_section_id: input.sectionId })
  if (inserted.error?.code === '23505') unwrap(await update())
  else check(inserted)
}
