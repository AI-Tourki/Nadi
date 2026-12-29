import { NextRequest } from 'next/server'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { GET } from '@/app/api/avatars/[id]/route'
import { env } from '@/lib/env'
import { removeAvatar, uploadAvatar } from '@/server/account'
import { getPublicProfile } from '@/server/people'
import { ANIMAL_FARM, connect, join, manage, newClub, newUser, readingAt, type TestUser } from './helpers'

const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: '#1a1af0' } })
const png = await picture(20, 20).png().toBuffer()
const publicUrl = (id: string) => `${env.supabaseUrl}/storage/v1/object/public/avatars/${id}/avatar?t=${Math.random()}`

/** What a visitor's browser gets for an address on a page. */
const visit = (address: string) => {
  const url = new URL(address, 'http://127.0.0.1:3000')
  return GET(new NextRequest(url), { params: Promise.resolve({ id: url.pathname.split('/').pop()! }) })
}

describe('profiles', () => {
  let person: TestUser, visitor: TestUser, host: TestUser
  let openClub: string, privateClub: string
  const show = (flags: { show_shelves?: boolean; show_progress?: boolean; show_clubs?: boolean }) => person.db.from('profiles').update(flags).eq('id', person.id)
  const seen = async () => {
    const profile = await getPublicProfile(visitor.db, person.id)
    if (!profile) throw new Error('profile missing')
    return profile
  }

  beforeAll(async () => {
    ;[person, visitor, host] = await Promise.all([newUser('Person'), newUser('Visitor'), newUser('Host')])
    openClub = await newClub(host)
    privateClub = await newClub(host, { join: 'approval' })
    await Promise.all([join(person, openClub), join(person, privateClub)])
    await manage(host, privateClub, person, 'approve')
    await readingAt(person, ANIMAL_FARM, 3)
  })

  it('should show nothing but the public basics until the person opts in', async () => {
    expect(await seen()).toMatchObject({ name: 'Person', shelf: [], joinedClubs: [] })
    expect((await connect().rpc('profile_shelf', { p_profile: person.id })).data).toEqual([])
    expect((await connect().rpc('profile_clubs', { p_profile: person.id })).data).toEqual([])
  })

  it('should show another account exactly what is switched on, and stop when it is off', async () => {
    await show({ show_progress: true })
    expect((await seen()).shelf).toEqual([])
    await show({ show_shelves: true, show_progress: false })
    expect((await seen()).shelf).toMatchObject([{ book: { id: ANIMAL_FARM }, status: 'reading', sectionPosition: null }])
    await show({ show_progress: true })
    expect((await seen()).shelf).toMatchObject([{ sectionPosition: 3, sectionCount: 10 }])
    await show({ show_shelves: false })
    expect((await seen()).shelf).toEqual([])
  })

  it('should never show membership of an approval club, even if the host opens it later', async () => {
    await show({ show_clubs: true })
    expect((await seen()).joinedClubs.map((c) => c.id)).toEqual([openClub])
    await host.db.from('clubs').update({ join_policy: 'open' }).eq('id', privateClub)
    expect((await seen()).joinedClubs.map((c) => c.id)).toEqual([openClub])
  })

  it('should never carry an email address', async () => {
    const raw = await visitor.db.from('profiles').select('*').eq('id', person.id).single()
    expect(JSON.stringify([raw.data, await seen()])).not.toContain('@')
  })

  it('should let only the owner edit', async () => {
    expect((await visitor.db.from('profiles').update({ bio: 'hacked' }).eq('id', person.id).select('id')).data).toEqual([])
    expect((await person.db.from('profiles').update({ bio: 'قارئ' }).eq('id', person.id).select('bio')).data).toEqual([{ bio: 'قارئ' }])
    expect((await seen()).bio).toBe('قارئ')
    expect((await connect().from('profiles').update({ bio: 'x' }).eq('id', person.id)).error?.code).toBe('42501')
  })

  it('should publish an uploaded photo, replace it, and remove it', async () => {
    await uploadAvatar(person.db, person.id, new Blob([png]))
    const first = (await seen()).avatarUrl
    expect(first).toContain(person.id)
    expect((await fetch(publicUrl(person.id))).headers.get('content-type')).toBe('image/webp')
    await uploadAvatar(person.db, person.id, new Blob([png]))
    expect((await seen()).avatarUrl).not.toBe(first)
    await removeAvatar(person.db, person.id)
    expect((await seen()).avatarUrl).toBeNull()
    expect((await fetch(publicUrl(person.id))).ok).toBe(false)
  })

  it('should publish a photo upright, without the place it was taken or anything else hidden in it', async () => {
    // As a phone stores it: lying on its side, with a note to turn it and the coordinates.
    const taken = await picture(1200, 800).withExif({ IFD0: { Model: 'Phone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '29/1 22/1 0/1' } })
      .withMetadata({ orientation: 6 }).jpeg().toBuffer()
    expect((await sharp(taken).metadata()).exif?.toString('latin1')).toContain('Phone')
    await uploadAvatar(person.db, person.id, new Blob([new Uint8Array(taken)]))
    const published = Buffer.from(await (await fetch(publicUrl(person.id))).arrayBuffer())
    const { exif, xmp, iptc, orientation, width, height } = await sharp(published).metadata()
    expect({ exif, xmp, iptc, orientation }).toEqual({})
    expect([width, height]).toEqual([341, 512])
  })

  it('should refuse files that are not photos or are too large, also straight at storage', async () => {
    await expect(uploadAvatar(person.db, person.id, new Blob(['<svg/>'], { type: 'image/png' }))).rejects.toThrow('photo_wrong_type')
    await expect(uploadAvatar(person.db, person.id, new Blob([png.subarray(0, 12)]))).rejects.toThrow('photo_wrong_type')
    const large = new Uint8Array(2 * 1024 * 1024 + 1)
    await expect(uploadAvatar(person.db, person.id, new Blob([large]))).rejects.toThrow('photo_too_large')
    const bucket = person.db.storage.from('avatars')
    expect((await bucket.upload(`${person.id}/avatar`, large, { contentType: 'image/png', upsert: true })).error).not.toBeNull()
    expect((await bucket.upload(`${person.id}/avatar`, png, { contentType: 'image/svg+xml', upsert: true })).error).not.toBeNull()
  })

  it('should show visitors a photo uploaded through NADI, at its current address only', async () => {
    await uploadAvatar(person.db, person.id, new Blob([new Uint8Array(await picture(3000, 1500).jpeg().toBuffer())]))
    const address = (await seen()).avatarUrl!
    expect(address).toMatch(/^\/api\/avatars\//) // Never the public storage address.
    const shown = await visit(address)
    expect([shown.status, shown.headers.get('content-type')]).toEqual([200, 'image/webp'])
    const { width, height } = await sharp(await shown.arrayBuffer()).metadata()
    expect([width, height]).toEqual([512, 256])
    for (const wrong of [address.replace(/v=\d+/, 'v=1'), address.split('?')[0]!, `${address}&x=1`, '/api/avatars/nobody?v=1']) expect((await visit(wrong)).status).toBe(404)
    await removeAvatar(person.db, person.id)
    expect((await visit(address)).status).toBe(404)
  })

  it('should never pass on a picture put straight into storage that our upload would not have made', async () => {
    const huge = await sharp({ create: { width: 24000, height: 24000, channels: 3, background: '#456' }, limitInputPixels: false }).png({ compressionLevel: 9 }).toBuffer()
    const frame = await picture(64, 64).png().toBuffer()
    const moving = await sharp([frame, await picture(64, 64).negate().png().toBuffer()], { join: { animated: true } }).webp().toBuffer()
    const sent: [string, Buffer, string][] = [
      ['huge', huge, 'image/png'], ['a little too large', await picture(513, 10).webp().toBuffer(), 'image/webp'],
      ['another kind', await picture(20, 20).jpeg().toBuffer(), 'image/jpeg'], ['moving', moving, 'image/webp'], ['no picture', Buffer.from('RIFF....WEBPVP8 nothing'), 'image/webp'],
    ]
    for (const [name, bytes, contentType] of sent) {
      expect((await person.db.storage.from('avatars').upload(`${person.id}/avatar`, bytes, { contentType, upsert: true })).error, name).toBeNull()
      await person.db.from('profiles').update({ avatar_updated_at: new Date().toISOString() }).eq('id', person.id)
      const began = performance.now()
      const shown = await visit((await seen()).avatarUrl!)
      expect([shown.status, (await shown.arrayBuffer()).byteLength], name).toEqual([404, 0])
      expect(performance.now() - began, `${name}: refused without opening it`).toBeLessThan(1000)
    }
  })

  it('should keep people out of each other\'s photo folders', async () => {
    await uploadAvatar(person.db, person.id, new Blob([png]))
    for (const db of [visitor.db, connect()]) {
      const bucket = db.storage.from('avatars')
      expect((await bucket.upload(`${person.id}/avatar`, png, { contentType: 'image/png', upsert: true })).error).not.toBeNull()
      expect((await bucket.list(person.id)).data ?? []).toEqual([])
      await bucket.remove([`${person.id}/avatar`])
    }
    expect((await fetch(publicUrl(person.id))).ok).toBe(true)
    // One file each: no filling the bucket under other names.
    expect((await person.db.storage.from('avatars').upload(`${person.id}/second`, png, { contentType: 'image/png' })).error).not.toBeNull()
  })
})
