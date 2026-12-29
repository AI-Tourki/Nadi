import { randomUUID } from 'node:crypto'
import { saveThought } from '@/server/journal'
import { addToShelf } from '@/server/shelf'
import { getThread } from '@/server/threads'
import { ANIMAL_FARM, bookSection, clubSection, deleteAuthUser, join, newClub, newThread, newUser, PRAYER_OF_ANXIETY, readingAt, tryReply } from '../db/helpers'
import { expect, expectNoSidewaysScroll, person, signIn, test } from './support'

const chapter = (lang: string, n: number) => (lang === 'ar' ? `الفصل ${n}` : `Chapter ${n}`)
const EARLY = 'I trust the pigs so far. I wonder if I’ll change my mind.'

async function emailedLink(to: string): Promise<string> {
  const api = 'http://127.0.0.1:55324/api/v1'
  await expect.poll(async () => (await (await fetch(`${api}/search?query=${encodeURIComponent(`to:${to}`)}`)).json()).messages.length, { timeout: 20_000 }).toBeGreaterThan(0)
  const { messages } = await (await fetch(`${api}/search?query=${encodeURIComponent(`to:${to}`)}`)).json()
  const mail = await (await fetch(`${api}/message/${messages[0].ID}`)).json()
  return /href="([^"]+)"/.exec(mail.HTML)?.[1]?.replaceAll('&amp;', '&') ?? ''
}

test('1. a new reader signs up, finds Animal Farm and keeps a private Chapter 2 thought', async ({ page, browser, t, lang, viewport }) => {
  const email = `reader-${randomUUID()}@test.local`, password = randomUUID()
  await page.goto(`/${lang}`)
  await page.getByLabel(t('home.searchLabel')).fill(lang === 'ar' ? 'مزرعه الحيوان' : 'animal farm')
  await page.getByRole('button', { name: t('home.searchButton') }).click()
  await page.getByRole('link', { name: lang === 'ar' ? 'مزرعة الحيوان' : 'Animal Farm' }).first().click()
  await page.getByRole('link', { name: t('book.guestAction') }).click()
  await expect(page.getByText(t('auth.returnTo', { title: lang === 'ar' ? 'مزرعة الحيوان' : 'Animal Farm' }))).toBeVisible()
  await page.getByRole('link', { name: t('auth.goSignUp') }).click()
  await page.getByLabel(t('auth.displayName')).fill(lang === 'ar' ? 'قارئة جديدة' : 'New Reader')
  await page.getByLabel(t('auth.email')).fill(email)
  await page.getByLabel(t('auth.password'), { exact: true }).fill(password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: t('auth.signUp') }).click()
  await expect(page.getByRole('heading', { name: t('auth.checkEmailTitle') })).toBeVisible()

  await page.goto(await emailedLink(email))
  await expect(page).toHaveURL(new RegExp(`/${lang}/books/${ANIMAL_FARM}$`)) // back where they were
  await page.getByRole('button', { name: t('status.add') }).click()
  await page.getByRole('button', { name: t('common.change') }).click()
  await page.getByRole('dialog').getByLabel(t('section.choose')).selectOption({ label: chapter(lang, 2) })
  await page.getByRole('button', { name: t('progress.update') }).click()
  await expect(page.getByText(t('progress.now', { section: chapter(lang, 2) }))).toBeVisible()

  // An empty save says so; nothing is lost and nothing is sent.
  await page.getByRole('button', { name: t('journal.save') }).click()
  await expect(page.getByText(t('validation.textRequired'))).toBeVisible()
  await page.getByLabel(t('journal.textLabel')).fill(EARLY)
  await page.getByRole('button', { name: t('journal.save') }).click()
  await expect(page.getByText(t('journal.saved', { section: chapter(lang, 2) }))).toBeVisible()
  await expect(page.getByLabel(t('journal.textLabel'))).toHaveValue('')
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: EARLY })).toContainText(chapter(lang, 2))

  const later = await browser.newContext({ viewport })
  const again = await later.newPage()
  await signIn(again, t, lang, { email, password })
  await expect(again.getByRole('heading', { name: t('reader.lastThought') })).toBeVisible()
  await expect(again.getByText(EARLY)).toBeVisible()
  await later.close()
})

test('with email confirmation off, a new reader goes straight in and a taken address says so', async ({ page, t, lang }) => {
  const email = `unconfirmed-${randomUUID()}@test.local`, book = `/${lang}/books/${ANIMAL_FARM}`
  const signUp = async () => {
    await page.goto(`/${lang}/sign-up?next=${encodeURIComponent(book)}`)
    await page.getByLabel(t('auth.displayName')).fill('Straight In')
    await page.getByLabel(t('auth.email')).fill(email)
    await page.getByLabel(t('auth.password'), { exact: true }).fill(randomUUID())
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: t('auth.signUp') }).click()
  }
  await signUp()
  await page.waitForURL((url) => url.pathname === book)
  await expect(page.getByRole('button', { name: t('status.add') })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: t('status.add') })).toBeVisible()

  await page.context().clearCookies()
  await signUp()
  const alert = page.getByRole('main').getByRole('alert')
  await expect(alert).toContainText(t('auth.emailTaken'))
  await expect(page.getByRole('heading', { name: t('auth.checkEmailTitle') })).toHaveCount(0)
  await alert.getByRole('link', { name: t('auth.goSignIn') }).click()
  await page.waitForURL((url) => url.pathname === `/${lang}/sign-in` && url.searchParams.get('next') === book)
})

test('a first thought sets the reader’s place and says so', async ({ page, t, lang }) => {
  const reader = await newUser('Placeless Reader')
  await addToShelf(reader.db, { bookId: ANIMAL_FARM, status: 'reading' })
  await signIn(page, t, lang, reader, `/${lang}/books/${ANIMAL_FARM}`)
  await expect(page.getByText(t('progress.unknown'))).toBeVisible()
  const write = async (n: number) => {
    await page.getByLabel(t('journal.textLabel')).fill(`Thought ${n}`)
    await page.getByLabel(t('journal.sectionLabel'), { exact: true }).selectOption({ label: chapter(lang, n) })
    await page.getByRole('button', { name: t('journal.save') }).click()
    await expect(page.getByText(t('journal.saved', { section: chapter(lang, n) }))).toBeVisible()
  }
  await write(2)
  await expect(page.getByText(t('journal.placeMoved', { section: chapter(lang, 2) }))).toBeVisible()
  await expect(page.getByText(t('progress.now', { section: chapter(lang, 2) }))).toBeVisible()
  await write(1) // looking back: saved, but nobody is moved
  await expect(page.getByText(t('journal.placeMoved', { section: chapter(lang, 1) }))).toHaveCount(0)
  await expect(page.getByText(t('progress.now', { section: chapter(lang, 2) }))).toBeVisible()

  await page.goto(`/${lang}`)
  await expect(page.getByText(t('progress.now', { section: chapter(lang, 2) }))).toBeVisible()
  await expect(page.getByLabel(t('journal.sectionLabel'), { exact: true })).toHaveValue(await bookSection(ANIMAL_FARM, 2))
})

test('an emailed address reads left to right and in one piece', async ({ page, t, lang }) => {
  const short = `manager-review-${randomUUID().slice(0, 4)}@example.test`
  const long = `a-very-long-address-that-cannot-fit-on-one-line-${randomUUID()}@example.test`
  for (const email of [short, long]) {
    await page.goto(`/${lang}/sign-up`)
    await page.getByLabel(t('auth.displayName')).fill('Reader')
    await page.getByLabel(t('auth.email')).fill(email)
    await page.getByLabel(t('auth.password'), { exact: true }).fill(randomUUID())
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: t('auth.signUp') }).click()
    const address = page.getByRole('status').locator('bdi', { hasText: email })
    await expect(address).toHaveCSS('direction', 'ltr')
    if (email === short) expect(await address.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects().length })).toBe(1)
    await expectNoSidewaysScroll(page)
  }
})

test('a failed save keeps the text and the retry does not duplicate it', async ({ page, t, lang }) => {
  const reader = await newUser('Offline Reader')
  await readingAt(reader, ANIMAL_FARM, 2)
  await signIn(page, t, lang, reader)
  await page.getByLabel(t('journal.textLabel')).fill(EARLY)
  // The server saves, but the answer never arrives: the worst case for a duplicate.
  await page.route(`**/${lang}`, async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    await route.fetch()
    await route.abort()
  })
  await page.getByRole('button', { name: t('journal.save') }).click()
  await expect(page.getByText(t('journal.saveError'))).toBeVisible()
  await expect(page.getByLabel(t('journal.textLabel'))).toHaveValue(EARLY)
  await page.unroute(`**/${lang}`)
  await page.getByRole('button', { name: t('journal.save') }).click()
  await expect(page.getByText(t('journal.saved', { section: chapter(lang, 2) }))).toBeVisible()
  expect((await reader.db.from('journal_entries').select('id')).data).toHaveLength(1)
})

test('2 and 3. a shared copy gets a reply, and the private original stays private and separate', async ({ page, browser, t, lang, viewport }) => {
  const [host, reader] = await Promise.all([newUser('Host'), newUser('Sharing Reader')])
  const club = await newClub(host, { name: 'Four Legs, One Table' })
  await join(reader, club)
  const shelf = await readingAt(reader, ANIMAL_FARM, 2)
  await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: EARLY, place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
  await signIn(page, t, lang, reader, `/${lang}/books/${ANIMAL_FARM}`)

  const entry = page.getByRole('listitem').filter({ hasText: EARLY })
  await entry.getByLabel(t('common.moreActions')).click()
  await entry.getByRole('link', { name: t('journal.share') }).click()
  await expect(page.getByLabel(t('share.sectionLabel'))).toHaveValue(await clubSection(club, 2))
  await expect(page.getByLabel(t('thread.titleLabel'))).toHaveValue(EARLY)
  await page.getByLabel(t('thread.titleLabel')).fill('') // a title is offered, never forced
  await page.getByRole('button', { name: t('share.publish', { club: 'Four Legs, One Table' }) }).click()
  await page.getByRole('link', { name: t('share.viewInClub') }).click()
  await expect(page.getByText(t('thread.fromJournal'))).toBeVisible()
  const threadUrl = page.url()

  const other = await person(browser, 'Second Reader', t, lang, { viewport })
  await join(other.user, club)
  await other.page.goto(`/${lang}/books/${ANIMAL_FARM}`)
  await expect(other.page.getByText(EARLY)).toHaveCount(0) // the journal is not theirs to see
  await other.page.goto(`/${lang}/clubs/${club}`)
  await other.page.getByLabel(t('club.whereTitle')).selectOption({ label: chapter(lang, 2) })
  await other.page.getByRole('button', { name: t('club.whereShow') }).click()
  await other.page.getByRole('link', { name: EARLY }).click() // its opening words stand in for the title
  await expect(other.page.getByText(t('thread.fromJournal'))).toHaveCount(0)
  await other.page.getByLabel(t('thread.replyLabel')).fill('Weeks later, I wondered too.')
  await other.page.getByRole('button', { name: t('thread.reply') }).click()
  await expect(other.page.getByText(t('thread.replied'))).toBeVisible()

  await page.goto(`/${lang}/activity`)
  await page.getByRole('link', { name: t('activity.reply', { club: 'Four Legs, One Table' }) }).click()
  await expect(page.getByText('Weeks later, I wondered too.')).toBeVisible()

  await page.goto(`/${lang}/books/${ANIMAL_FARM}`)
  await entry.getByLabel(t('common.moreActions')).click()
  await entry.getByRole('button', { name: t('common.edit') }).click()
  await page.getByLabel(t('journal.editTitle')).fill('Something only I should read')
  await page.getByRole('button', { name: t('common.save'), exact: true }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Something only I should read' })).toBeVisible()
  await other.page.goto(threadUrl)
  await expect(other.page.getByText(EARLY)).toBeVisible()
  await expect(other.page.getByText('Something only I should read')).toHaveCount(0)

  // The author takes the copy back; the reply and the note both stay.
  await page.goto(threadUrl)
  await page.getByLabel(t('common.moreActions')).first().click()
  await page.getByRole('button', { name: t('share.removeCopy') }).click()
  await page.getByRole('dialog').getByRole('button', { name: t('share.removeCopy') }).click()
  await page.waitForURL(`**/${lang}/clubs/${club}`)
  await other.page.reload()
  await expect(other.page.getByRole('heading', { name: t('thread.removedByAuthor') })).toBeVisible()
  await expect(other.page.getByText('Weeks later, I wondered too.')).toBeVisible()
  await other.context.close()
})

test('4. a reader at Chapter 1 meets a choice, not Chapter 2', async ({ page, t, lang }) => {
  const [host, reader] = await Promise.all([newUser('Host'), newUser('Careful Reader')])
  const club = await newClub(host)
  await join(reader, club)
  await readingAt(reader, ANIMAL_FARM, 1)
  const thread = await newThread(host, club, 2, { title: 'Who drank the milk?', body: 'It is gone by morning.' })
  await tryReply(reader, thread, 'I looked ahead')
  await tryReply(host, thread, 'So did I')
  await signIn(page, t, lang, reader, `/${lang}/clubs/${club}`)
  await expect(page.getByRole('heading', { name: t('spoiler.later') })).toBeVisible()
  await expect(page.getByText('Who drank the milk?')).toHaveCount(0)

  await page.goto(`/${lang}/activity`)
  await expect(page.getByText(t('activity.beyond'))).toBeVisible()
  await page.getByRole('link', { name: t('activity.threadReply', { club: 'نادي المزرعة' }) }).click()
  await expect(page.getByRole('heading', { name: t('spoiler.revealTitle', { section: chapter(lang, 2) }) })).toBeVisible()
  await expect(page.getByText('It is gone by morning.')).toHaveCount(0)
  await page.getByRole('link', { name: t('spoiler.revealOnce') }).click()
  await expect(page.getByText('It is gone by morning.')).toBeVisible()
  await page.getByRole('link', { name: t('spoiler.hideAgain') }).click()
  await expect(page.getByText('It is gone by morning.')).toHaveCount(0) // looking once did not move their place
  await page.getByRole('button', { name: t('spoiler.reached', { section: chapter(lang, 2) }) }).click()
  await expect(page.getByText('It is gone by morning.')).toBeVisible()
  expect(await getThread(reader.db, club, thread, reader.reader)).toMatchObject({ state: 'open', revealed: false })
})

test('5. finishing brings back the first thought beside one lasting reflection', async ({ page, t, lang }) => {
  const reader = await newUser('Finisher')
  const shelf = await readingAt(reader, ANIMAL_FARM, 2)
  await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: EARLY, place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
  await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'A later thought', place: { sectionId: await bookSection(ANIMAL_FARM, 6) } })
  await signIn(page, t, lang, reader, `/${lang}/books/${ANIMAL_FARM}`)
  await page.getByText(t('status.finished'), { exact: true }).click()
  await page.waitForURL(`**/books/${ANIMAL_FARM}/reflection`)
  await expect(page.getByRole('heading', { name: t('reflection.question') })).toBeVisible()
  await expect(page.getByRole('article').getByText(EARLY)).toBeVisible()
  await expect(page.getByRole('heading', { name: t('reflection.then', { section: chapter(lang, 2) }) })).toBeVisible()

  await page.getByRole('button', { name: t('reflection.chooseAnother') }).click()
  await page.getByRole('radio').nth(1).check()
  await page.getByRole('button', { name: t('reflection.useThis') }).click()
  await expect(page.getByRole('article').getByText('A later thought')).toBeVisible()
  await page.goto(`/${lang}/books/${ANIMAL_FARM}/reflection`)

  await page.getByLabel(t('reflection.answerLabel')).fill('No. I noticed the milk and found an excuse.')
  await page.getByRole('button', { name: t('reflection.save') }).click()
  await expect(page.getByText(t('reflection.saved'))).toBeVisible()
  await page.reload()
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(page.getByText(EARLY)).toBeVisible()
  await page.getByRole('link', { name: t('reflection.edit') }).click()
  await page.getByLabel(t('reflection.answerLabel')).fill('No. And I knew.')
  await page.getByRole('button', { name: t('reflection.save') }).click()
  await expect(page.getByText('No. And I knew.')).toBeVisible()
  expect((await reader.db.from('journal_entries').select('id').eq('kind', 'reflection')).data).toHaveLength(1)
})

test('6. a host creates a club, approves a reader, changes who may post and resolves a report', async ({ page, browser, t, lang, viewport }) => {
  const host = await newUser('Hosting Reader')
  await signIn(page, t, lang, host, `/${lang}/clubs/new?book=${ANIMAL_FARM}`)
  const name = `نادي الفجر ${randomUUID().slice(0, 4)}`
  await page.getByRole('button', { name: t('createClub.submit') }).click()
  await expect(page.getByText(t('validation.nameRequired'))).toBeVisible()
  await page.getByLabel(t('createClub.name')).fill(name)
  await page.getByLabel(t('createClub.rules')).fill('نذكر الفصل قبل أن نتكلم.')
  await page.getByRole('group', { name: t('createClub.startLegend') }).getByLabel(t('createClub.selectedMembers')).check()
  await expect(page.getByText(`${t('participation.joinApproval')} ${t('participation.postSelectedAll')}`)).toBeVisible()
  await page.getByRole('button', { name: t('createClub.submit') }).click()
  await expect(page.getByRole('heading', { name: t('createClub.created', { club: name }) })).toBeVisible()
  await page.getByRole('link', { name: t('thread.seeClub') }).click()
  await page.waitForURL(/\/clubs\/[0-9a-f-]{36}$/)
  const clubUrl = page.url()

  const reader = await person(browser, 'Asking Reader', t, lang, { viewport })
  await reader.page.goto(clubUrl)
  await reader.page.getByRole('button', { name: t('club.request') }).click()
  await expect(reader.page.getByText(t('club.pendingTitle'))).toBeVisible()

  await page.goto(`/${lang}/activity`)
  await page.getByRole('link', { name: t('activity.requestReceived', { name: 'Asking Reader', club: name }) }).click()
  await page.getByRole('button', { name: `${t('host.approve')}: Asking Reader` }).click()
  await expect(page.getByText(t('host.approved', { name: 'Asking Reader' }))).toBeVisible()

  await reader.page.reload()
  await expect(reader.page.getByText(t('club.canReplyOnly'))).toBeVisible()
  await expect(reader.page.getByRole('link', { name: t('club.startThread') })).toHaveCount(0)
  await page.getByRole('link', { name: t('host.tabMembers') }).click()
  await page.getByLabel(t('host.canPostFor', { name: 'Asking Reader' })).click()
  await expect(page.getByText(t('host.postingOn', { name: 'Asking Reader' }))).toBeVisible()

  await reader.page.reload()
  await reader.page.getByRole('link', { name: t('club.startThread') }).click()
  await reader.page.getByLabel(t('thread.sectionLabel')).selectOption({ label: lang === 'ar' ? 'قبل البدء' : 'Before you start' })
  await reader.page.getByLabel(t('thread.titleLabel')).fill('Filed too early')
  await reader.page.getByLabel(t('thread.bodyLabel')).fill('This belongs much later.')
  await reader.page.getByRole('button', { name: t('thread.publish') }).click()
  await reader.page.waitForURL(/\/threads\/[0-9a-f-]{36}$/)
  const threadUrl = reader.page.url()

  await page.goto(threadUrl)
  await page.getByLabel(t('common.moreActions')).first().click()
  await page.getByRole('button', { name: t('report.action') }).click()
  await page.getByRole('button', { name: t('report.submit') }).click()
  await expect(page.getByText(t('report.sent'))).toBeVisible()
  await page.goto(`${clubUrl}/manage?tab=reports`)
  await page.getByRole('button', { name: t('host.move') }).click()
  await page.getByLabel(t('host.moveLabel')).selectOption({ label: chapter(lang, 5) })
  await page.getByRole('button', { name: t('host.moveConfirm'), exact: true }).click()
  await expect(page.getByText(t('host.moved', { section: chapter(lang, 5) }))).toBeVisible()
  await expect(page.getByRole('heading', { name: t('host.noReports') })).toBeVisible()

  // Closing replies takes effect on a page that was already open.
  await page.goto(threadUrl + '?reveal=1')
  await reader.page.goto(threadUrl)
  await reader.page.getByLabel(t('thread.replyLabel')).fill('One more thing')
  await page.goto(`${clubUrl}/manage?tab=settings`)
  await page.getByRole('group', { name: t('createClub.replyLegend') }).getByLabel(t('createClub.selectedMembers')).check()
  await page.getByRole('button', { name: t('common.save'), exact: true }).click()
  await expect(page.getByText(t('host.settingsSaved'))).toBeVisible()
  await page.getByRole('link', { name: t('host.tabMembers') }).click()
  await page.getByLabel(t('host.canPostFor', { name: 'Asking Reader' })).click()
  await expect(page.getByText(t('host.postingOff', { name: 'Asking Reader' }))).toBeVisible()
  await reader.page.getByRole('button', { name: t('thread.reply') }).click()
  await expect(reader.page.getByRole('alert').filter({ hasText: t('club.readOnly') })).toBeVisible()
  await expect(reader.page.getByLabel(t('thread.replyLabel'))).toHaveValue('One more thing')
  await reader.context.close()
})

test('7. a photo, a bio and visibility look right from another account', async ({ page, browser, t, lang, viewport }) => {
  const reader = await newUser('Visible Reader')
  await readingAt(reader, ANIMAL_FARM, 3)
  await signIn(page, t, lang, reader, `/${lang}/settings/profile`)
  await page.getByLabel(t('settings.photoChange')).setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('<svg/>') })
  await expect(page.getByText(t('settings.photoWrongType'))).toBeVisible()
  await page.getByLabel(t('settings.photoChange')).setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') })
  await expect(page.getByText(t('settings.photoSaved'))).toBeVisible()
  await page.getByLabel(t('settings.bio')).fill('أقرأ على مهل، and in the margins.')
  await page.getByRole('button', { name: t('settings.save') }).click()
  await expect(page.getByText(t('settings.saved'))).toBeVisible()

  const visitor = await person(browser, 'Visitor', t, lang, { viewport })
  await visitor.page.goto(`/${lang}/people/${reader.id}`)
  await expect(visitor.page.getByText('أقرأ على مهل، and in the margins.')).toBeVisible()
  await expect(visitor.page.locator('main .avatar img')).toHaveJSProperty('naturalWidth', 1)
  // Never straight from storage, which takes any picture its owner sends.
  await expect(visitor.page.locator('main .avatar img')).toHaveAttribute('src', /^\/api\/avatars\//)
  await expect(visitor.page.getByRole('heading', { name: t('profile.shelf') })).toHaveCount(0)
  await expect(visitor.page.getByText(reader.email)).toHaveCount(0)

  await page.getByRole('link', { name: t('settings.sectionVisibility') }).click()
  await expect(page.getByLabel(t('settings.showProgress'))).toBeDisabled()
  await page.getByLabel(t('settings.showShelves')).check()
  await page.getByLabel(t('settings.showProgress')).check()
  await page.getByRole('button', { name: t('settings.save') }).click()
  await expect(page.getByText(t('settings.saved'))).toBeVisible()
  await visitor.page.reload()
  await expect(visitor.page.getByText(t('section.position', { current: 3, total: 10 }))).toBeVisible()
  await visitor.context.close()
})

test('8. every surface fits the screen, reads in the right direction and labels its controls', async ({ page, t, lang }) => {
  const [host, reader] = await Promise.all([newUser('عبدالرحمن بن عبدالعزيز المنصوري'), newUser('Noura')])
  const long = await newClub(host, { name: 'جلسة المساء لقراءة الرواية العربية المعاصرة قسمًا بعد قسم', book: PRAYER_OF_ANXIETY })
  await join(reader, long)
  const shelf = await readingAt(reader, ANIMAL_FARM, 2)
  const unbroken = 'https://example.com/' + 'a'.repeat(120)
  const note = await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: `نص عربي with English inside. ${unbroken}`, place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
  const thread = await newThread(host, long, 0, { title: 'عنوان عربي then English, then عربي again', body: unbroken })
  const inspect = async (path: string) => {
    await page.goto(`/${lang}${path}`)
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('h1')).toHaveCount(1)
    await expectNoSidewaysScroll(page)
    const unnamed = await page.evaluate(() => [...document.querySelectorAll<HTMLInputElement>('input:not([type=hidden]),select,textarea,button,a[href]')]
      .filter((e) => !(e.labels?.length || e.getAttribute('aria-label') || e.textContent?.trim() || e.querySelector('img[alt]:not([alt=""])')))
      .map((e) => e.outerHTML.slice(0, 120)))
    expect(unnamed, `controls without a name on ${path}`).toEqual([])
    // Placeholders left in the copy would show as keys such as "journal.save".
    expect(await page.locator('body').innerText()).not.toMatch(/\b(common|journal|club|thread|settings|errors)\.[a-z][A-Za-z]+\b/)
  }
  for (const path of ['', '/discover', '/discover?tab=clubs', '/discover?q=zzzz', `/books/${ANIMAL_FARM}`, `/clubs/${long}`, `/people/${host.id}`, '/sign-in', '/sign-up', '/forgot-password', '/link-expired', '/clubs/new', '/privacy', '/terms']) await inspect(path)
  await signIn(page, t, lang, reader)
  for (const path of ['', `/books/${ANIMAL_FARM}`, `/books/${PRAYER_OF_ANXIETY}`, '/books/new', `/clubs/${long}`, `/clubs/${long}/threads/${thread}`, `/clubs/${long}/threads/new`,
    `/journal/${note.id}/share`, `/clubs/new?book=${ANIMAL_FARM}`, '/activity', `/people/${reader.id}`, '/settings/profile', '/settings/visibility', '/settings/language',
    '/settings/account', '/settings/account/delete', '/settings/password']) await inspect(path)

  await page.goto(`/${lang}/books/${ANIMAL_FARM}`)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: t('common.skipToContent') })).toBeFocused()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle)).toBe('solid')

  const other = lang === 'ar' ? 'en' : 'ar'
  await page.getByRole('link', { name: t('language.switchTo'), exact: true }).click()
  await page.waitForURL(`**/${other}/books/${ANIMAL_FARM}`)
  await expect(page.locator('html')).toHaveAttribute('dir', other === 'ar' ? 'rtl' : 'ltr')
  await page.goto('/') // the choice is remembered
  await page.waitForURL(`**/${other}`)
})

test('an account can be deleted, after its consequences are shown', async ({ page, browser, t, lang, viewport }) => {
  const [leaver, friend] = await Promise.all([newUser('Leaver'), newUser('Friend')])
  const club = await newClub(leaver, { name: 'Shared Table' })
  await join(friend, club)
  await tryReply(friend, await newThread(leaver, club, 0, { body: 'Leaver words' }), 'Friend words')
  await signIn(page, t, lang, leaver, `/${lang}/settings/account/delete`)
  await expect(page.getByText(t('deleteAccount.clubArchived', { club: 'Shared Table', count: 1 }))).toBeVisible()
  await page.getByRole('button', { name: t('deleteAccount.submit') }).click()
  await expect(page.getByText(t('deleteAccount.confirmMismatch', { word: t('deleteAccount.confirmWord') }))).toBeVisible()
  await page.getByLabel(t('deleteAccount.confirmLabel', { word: t('deleteAccount.confirmWord') })).fill(t('deleteAccount.confirmWord'))
  await page.getByRole('button', { name: t('deleteAccount.submit') }).click()
  await expect(page.getByRole('heading', { name: t('deleteAccount.doneTitle') })).toBeVisible()
  await expect(page.getByRole('banner').getByRole('link', { name: t('nav.signIn') })).toBeVisible()

  const context = await browser.newContext({ viewport })
  const theirs = await context.newPage()
  await signIn(theirs, t, lang, friend, `/${lang}/clubs/${club}`)
  await expect(theirs.getByText(t('club.archivedTitle'))).toBeVisible()
  await theirs.getByRole('link', { name: t('thread.removedByAuthor') }).click()
  await expect(theirs.getByText('Friend words')).toBeVisible()
  await expect(theirs.getByText('Leaver words')).toHaveCount(0)
  await context.close()
})

test('an interrupted account deletion can be finished from the same page', async ({ page, t, lang }) => {
  const leaver = await newUser('Leaver')
  await signIn(page, t, lang, leaver, `/${lang}/settings/account/delete`)
  await leaver.db.rpc('prepare_account_deletion').throwOnError() // As far as the first attempt got.
  await page.getByLabel(t('deleteAccount.confirmLabel', { word: t('deleteAccount.confirmWord') })).fill(t('deleteAccount.confirmWord'))
  await page.getByRole('button', { name: t('deleteAccount.submit') }).click()
  await expect(page.getByRole('heading', { name: t('deleteAccount.doneTitle') })).toBeVisible()
})

test('a deleted account is a guest everywhere, even on a page opened before', async ({ page, browser, t, lang, viewport, baseURL }) => {
  const [gone, host] = await Promise.all([newUser('Gone Reader'), newUser('Host')])
  const club = await newClub(host)
  // A place this browser saved as a guest, before signing in.
  const places = { name: 'nadi_places', value: encodeURIComponent(JSON.stringify({ [club]: await clubSection(club, 2) })), url: baseURL }
  await page.context().addCookies([places])
  await signIn(page, t, lang, gone, `/${lang}/books/${ANIMAL_FARM}`)
  const add = page.getByRole('button', { name: t('status.add') })
  await expect(add).toBeVisible()

  await deleteAuthUser(gone.id) // On another device: this browser keeps its cookies.
  await add.click()
  await expect(page.getByText(t('errors.sessionExpired'))).toBeVisible()
  await expect(page.getByText(t('errors.generic'))).toHaveCount(0)

  const context = await browser.newContext({ baseURL, locale: lang, viewport })
  await context.addCookies([places])
  const guest = await context.newPage()
  for (const path of ['', `/books/${ANIMAL_FARM}`, `/clubs/${club}`, '/clubs/new', '/discover?q=zzzz', '/discover?tab=clubs&q=zzzz', `/people/${host.id}`, '/activity', '/new-password', '/sign-up']) {
    await Promise.all([page, guest].map((p) => p.goto(`/${lang}${path}`)))
    await expect(guest.getByRole('banner').getByRole('link', { name: t('nav.signIn') })).toBeVisible()
    // React leaves one of these in the page for each part still streaming in.
    for (const p of [page, guest]) await expect(p.locator('template[id^="B:"]')).toHaveCount(0)
    expect(await page.locator('body').ariaSnapshot(), path).toBe(await guest.locator('body').ariaSnapshot())
    if (path.endsWith(club)) await expect(page.getByText(t('club.upTo', { section: chapter(lang, 2) }))).toBeVisible()
  }
  await context.close()
})

test('a reset link sets a new password and keeps the reader signed in', async ({ page, t, lang }) => {
  const reader = await newUser('Forgetful')
  await page.goto(`/${lang}/forgot-password`)
  await page.getByLabel(t('auth.email')).fill(reader.email)
  await page.getByRole('button', { name: t('auth.resetSend') }).click()
  await expect(page.getByText(t('auth.resetSent'))).toBeVisible()
  await page.goto(await emailedLink(reader.email))
  await page.getByLabel(t('auth.newPassword')).fill(randomUUID())
  await page.getByRole('button', { name: t('auth.newPasswordSave') }).click()
  await expect(page.getByText(t('auth.passwordChanged'))).toBeVisible()
  await expect(page.getByRole('banner').getByRole('link', { name: t('nav.settings') })).toBeVisible()
})
