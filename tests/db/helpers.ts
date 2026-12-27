import { execFile, execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { env } from '@/lib/env'
import { unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { addToShelf, setPlace } from '@/server/shelf'

// These tests create and delete accounts. Never let a stray .env.local point them at a hosted project.
if (!['127.0.0.1', 'localhost'].includes(new URL(env.supabaseUrl).hostname)) {
  throw new Error('Database tests run only against a local Supabase.')
}

export const ANIMAL_FARM = '00000000-0000-4000-8000-000000000001'
export const LORD_OF_THE_RINGS = '00000000-0000-4000-8000-000000000002'
export const PRAYER_OF_ANXIETY = '00000000-0000-4000-8000-000000000003'

const options = { auth: { persistSession: false, autoRefreshToken: false } }
export const connect = (): Db => createClient<Database>(env.supabaseUrl, env.supabaseKey, options)
export const admin = createClient(env.supabaseUrl, process.env.SUPABASE_SECRET_KEY ?? '', options)
export const deleteAuthUser = async (id: string) => {
  const { error } = await admin.auth.admin.deleteUser(id)
  if (error) throw error
}

/** SQL as the database administrator, which is how the owner removes a cover. Always the local database. Answers in JSON: the CLI prints a table to people and JSON to AI agents unless told. */
export const asOwner = (sql: string) => execFileSync('npx', ['supabase', 'db', 'query', '--agent', 'no', '--output', 'json', sql], { stdio: ['ignore', 'pipe', 'pipe'] })

/** Runs SQL and keeps its transaction open for two seconds, so a test can act while its locks are held. */
export function asOwnerSlowly(sql: string) {
  const name = `slow-${randomUUID().slice(0, 8)}`
  const done = new Promise<void>((resolve, reject) => {
    execFile('npx', ['supabase', 'db', 'query', `do $do$ begin ${sql}; perform set_config('application_name', '${name}', false); perform pg_sleep(2); end $do$`],
      (error) => { if (error) reject(error); else resolve() }).stdin?.end()
  })
  const begun = (async () => {
    for (let i = 0; i < 20; i++) {
      if (asOwner(`select count(*) as running from pg_stat_activity where application_name = '${name}'`).toString().includes('"running": 1')) return
    }
    throw new Error('The slow transaction never started.')
  })()
  return { begun, done }
}

export type TestUser = { id: string; email: string; password: string; db: Db; reader: { userId: string; guestPlaces: Record<string, string> } }

/** A real confirmed account with its own signed-in client. The admin client only creates it. */
export async function newUser(name: string): Promise<TestUser> {
  const email = `${name.toLowerCase().replace(/\W/g, '')}-${randomUUID()}@test.local`
  const password = randomUUID()
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name } })
  if (error) throw error
  return { id: data.user.id, email, password, db: await signIn(email, password), reader: { userId: data.user.id, guestPlaces: {} } }
}

export async function signIn(email: string, password: string): Promise<Db> {
  const db = connect()
  const { error } = await db.auth.signInWithPassword({ email, password })
  if (error) throw error
  return db
}

type ClubOptions = { join?: string; start?: string; reply?: string; book?: string; name?: string }
export async function newClub(host: TestUser, o: ClubOptions = {}): Promise<string> {
  return unwrap(await host.db.rpc('create_club', {
    p_client_id: randomUUID(), p_book: o.book ?? ANIMAL_FARM, p_name: o.name ?? 'نادي المزرعة', p_language: 'ar',
    p_description: '', p_rules: 'Be kind.', p_join_policy: o.join ?? 'open', p_start_policy: o.start ?? 'members', p_reply_policy: o.reply ?? 'members',
  }))
}

export const join = async (user: TestUser, club: string) => unwrap(await user.db.rpc('join_club', { p_club: club }))
export const manage = (user: TestUser, club: string, member: TestUser, action: string) =>
  user.db.rpc('manage_member', { p_club: club, p_user: member.id, p_action: action })

export async function bookSection(book: string, position: number): Promise<string> {
  return unwrap(await connect().from('book_sections').select('id').eq('book_id', book).eq('position', position).single()).id
}
export async function clubSection(club: string, position: number): Promise<string> {
  return unwrap(await connect().from('club_sections').select('id').eq('club_id', club).eq('position', position).single()).id
}

export async function newThread(user: TestUser, club: string, position: number, o: { title?: string; body?: string; visibility?: string } = {}) {
  return unwrap(await tryThread(user, club, await clubSection(club, position), o))
}
export const tryThread = (user: TestUser, club: string, section: string, o: { title?: string; body?: string; visibility?: string } = {}) =>
  user.db.rpc('create_thread', {
    p_client_id: randomUUID(), p_club: club, p_section: section, p_title: o.title ?? 'A title', p_body: o.body ?? 'A post', p_visibility: o.visibility ?? 'members',
  })
export const tryReply = (user: TestUser, thread: string, body = 'A reply') =>
  user.db.rpc('create_reply', { p_client_id: randomUUID(), p_thread: thread, p_body: body })

/** On the shelf and at a section of the book. */
export async function readingAt(user: TestUser, book: string, position: number) {
  const shelf = await addToShelf(user.db, { bookId: book, status: 'reading' })
  return setPlace(user.db, { shelfEntryId: shelf.id, place: { sectionId: await bookSection(book, position) } })
}
