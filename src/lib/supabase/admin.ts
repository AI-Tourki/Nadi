import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'

/** Bypasses row level security. The only permitted use is removing the auth user in account deletion. */
export async function deleteAuthUser(userId: string): Promise<void> {
  const key = process.env.SUPABASE_SECRET_KEY
  if (!key) throw new Error('Missing environment variable SUPABASE_SECRET_KEY. See .env.example.')
  const admin = createClient(env.supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await admin.auth.admin.deleteUser(userId)
  // Already gone is success: a retry after an interrupted deletion must be able to finish.
  if (error && error.status !== 404) throw error
}
