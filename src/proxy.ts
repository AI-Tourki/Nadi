import { createServerClient } from '@supabase/ssr'
import createMiddleware from 'next-intl/middleware'
import type { NextRequest } from 'next/server'
import { routing } from '@/i18n/routing'
import { env } from '@/lib/env'

const handleLocale = createMiddleware(routing)

/** Refreshes the session, then routes by language. Pages and actions still check access themselves. */
export async function proxy(request: NextRequest) {
  const refreshed: Parameters<ReturnType<typeof handleLocale>['cookies']['set']>[] = []
  const cacheHeaders: Record<string, string> = {}

  const supabase = createServerClient(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value, options }) => {
          // On the request too, so Server Components see the new token and do not refresh it again.
          request.cookies.set(name, value)
          refreshed.push([name, value, options])
        })
        Object.assign(cacheHeaders, headers)
      },
    },
  })
  await supabase.auth.getClaims()

  const response = handleLocale(request)
  refreshed.forEach((cookie) => response.cookies.set(...cookie))
  // Stops a CDN from storing a response that carries someone's session.
  Object.entries(cacheHeaders).forEach(([name, value]) => response.headers.set(name, value))
  return response
}

export const config = {
  matcher: '/((?!auth/|api|_next|_vercel|.*\\..*).*)',
}
