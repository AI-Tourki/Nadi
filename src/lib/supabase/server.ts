import 'server-only'
import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { cache } from 'react'
import type { Database } from '@/lib/database.types'
import { env } from '@/lib/env'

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

/** The verified user id, or null. getClaims checks the token's signature; getSession would not. */
export const currentUserId = cache(async (): Promise<string | null> => {
  const { data } = await (await createClient()).auth.getClaims()
  return data?.claims.sub ?? null
})
