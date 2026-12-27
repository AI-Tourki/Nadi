import 'server-only'
import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { cache } from 'react'
import type { Database } from '@/lib/database.types'
import { env } from '@/lib/env'
import { findOwnProfile } from '@/server/people'

export type Db = SupabaseClient<Database>

/** Acts as the signed-in reader, or as a guest. One per request, never module-level. */
export const createClient = cache(async (): Promise<Db> => {
  const store = await cookies()
  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Server Components cannot write cookies. The proxy has already refreshed the session.
        }
      },
    },
  })
})

/**
 * The signed-in reader, or null for a guest. Signed in means a verified token and an account that still exists: a
 * deleted account's token lives on until it expires. Throws when the lookup fails, so a hiccup signs nobody out.
 */
export const currentProfile = cache(async () => {
  const db = await createClient()
  const { data } = await db.auth.getClaims() // Checks the token's signature; getSession would not.
  return data ? findOwnProfile(db, data.claims.sub) : null
})

export async function currentUserId(): Promise<string | null> {
  return (await currentProfile())?.id ?? null
}
