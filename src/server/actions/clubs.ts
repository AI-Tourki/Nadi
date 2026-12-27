'use server'

import { cookies } from 'next/headers'
import type { z } from 'zod'
import { check, unwrap, type Result } from '@/lib/result'
import { clubPlaceSchema, editClubSchema, id, manageMemberSchema, newClubSchema } from '@/lib/schemas'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { setClubPlace } from '@/server/places'
import { recordVisit } from '@/server/shelf'
import { PLACES_COOKIE, readGuestPlaces } from '@/server/reader'
import { runAsAnyone, runAsUser } from './run'

export async function createClub(input: z.input<typeof newClubSchema>): Promise<Result<{ clubId: string }>> {
  return runAsUser(newClubSchema, input, async (db, c) => {
    const fromBook = c.sections?.some((s) => s.bookSectionId)
      ? unwrap(await db.from('book_sections').select('id, label_ar, label_en, label_reveals_plot').eq('book_id', c.bookId))
      : []
    return { clubId: unwrap(await db.rpc('create_club', {
      p_client_id: c.clientId, p_book: c.bookId, p_name: c.name, p_language: c.language,
      p_description: c.description, p_rules: c.rules,
      p_join_policy: c.joinPolicy, p_start_policy: c.startPolicy, p_reply_policy: c.replyPolicy,
      // Left out when null: the function then copies the book's own sections.
      ...(c.sections && {
        p_sections: c.sections.map((s) => {
          const original = s.labelAr || s.labelEn ? undefined : fromBook.find((b) => b.id === s.bookSectionId)
          return {
            label_ar: original?.label_ar ?? s.labelAr, label_en: original?.label_en ?? s.labelEn,
            label_reveals_plot: s.revealsPlot || original?.label_reveals_plot === true, book_section_id: s.bookSectionId,
          }
        }),
      }),
    })) }
  })
}

export async function updateClub(input: z.input<typeof editClubSchema>): Promise<Result> {
  return runAsUser(editClubSchema, input, async (db, c) => {
    unwrap(await db.from('clubs').update({
      name: c.name, description: c.description, rules: c.rules, language: c.language,
      join_policy: c.joinPolicy, start_policy: c.startPolicy, reply_policy: c.replyPolicy,
    }).eq('id', c.clubId).select('id').maybeSingle())
    return null
  })
}

/** 'approved' for an open club, 'pending' where the host decides. Safe to press twice. */
export async function joinClub(clubId: string): Promise<Result<{ status: string }>> {
  return runAsUser(id, clubId, async (db, club) => ({ status: unwrap(await db.rpc('join_club', { p_club: club })) }))
}

/** Also withdraws a pending request. */
export async function leaveClub(clubId: string): Promise<Result> {
  return runAsUser(id, clubId, async (db, club) => {
    check(await db.rpc('leave_club', { p_club: club }))
    return null
  })
}

export async function manageMember(input: z.input<typeof manageMemberSchema>): Promise<Result> {
  return runAsUser(manageMemberSchema, input, async (db, m) => {
    check(await db.rpc('manage_member', { p_club: m.clubId, p_user: m.userId, p_action: m.action }))
    return null
  })
}

/** "Where are you in the book?" Saved privately for readers, in a cookie for guests. */
export async function setPlaceInClub(input: z.input<typeof clubPlaceSchema>): Promise<Result<void>> {
  const saved = await runAsUser(clubPlaceSchema, input, (db, place, userId) => setClubPlace(db, userId, place))
  if (saved.ok || saved.error !== 'not_signed_in') return saved
  return runAsAnyone(clubPlaceSchema, input, async ({ clubId, sectionId }) => {
    const others = Object.entries(await readGuestPlaces()).filter(([club]) => club !== clubId)
    // The latest 30 clubs keep the cookie well under the 4 KB limit.
    const places = Object.fromEntries([...others, [clubId, sectionId]].slice(-30))
    const store = await cookies()
    store.set(PLACES_COOKIE, JSON.stringify(places), {
      httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 180,
    })
  })
}

/** Called when a member opens a club. No refresh: nothing on the page depends on it. */
export async function recordClubVisit(clubId: string): Promise<void> {
  if (!id.safeParse(clubId).success || !(await currentUserId())) return
  await recordVisit(await createClient(), clubId)
}
