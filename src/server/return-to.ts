import 'server-only'
import { getLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/safe-next'
import { bookText } from '@/lib/text'
import { getBookFacts } from './books'
import { getClubAccess } from './clubs'

/** The public name of the book or club someone will come back to after signing in, if that is where they were. */
export async function returnTitle(next: string | undefined): Promise<string | null> {
  const [, kind, id] = /^\/(?:ar|en)\/(books|clubs)\/([0-9a-f-]{36})/.exec(safeNext(next, '')) ?? []
  if (!id) return null
  try {
    const db = await createClient()
    if (kind === 'clubs') return (await getClubAccess(db, id, null))?.club.name ?? null
    const book = await getBookFacts(db, id)
    return book && bookText(book, await getLocale()).title
  } catch {
    return null // Only a courtesy line. Signing in must not depend on it.
  }
}
