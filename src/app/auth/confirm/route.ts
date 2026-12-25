import { NextResponse, type NextRequest } from 'next/server'
import { routing } from '@/i18n/routing'
import { env } from '@/lib/env'
import { safeNext } from '@/lib/safe-next'
import { createClient } from '@/lib/supabase/server'

/**
 * Where links in our emails land. Our templates send a token_hash, which works on any device. Supabase's
 * default templates send a code instead, which works only in the browser that asked for it.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const next = safeNext(params.get('next'), `/${routing.defaultLocale}`)
  const locale = routing.locales.find((l) => next === `/${l}` || next.startsWith(`/${l}/`)) ?? routing.defaultLocale
  const tokenHash = params.get('token_hash')
  const type = params.get('type')
  const code = params.get('code')
  const { auth } = await createClient()

  let confirmed = false
  if (tokenHash && (type === 'email' || type === 'recovery')) {
    confirmed = !(await auth.verifyOtp({ token_hash: tokenHash, type })).error
  } else if (code) {
    confirmed = !(await auth.exchangeCodeForSession(code)).error
  }
  // Built on the configured address: request.url can carry an internal host behind a proxy.
  const expired = `/${locale}/link-expired?${new URLSearchParams({ next, ...(type === 'recovery' && { type }) })}`
  return NextResponse.redirect(new URL(confirmed ? next : expired, env.siteUrl), {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
