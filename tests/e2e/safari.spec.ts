import { randomUUID } from 'node:crypto'
import { saveThought } from '@/server/journal'
import { ANIMAL_FARM, bookSection, join, newClub, newThread, newUser, readingAt, tryReply } from '../db/helpers'
import { expect, signIn, test } from './support'

// Runs in WebKit, Safari's engine, and only there: the other browsers never had these problems.
const words = { ar: 'I read that line twice.', en: 'قرأت هذا السطر مرتين.' }

test('a discussion keeps the date the server wrote, and words in the other language start on their own side', async ({ page, t, lang }) => {
  const [host, reader] = await Promise.all([newUser('Host'), newUser('Safari Reader')])
  const club = await newClub(host)
  await join(reader, club)
  const thread = await newThread(host, club, 0, { title: 'Dates' })
  await tryReply(host, thread, words[lang])
  const shelf = await readingAt(reader, ANIMAL_FARM, 2)
  await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: words[lang], place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
  await signIn(page, t, lang, reader)
  for (const path of [`/clubs/${club}/threads/${thread}`, `/books/${ANIMAL_FARM}`]) {
    // A page whose text differs from the server's is thrown away and drawn again, with an error the fixture reports.
    await page.goto(`/${lang}${path}`, { waitUntil: 'networkidle' })
    const text = page.getByRole('main').getByRole('listitem').getByText(words[lang])
    const side = await text.evaluate((e) => {
      const range = document.createRange()
      range.selectNodeContents(e)
      const [line, box] = [range.getBoundingClientRect(), e.getBoundingClientRect()]
      return line.left - box.left < box.right - line.right ? 'left' : 'right'
    })
    expect(side, path).toBe(lang === 'ar' ? 'left' : 'right')
  }
})

test('the menu on a thought does what it offers', async ({ page, t, lang }) => {
  const reader = await newUser('Safari Reader')
  const shelf = await readingAt(reader, ANIMAL_FARM, 2)
  await saveThought(reader.db, { clientId: randomUUID(), shelfEntryId: shelf.id, body: 'First words', place: { sectionId: await bookSection(ANIMAL_FARM, 2) } })
  await signIn(page, t, lang, reader, `/${lang}/books/${ANIMAL_FARM}`)
  const more = page.getByLabel(t('common.moreActions'))
  await more.click()
  await page.getByRole('button', { name: t('common.edit'), exact: true }).click()
  await page.getByLabel(t('journal.editTitle')).fill('Second words')
  await page.getByRole('button', { name: t('common.save'), exact: true }).click()
  await expect(page.getByRole('listitem').getByText('Second words')).toBeVisible()
  // Still closes when the reader goes elsewhere.
  await more.click()
  await expect(page.getByRole('link', { name: t('journal.share') })).toBeVisible()
  await page.getByLabel(t('journal.textLabel')).click()
  await expect(page.getByRole('link', { name: t('journal.share') })).toBeHidden()
})
