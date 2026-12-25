import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { z } from 'zod'
import { currentUserId } from '@/lib/supabase/server'

/** Who is asking, as far as spoilers and privacy are concerned. */
export type Reader = {
  userId: string | null
  /** A guest's own answers to "Where are you in the book?", by club id. Never used once signed in. */
  guestPlaces: Record<string, string>
}

export const PLACES_COOKIE = 'nadi_places'
const placesSchema = z.record(z.uuid(), z.uuid())

export const getReader = cache(async (): Promise<Reader> => {
  const userId = await currentUserId()
  return { userId, guestPlaces: userId ? {} : await readGuestPlaces() }
})

export async function readGuestPlaces(): Promise<Record<string, string>> {
  try {
    return placesSchema.parse(JSON.parse((await cookies()).get(PLACES_COOKIE)?.value ?? '{}'))
  } catch {
    return {} // Missing or tampered: unknown place, so only spoiler-free sections show.
  }
}
