import { createClient } from '@supabase/supabase-js'
import type { NextRequest } from 'next/server'
import type { Database } from '@/lib/database.types'
import { env } from '@/lib/env'
import { check } from '@/lib/result'
import { id } from '@/lib/schemas'
import { readAvatar } from '@/server/account'

/**
 * A profile photo, passed on only when it is what our own upload makes. Anyone signed in can also write their photo straight to
 * storage, where a small file may open as a huge picture and stop a phone. `?v=` must be the profile's current version.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/api/avatars/[id]'>) {
  const person = id.safeParse((await params).id)
  const query = request.nextUrl.searchParams
  // Any other query would let one photo be fetched again and again past the cache.
  if (!person.success || query.size !== 1 || !query.has('v')) return reply(null)
  try {
    // Asked as a guest, so a shared cache never holds an answer that depended on a session.
    const db = createClient<Database>(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const row = check(await db.from('profiles').select('avatar_updated_at').eq('id', person.data).maybeSingle())
    const current = row?.avatar_updated_at && String(Date.parse(row.avatar_updated_at))
    return reply(current && query.get('v') === current ? await readAvatar(person.data, current) : null)
  } catch (error) {
    console.error('Photo not served', error)
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
  }
}

/** Kept for five minutes only, so that a removed photo is soon gone. */
function reply(photo: Uint8Array<ArrayBuffer> | null) {
  const seconds = photo ? 300 : 60
  return new Response(photo, {
    status: photo ? 200 : 404,
    headers: { 'Cache-Control': `public, max-age=${seconds}, s-maxage=${seconds}`, 'X-Content-Type-Options': 'nosniff', ...(photo && { 'Content-Type': 'image/webp' }) },
  })
}
