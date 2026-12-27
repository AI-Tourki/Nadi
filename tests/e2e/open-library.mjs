// Loaded into the test server before Next.js starts (see playwright.config.ts). It stands in for Open Library, and
// refuses every other address outside this machine, so no test can reach the real service.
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

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (['127.0.0.1', 'localhost'].includes(url.hostname)) return real(input, init)
  if (url.hostname === 'openlibrary.org') return search(url.searchParams.get('q') ?? '')
  if (url.hostname === 'covers.openlibrary.org') return image(Number(/\/b\/id\/(\d+)-L/.exec(url.pathname)?.[1]))
  throw new Error(`A test tried to reach ${url.hostname}`)
}
