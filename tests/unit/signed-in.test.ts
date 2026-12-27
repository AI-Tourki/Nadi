import { beforeEach, expect, it, vi } from 'vitest'
import { currentUserId } from '@/lib/supabase/server'
import { setPlaceInClub } from '@/server/actions/clubs'
import { addToShelf } from '@/server/actions/journal'

const ID = '00000000-0000-4000-8000-000000000009'
const lookup = vi.hoisted(() => vi.fn())
const setCookie = vi.hoisted(() => vi.fn())
// Unit tests run without a settings file.
vi.mock('@/lib/env', () => ({ env: { supabaseUrl: 'http://127.0.0.1', supabaseKey: 'none', siteUrl: 'http://127.0.0.1', rightsContact: null } }))
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], get: () => undefined, set: setCookie }) }))
// A token that verifies. What the profile lookup answers is up to each test.
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub: ID } }, error: null }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: lookup }) }) }),
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

it('should treat a valid token as signed out when its account is gone', async () => {
  lookup.mockResolvedValue({ data: null, error: null })
  expect(await currentUserId()).toBeNull()
  expect(await addToShelf({ bookId: ID, status: 'reading' })).toEqual({ ok: false, error: 'not_signed_in' })
})

it('should fail, not sign anyone out, when the account cannot be looked up', async () => {
  lookup.mockResolvedValue({ data: null, error: { code: '57014', message: 'timeout' } })
  await expect(currentUserId()).rejects.toThrow('unexpected')
  expect(await addToShelf({ bookId: ID, status: 'reading' })).toEqual({ ok: false, error: 'unexpected' })
  expect(await setPlaceInClub({ clubId: ID, sectionId: ID })).toEqual({ ok: false, error: 'unexpected' })
  expect(setCookie).not.toHaveBeenCalled()
})
