// Loaded into the test server before Next.js starts (see playwright.config.ts). It stands in for Open Library and Wikipedia, and
// refuses every other address outside this machine, so no test can reach the real services.
// It also plays three moments the shared local services cannot be brought to: before the first club, a sign-in tried too often,
// and signing up while "Confirm email" is off.
import { readFileSync } from 'node:fs'

const real = globalThis.fetch
const picture = (name) => readFileSync(new URL(`../../public/art/covers/${name}.webp`, import.meta.url))
const asked = new Map()

/** The words in the title choose the answer; its number keeps the covers of parallel tests apart. */
function search(q) {
  if (q.includes('unanswered')) return new Response('busy', { status: 503 })
  const n = Number(/\d+/.exec(q)?.[0]) * 10
  if (!q.includes('pictured')) return Response.json({ docs: [] })
  const work = (k, title, edition) => ({
    key: `/works/OL${n + k}W`, title, author_name: ['George Orwell'],
    editions: { docs: [{ key: `/books/OL${n + k}M`, title, cover_i: n + k, ...edition }] },
  })
  return Response.json({ docs: [
    work(1, 'مزرعة الحيوان : رواية', { language: ['ara'], publish_year: [2014] }),
    work(2, 'Animal Farm', {}),
    work(3, 'Animal farm', { language: ['eng'], publish_year: [1962] }),
  ] })
}

/** The third cover fails twice, once more than NADI tries by itself. The fourth fails once. */
function image(id) {
  const times = (asked.get(id) ?? 0) + 1
  asked.set(id, times)
  if ((id % 10 === 3 && times <= 2) || (id % 10 === 4 && times === 1)) return new Response(null, { status: 404 })
  return new Response(picture(id % 10 === 1 ? 'animal-farm-ar' : 'animal-farm-en'))
}

/** Knows one person for every name starting with "Known", who wrote "The Quiet Orchard". */
function wikipedia(url) {
  const q = url.searchParams, name = q.get('search') ?? ''
  if (q.get('action') === 'wbsearchentities') {
    known.set('Q' + name.replace(/\D/g, ''), name)
    return Response.json({ search: name.startsWith('Known') ? [{ id: 'Q' + name.replace(/\D/g, '') }] : [] })
  }
  if (q.get('action') === 'wbgetentities') {
    const id = q.get('ids'), title = known.get(id)
    return Response.json({ entities: { [id]: { labels: { en: { value: title } }, sitelinks: { arwiki: { title }, enwiki: { title } } } } })
  }
  if (q.get('action') === 'wbgetclaims') return Response.json({ claims: { [q.get('property')]: [{ mainsnak: { datavalue: { value: { id: q.get('property') === 'P31' ? 'Q5' : 'Q36180' } } } }] } })
  if (q.get('action') === 'query') return Response.json({ query: { pages: [{ revisions: [{ slots: { main: { content: "Wrote ''The Quiet Orchard''." } } }] }] } })
  return Response.json({ type: 'standard', extract: '<img src=x onerror=alert(1)> Keeps bees and writes novels. Lives by the sea. Third sentence.' })
}
const known = new Map()

/** What the auth server does with "Confirm email" off: a new account comes back signed in, and a taken address is refused. */
async function signUpUnconfirmed(url, init) {
  const { email, password, data } = JSON.parse(init.body)
  const key = process.env.SUPABASE_SECRET_KEY
  const created = await real(new URL('/auth/v1/admin/users', url), {
    method: 'POST', headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: data }),
  })
  if (!created.ok) return Response.json({ code: 422, error_code: 'user_already_exists', msg: 'User already registered' }, { status: 422 })
  return real(new URL('/auth/v1/token?grant_type=password', url), { method: 'POST', headers: init.headers, body: JSON.stringify({ email, password }) })
}

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (process.env.NO_CLUBS && url.pathname.endsWith('/rpc/search_clubs')) return Response.json([])
  if (url.pathname.endsWith('/auth/v1/token') && String(init?.body).includes('too-often@')) {
    return Response.json({ code: 'over_request_rate_limit', error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' }, { status: 429 })
  }
  if (url.pathname.endsWith('/auth/v1/signup') && String(init?.body).includes('unconfirmed-')) return signUpUnconfirmed(url, init)
  if (['127.0.0.1', 'localhost'].includes(url.hostname)) return real(input, init)
  if (url.hostname === 'openlibrary.org') return search(url.searchParams.get('q') ?? '')
  if (url.hostname === 'covers.openlibrary.org') return image(Number(/\/b\/id\/(\d+)-L/.exec(url.pathname)?.[1]))
  if (['www.wikidata.org', 'ar.wikipedia.org', 'en.wikipedia.org'].includes(url.hostname)) return wikipedia(url)
  throw new Error(`A test tried to reach ${url.hostname}`)
}
