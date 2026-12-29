import { createClient as createPlainClient } from '@supabase/supabase-js'
import type { NextRequest } from 'next/server'
import type { Database } from '@/lib/database.types'
import { env } from '@/lib/env'
import { AppError, check } from '@/lib/result'
import { bookCoverSchema } from '@/lib/schemas'
import { createClient, type Db } from '@/lib/supabase/server'
import { savedCandidates } from '@/server/book-covers'
import { fetchCover } from '@/server/open-library'

type Slot = { bookId: string; language: 'ar' | 'en' }

/**
 * A book's cover, passed on from Open Library so readers' browsers never contact it. `?candidate=<number>` previews
 * one that our search found for this book, for the reader who added it. `?v=<number>` must be the live cover's.
 * `&retry=1` asks once more past a cached failure.
 * No other number is ever fetched.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/api/covers/[bookId]/[language]'>) {
  const slot = bookCoverSchema.safeParse(await params)
  const query = request.nextUrl.searchParams
  const candidate = query.get('candidate')
  const version = query.get('v')
  const known = candidate === null && version === null ? 0 : query.get('retry') === '1' ? 2 : 1
  // Any other query would let one image be fetched again and again past the cache.
  if (!slot.success || query.size > known) return reply(null, 'public, max-age=60, s-maxage=60')
  try {
    if (candidate !== null) {
      const image = await isCandidate(slot.data, candidate) ? await fetchCover(Number(candidate)) : null
      return reply(image, image ? 'private, max-age=3600' : 'private, no-store')
    }
    const db = guest()
    const cover = await liveCover(db, slot.data)
    const wanted = cover && (version === null || version === String(cover.cover_id))
    const image = wanted && await (cover.uploaded ? uploadedPicture(db, cover.cover_id) : fetchCover(cover.cover_id))
    if (!image) return reply(null, 'public, max-age=60, s-maxage=60')
    // A reader's own picture is kept for five minutes only, so that a takedown shows soon.
    const seconds = cover.uploaded ? 300 : 86400
    return reply(image, `public, max-age=${seconds}, s-maxage=${seconds}`)
  } catch (error) {
    if (!(error instanceof AppError)) console.error('Cover not served', error)
    return reply(null, 'private, no-store')
  }
}

/** Asked as a guest, so a shared cache never holds an answer that depended on a session or carries its cookies. */
const guest = () => createPlainClient<Database>(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } })

async function liveCover(db: Db, { bookId, language }: Slot) {
  return check(await db.from('book_covers').select('cover_id, uploaded').eq('book_id', bookId).eq('language', language).maybeSingle())
}

async function uploadedPicture(db: Db, coverId: number) {
  const picture = check<string | null>(await db.rpc('cover_picture', { p_cover: coverId }))
  return picture === null ? null : { bytes: new Uint8Array(Buffer.from(picture, 'base64')), type: 'image/webp' as const }
}

async function isCandidate(slot: Slot, candidate: string) {
  return (await savedCandidates(await createClient(), slot))?.some((c) => String(c.coverId) === candidate) ?? false
}

function reply(image: Awaited<ReturnType<typeof fetchCover>>, cacheControl: string) {
  return new Response(image?.bytes ?? null, {
    status: image ? 200 : 404,
    headers: { 'Cache-Control': cacheControl, 'X-Content-Type-Options': 'nosniff', ...(image && { 'Content-Type': image.type }) },
  })
}
