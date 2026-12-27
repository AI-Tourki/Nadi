import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCover, searchOpenLibrary, toCandidates } from '@/server/open-library'

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
const net = vi.fn<(url: URL | string, init: RequestInit) => Promise<Response>>()
const requested = () => net.mock.calls.map(([url]) => String(url))
const redirect = (to: string) => new Response(null, { status: 302, headers: { location: to } })

beforeEach(() => {
  vi.stubGlobal('fetch', net.mockReset())
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers() })

describe('reading search answers', () => {
  const work = {
    title: 'The Hobbit', author_name: ['J.R.R. Tolkien'], first_publish_year: 1937, cover_i: 14627509, key: '/works/OL27482W',
    editions: { numFound: 436, docs: [{ key: '/books/OL9M', title: 'الهوبيت', cover_i: 9261044, language: ['ara'], publish_year: [2012] }] },
  }
  it('should offer the edition first, then the work, without claiming the work cover\'s language', () => {
    expect(toCandidates({ docs: [work] })).toEqual([
      { coverId: 9261044, source: 'books/OL9M', title: 'الهوبيت', author: 'J.R.R. Tolkien', year: 2012, languages: ['ara'] },
      { coverId: 14627509, source: 'works/OL27482W', title: 'The Hobbit', author: 'J.R.R. Tolkien', year: 1937, languages: [] },
    ])
  })
  it('should skip missing, withdrawn and repeated covers', () => {
    const bare = { key: '/works/OL1W', title: 'Bare' }
    const withdrawn = { key: '/works/OL2W', title: 'Gone', cover_i: -1, editions: { docs: [] } }
    expect(toCandidates({ docs: [bare, withdrawn, work, work] })).toHaveLength(2)
  })
  it.each([{}, null, { docs: 'x' }, { docs: [{ key: '/works/OL1W', title: 1 }] }, { docs: [{ key: '/works/OL1W', title: 'x', cover_i: '../../etc' }] },
    { docs: [{ key: '//evil.example/OL1W', title: 'x' }] }])('should refuse the shape %j', (answer) => {
    expect(() => toCandidates(answer)).toThrow()
  })
})

describe('searching', () => {
  const query = { title: 'Emma: "NOT" (a) co-author*', author: 'J. Austen', language: 'en' } as const
  it('should send the title and author as plain words, name NADI, and add the contact only when there is one', async () => {
    net.mockImplementation(async () => Response.json({ docs: [] }))
    await searchOpenLibrary(query)
    const url = new URL(requested()[0] ?? '')
    expect([url.origin + url.pathname, url.searchParams.get('q'), url.searchParams.get('lang')])
      .toEqual(['https://openlibrary.org/search.json', 'emma not a co author j austen', 'en'])
    expect(url.searchParams.get('fields')?.split(',')).toContain('key')
    expect(net.mock.calls[0]?.[1].headers).toEqual({ 'User-Agent': 'NADI' })
    vi.stubEnv('OPEN_LIBRARY_CONTACT', 'contact@example.org')
    await searchOpenLibrary({ ...query, title: 'مَزرعة الحيوان', author: '' })
    expect(net.mock.calls[1]?.[1].headers).toEqual({ 'User-Agent': 'NADI (contact@example.org)' })
    expect(new URL(requested()[1] ?? '').searchParams.get('q')).toBe('مَزرعة الحيوان')
  })
  it('should say covers are unavailable when the service refuses, answers nonsense or cannot be reached', async () => {
    net.mockResolvedValueOnce(new Response('busy', { status: 429 }))
    net.mockResolvedValueOnce(new Response('<html>'))
    net.mockRejectedValueOnce(new TypeError('fetch failed'))
    for (let i = 0; i < 3; i++) await expect(searchOpenLibrary(query)).rejects.toThrow('covers_unavailable')
  })
})

describe('fetching an image', () => {
  it('should follow Open Library to archive.org and take the type from the bytes', async () => {
    net.mockResolvedValueOnce(redirect('https://archive.org/download/l_covers/1.jpg'))
    net.mockResolvedValueOnce(redirect('https://ia800.us.archive.org/view.php?file=1.jpg'))
    net.mockResolvedValueOnce(new Response(JPEG, { headers: { 'content-type': 'text/html' } }))
    expect(await fetchCover(42)).toEqual({ bytes: JPEG, type: 'image/jpeg' })
    expect(requested()[0]).toBe('https://covers.openlibrary.org/b/id/42-L.jpg?default=false')
  })
  it.each([
    'https://evil.example/x.jpg', 'http://archive.org/x.jpg', 'https://archive.org.evil.example/x.jpg', 'https://evilarchive.org/x.jpg',
    'https://archive.org:8443/x.jpg', 'https://archive.org@evil.example/x.jpg', 'http://127.0.0.1:55321/', 'http://169.254.169.254/', 'file:///etc/passwd', '//evil.example/x.jpg',
  ])('should not follow a redirect to %s', async (to) => {
    net.mockResolvedValueOnce(redirect(to))
    net.mockResolvedValue(new Response(JPEG))
    expect(await fetchCover(42)).toBeNull()
    expect(net).toHaveBeenCalledTimes(1)
  })
  it('should give up on endless redirects', async () => {
    net.mockImplementation(async () => redirect('https://archive.org/again'))
    expect(await fetchCover(42)).toBeNull()
    expect(net).toHaveBeenCalledTimes(6)
  })
  it.each([
    ['a missing cover', () => new Response('not found', { status: 404 })],
    ['a server error with an image in it', () => new Response(JPEG, { status: 500 })],
    ['a page', () => new Response('<html>', { headers: { 'content-type': 'image/jpeg' } })],
    ['a script in an image', () => new Response('<svg onload="alert(1)">', { headers: { 'content-type': 'image/svg+xml' } })],
    ['nothing', () => new Response(null)],
  ])('should return no image for %s', async (_, response) => {
    net.mockResolvedValueOnce(response())
    expect(await fetchCover(42)).toBeNull()
  })
  it('should stop reading an oversized image, whatever length it declares', async () => {
    let sent = 0
    let stopped = false
    const endless = new ReadableStream<Uint8Array>({
      pull: (c) => { sent++; c.enqueue(sent === 1 ? JPEG : new Uint8Array(1024 * 1024)) },
      cancel: () => { stopped = true },
    })
    net.mockResolvedValueOnce(new Response(endless, { headers: { 'content-length': '7' } }))
    expect(await fetchCover(42)).toBeNull()
    expect(stopped).toBe(true)
    expect(sent).toBeLessThan(9)
  })
  it('should give up when Open Library does not answer in time', async () => {
    const limit = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => AbortSignal.abort(new DOMException('late', 'TimeoutError')))
    net.mockImplementation(async (_, init) => { init.signal?.throwIfAborted(); return new Response(JPEG) })
    expect(await fetchCover(42)).toBeNull()
    expect(limit).toHaveBeenCalledWith(8000)
    limit.mockRestore()
  })
})
