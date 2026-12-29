import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { saveThought } from '@/server/journal'
import { ANIMAL_FARM, bookSection, join, newClub, newThread, newUser, readingAt, tryReply } from '../db/helpers'
import { expect, person, signIn, test, type T } from './support'

// What a reader or a host does by hand and no journey performs. Each test sets the scene in the database and then
// does the thing itself through the interface.
const chapter = (lang: string, n: number) => (lang === 'ar' ? `الفصل ${n}` : `Chapter ${n}`)
const more = (page: Page, t: T, nth = 0) => page.getByLabel(t('common.moreActions')).nth(nth).click()

test('a reader moves a book between shelves, deletes a thought and removes the book', async ({ page, t, lang }) => {
  const reader = await newUser('Tidy Reader')
  const shelf = await readingAt(reader, ANIMAL_FARM, 1)
  for (const body of ['Keep this one', 'Regret this one']) {
    await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body, place: { sectionId: await bookSection(ANIMAL_FARM, 1) } })
  }
  await signIn(page, t, lang, reader, `/${lang}/books/${ANIMAL_FARM}`)
  await page.getByText(t('status.want'), { exact: true }).click()
  await expect.poll(async () => (await reader.db.from('shelf_entries').select('status').single()).data?.status).toBe('want')

  const entry = page.getByRole('listitem').filter({ hasText: 'Regret this one' })
  await entry.getByLabel(t('common.moreActions')).click()
  await entry.getByRole('button', { name: t('common.delete') }).click()
  await page.getByRole('dialog').getByRole('button', { name: t('common.delete') }).click()
  await expect(page.getByText(t('journal.deleted'))).toBeVisible()
  await expect(entry).toHaveCount(0)
  await expect(page.getByText('Keep this one')).toBeVisible()

  await page.getByRole('button', { name: t('status.remove'), exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText(t('status.removeBody', { count: 1 }))
  await page.getByRole('dialog').getByRole('button', { name: t('status.removeConfirm') }).click()
  await expect(page.getByRole('button', { name: t('status.add') })).toBeVisible()
  expect((await reader.db.from('journal_entries').select('id')).data).toEqual([])
})

test('a reader joins and leaves an open club, and withdraws a request', async ({ page, t, lang }) => {
  const [host, reader] = await Promise.all([newUser('Host'), newUser('Passing Reader')])
  const [open, asking] = await Promise.all([newClub(host, { name: 'Open Door' }), newClub(host, { join: 'approval' })])
  await signIn(page, t, lang, reader, `/${lang}/clubs/${open}`)
  await page.getByRole('button', { name: t('club.join'), exact: true }).click()
  await expect(page.getByText(t('club.joined', { club: 'Open Door' }))).toBeVisible()
  await page.getByRole('button', { name: t('club.leave') }).click()
  await page.getByRole('dialog').getByRole('button', { name: t('club.leave') }).click()
  await expect(page.getByText(t('club.left', { club: 'Open Door' }))).toBeVisible()
  await expect(page.getByRole('button', { name: t('club.join'), exact: true })).toBeVisible()

  await page.goto(`/${lang}/clubs/${asking}`)
  await page.getByRole('button', { name: t('club.request') }).click()
  await page.getByRole('button', { name: t('club.cancelRequest') }).click()
  await expect(page.getByText(t('club.requestWithdrawn'))).toBeVisible()
  await expect(page.getByRole('button', { name: t('club.request') })).toBeVisible()
})

test('a reader edits a discussion and a reply, then deletes both', async ({ page, t, lang }) => {
  const reader = await newUser('Second Thoughts')
  const club = await newClub(reader)
  const thread = await newThread(reader, club, 0, { title: 'First title', body: 'First words' })
  await tryReply(reader, thread, 'First reply')
  await signIn(page, t, lang, reader, `/${lang}/clubs/${club}/threads/${thread}`)
  const save = page.getByRole('button', { name: t('common.save'), exact: true })

  await more(page, t)
  await page.getByRole('button', { name: t('common.edit') }).click()
  await page.getByLabel(t('thread.titleLabel')).fill('Better title')
  await page.getByLabel(t('thread.bodyLabel')).fill('Better words')
  await save.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Better title' })).toBeVisible()
  await expect(page.getByText('Better words')).toBeVisible()

  await more(page, t, 1)
  await page.getByRole('button', { name: t('common.edit') }).last().click()
  await page.getByLabel(t('thread.replyLabel')).first().fill('Better reply')
  await save.click()
  await expect(page.getByLabel(t('thread.replyLabel'))).toHaveCount(1) // only the form for a new reply is left
  await expect(page.getByText('Better reply')).toBeVisible()
  await more(page, t, 1)
  await page.getByRole('button', { name: t('common.delete') }).last().click()
  await expect(page.getByRole('dialog')).toContainText(t('thread.deleteReplyTitle'))
  await page.getByRole('dialog').getByRole('button', { name: t('common.delete') }).click()
  await expect(page.getByText('Better reply')).toHaveCount(0)

  await more(page, t)
  await page.getByRole('button', { name: t('common.delete') }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: t('common.delete') }).click()
  await page.waitForURL(`**/clubs/${club}`)
  await expect(page.getByText('Better title')).toHaveCount(0)
})

test('a host pins, declines, removes a member and closes reports', async ({ page, t, lang }) => {
  const [host, member, hopeful] = await Promise.all([newUser('Busy Host'), newUser('Loud Member'), newUser('Hopeful')])
  const club = await newClub(host, { join: 'approval' })
  for (const user of [member, hopeful]) await join(user, club)
  await host.db.rpc('manage_member', { p_club: club, p_user: member.id, p_action: 'approve' }).throwOnError()
  const [fine, rude] = [await newThread(member, club, 0, { title: 'Harmless' }), await newThread(member, club, 3, { title: 'Rude', body: 'Rude words' })]
  for (const [thread, reason] of [[fine, 'other'], [rude, 'inappropriate']] as const) {
    await member.db.rpc('report_post', { p_thread: thread, p_reason: reason }).throwOnError()
  }
  await signIn(page, t, lang, host, `/${lang}/clubs/${club}/threads/${fine}`)
  await more(page, t)
  await page.getByRole('button', { name: t('thread.pin'), exact: true }).click()
  await expect(page.getByText(t('thread.pinnedDone'))).toBeVisible()
  await more(page, t)
  await page.getByRole('button', { name: t('thread.unpin') }).click()
  await expect(page.getByText(t('thread.unpinnedDone'))).toBeVisible()

  await page.goto(`/${lang}/clubs/${club}/manage?tab=reports`)
  await page.getByRole('article').filter({ hasText: 'Harmless' }).getByRole('button', { name: t('host.keep') }).click()
  await expect(page.getByText(t('host.kept'))).toBeVisible()
  // The other one is beyond the host's own place: hidden until they ask.
  await expect(page.getByText('Rude words')).toHaveCount(0)
  await page.getByRole('button', { name: t('host.showPost') }).click()
  await expect(page.getByText('Rude words')).toBeVisible()
  await page.getByRole('button', { name: t('host.remove'), exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: t('host.remove'), exact: true }).click()
  await expect(page.getByText(t('host.removed'))).toBeVisible()
  await expect(page.getByRole('heading', { name: t('host.noReports') })).toBeVisible()

  await page.goto(`/${lang}/clubs/${club}/manage?tab=requests`)
  await page.getByRole('button', { name: `${t('host.decline')}: Hopeful` }).click()
  await expect(page.getByText(t('host.declined'))).toBeVisible()
  await page.getByRole('link', { name: t('host.tabMembers') }).click()
  await page.getByRole('button', { name: t('host.removeMember') }).click()
  await page.getByRole('dialog').getByRole('button', { name: t('host.removeMember') }).click()
  await expect(page.getByText(t('host.memberRemoved', { name: 'Loud Member' }))).toBeVisible()
  expect((await member.db.from('threads').select('body').eq('id', rude)).data?.[0]?.body ?? null).toBeNull()
})

test('a host finds the book from the club form and sets their own stops', async ({ page, t, lang }) => {
  await signIn(page, t, lang, await newUser('Careful Host'), `/${lang}/clubs/new`)
  await page.getByLabel(t('createClub.bookChoose')).fill(lang === 'ar' ? 'مزرعة الحيوان' : 'animal farm')
  await page.getByRole('button', { name: t('home.searchButton') }).click()
  await page.locator(`main a[href$="book=${ANIMAL_FARM}"]`).click()
  await page.waitForURL(`**/clubs/new?book=${ANIMAL_FARM}`)
  await page.getByLabel(t('createClub.name')).fill('Own Stops')
  await page.getByLabel(t('createClub.rules')).fill('Be kind.')
  await page.getByLabel(t('createClub.sectionsOwn')).check()
  await page.getByRole('button', { name: t('createClub.removeSection', { section: chapter(lang, 10) }) }).click()
  await page.getByRole('button', { name: t('createClub.moveUp', { section: chapter(lang, 2) }), exact: true }).click()
  await page.getByRole('button', { name: t('createClub.sectionsAdd') }).click()
  await page.getByLabel(t('createClub.sectionName')).last().fill('The very end')
  await page.getByRole('button', { name: t('createClub.submit') }).click()
  await page.getByRole('link', { name: t('thread.seeClub') }).click()
  const options = page.getByLabel(t('club.whereTitle')).locator('option')
  await expect(options).toContainText([chapter(lang, 2), chapter(lang, 1), chapter(lang, 3)])
  await expect(options.last()).toHaveText('The very end')
  await expect(options.filter({ hasText: chapter(lang, 10) })).toHaveCount(0)
})

test('a reader renames themselves, drops the photo, changes the password and signs out', async ({ page, browser, t, lang, viewport }) => {
  const { user, page: mine, context } = await person(browser, 'Old Name', t, lang, { viewport })
  await mine.goto(`/${lang}/settings/profile`)
  await mine.getByLabel(t('settings.photoChange')).setInputFiles('public/art/covers/animal-farm-en.webp')
  await expect(mine.getByText(t('settings.photoSaved'))).toBeVisible()
  await mine.getByRole('button', { name: t('settings.photoRemove') }).click()
  await expect(mine.locator('main .avatar img')).toHaveCount(0)
  await mine.getByLabel(t('settings.displayName')).fill('New Name')
  await mine.getByRole('button', { name: t('settings.save') }).click()
  await expect(mine.getByText(t('settings.saved'))).toBeVisible()
  await mine.goto(`/${lang}/people/${user.id}`)
  await expect(mine.getByRole('heading', { level: 1, name: 'New Name' })).toBeVisible()

  const password = randomUUID()
  await mine.goto(`/${lang}/settings/password`)
  const change = async (current: string) => {
    await mine.getByLabel(t('auth.currentPassword')).fill(current)
    await mine.getByLabel(t('auth.newPassword')).fill(password)
    await mine.getByRole('button', { name: t('auth.newPasswordSave') }).click()
  }
  await change('not my password')
  await expect(mine.getByText(t('auth.wrongCurrentPassword'))).toBeVisible()
  await change(user.password)
  await expect(mine.getByText(t('auth.passwordChanged'))).toBeVisible()

  await mine.goto(`/${lang}/settings/account`)
  await mine.getByRole('button', { name: t('nav.signOut') }).click()
  await expect(mine.getByText(t('auth.signedOut'))).toBeVisible()
  await context.close()
  await signIn(page, t, lang, { email: user.email, password })
  await expect(page.getByRole('banner').getByRole('link', { name: t('nav.settings') })).toBeVisible()
})

test('activity is marked read, one at a time or all at once', async ({ page, t, lang }) => {
  const [host, reader] = await Promise.all([newUser('Host'), newUser('Replied To')])
  const club = await newClub(host, { name: 'Lively' })
  await join(reader, club)
  const threads = [await newThread(reader, club, 0), await newThread(reader, club, 0), await newThread(reader, club, 0)]
  for (const thread of threads) await tryReply(host, thread)
  const unread = async () => (await reader.db.from('notifications').select('id').is('read_at', null)).data?.length
  await signIn(page, t, lang, reader, `/${lang}/activity`)
  await page.getByRole('link', { name: t('activity.reply', { club: 'Lively' }) }).first().click()
  await page.waitForURL(/\/threads\//)
  await expect.poll(unread).toBe(2)
  await page.goto(`/${lang}/activity`)
  await page.getByRole('button', { name: t('activity.markAllRead') }).click()
  await expect(page.getByText(t('activity.new'), { exact: true })).toHaveCount(0)
  expect(await unread()).toBe(0)
})

test('a new reader asks for the confirmation email again', async ({ page, t, lang }) => {
  await page.goto(`/${lang}/sign-up`)
  await page.getByLabel(t('auth.displayName')).fill('Lost Email')
  await page.getByLabel(t('auth.email')).fill(`lost-${randomUUID()}@test.local`)
  await page.getByLabel(t('auth.password'), { exact: true }).fill(randomUUID())
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: t('auth.signUp') }).click()
  const resend = page.getByRole('button', { name: t('auth.resend') })
  // One email a second for each address, so pressing at once may be refused and then works a moment later.
  await expect(async () => {
    if (await resend.isVisible()) await resend.click()
    await expect(page.getByText(t('auth.resent'))).toBeVisible({ timeout: 1500 })
  }).toPass()
})
