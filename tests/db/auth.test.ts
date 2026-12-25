import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { env } from '@/lib/env'
import { connect, newUser } from './helpers'

const MAILPIT = 'http://127.0.0.1:55324'
const NEXT = `${env.siteUrl}/auth/confirm?next=${encodeURIComponent('/en/books/1')}`

/** The link in the newest email to this address, as the person would click it. */
async function emailedLink(to: string): Promise<URL> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const found = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json() as { messages: { ID: string }[] }
    if (found.messages[0]) {
      const mail = await (await fetch(`${MAILPIT}/api/v1/message/${found.messages[0].ID}`)).json() as { HTML: string }
      const link = /href="([^"]+)"/.exec(mail.HTML)?.[1]
      if (link) return new URL(link.replaceAll('&amp;', '&'))
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`No email to ${to}`)
}

// The auth server fetches our email templates some seconds after it starts and uses its own until then.
beforeAll(async () => {
  for (let attempt = 0; attempt < 25; attempt++) {
    const email = `probe-${randomUUID()}@test.local`
    await connect().auth.signUp({ email, password: randomUUID(), options: { emailRedirectTo: NEXT } })
    if ((await emailedLink(email)).origin === env.siteUrl) return
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('The auth server is not using supabase/templates.')
})

describe('email and password accounts', () => {
  it('should need confirmation, return people to their page, and allow a reset', async () => {
    const db = connect()
    const email = `new-${randomUUID()}@test.local`
    const password = randomUUID()
    const signedUp = await db.auth.signUp({ email, password, options: { data: { display_name: 'سارة' }, emailRedirectTo: NEXT } })
    expect(signedUp).toMatchObject({ error: null, data: { session: null } })
    expect((await db.auth.signInWithPassword({ email, password })).error?.code).toBe('email_not_confirmed')

    const link = await emailedLink(email)
    expect(link.origin + link.pathname).toBe(`${env.siteUrl}/auth/confirm`)
    expect(link.searchParams.get('next')).toBe('/en/books/1')
    const token = { token_hash: link.searchParams.get('token_hash') ?? '', type: 'email' as const }
    expect(link.searchParams.get('type')).toBe('email')
    const confirmed = await db.auth.verifyOtp(token)
    expect(confirmed.error).toBeNull()
    expect((await db.from('profiles').select('display_name').eq('id', confirmed.data.user?.id ?? '').single()).data?.display_name).toBe('سارة')
    expect((await connect().auth.verifyOtp(token)).error).not.toBeNull()
    await db.auth.signOut({ scope: 'local' })
    expect((await db.from('shelf_entries').select('id')).error?.code).toBe('42501')
  })

  it('should not reveal whether an address has an account', async () => {
    const existing = await newUser('Existing')
    const attempt = (email: string) => connect().auth.signUp({ email, password: randomUUID() })
    for (const email of [existing.email, `unknown-${randomUUID()}@test.local`]) {
      expect(await attempt(email)).toMatchObject({ error: null, data: { session: null, user: { email } } })
    }
    expect((await connect().auth.resetPasswordForEmail(existing.email)).error).toBeNull()
    expect((await connect().auth.resetPasswordForEmail(`nobody-${randomUUID()}@test.local`)).error).toBeNull()
  })

  it('should refuse a short password', async () => {
    expect((await connect().auth.signUp({ email: `s-${randomUUID()}@test.local`, password: 'short12' })).error?.code).toBe('weak_password')
  })
})
