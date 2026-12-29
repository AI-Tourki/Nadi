import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { BookFacts } from '@/lib/text'
import { CutOut, Scrap } from '../art'
import { Icon } from '../icon'
import { Sheet } from '../journal/sheet'
import { marked } from '../marker'
import { Cover, Hand, Here, Who } from '../ui'
import { Slides } from './slides'

/** The book in the examples. Its facts are written here so that the section never waits for the database. */
const example: BookFacts = {
  id: '00000000-0000-4000-8000-000000000006', covers: [],
  title_ar: 'اللص والكلاب', title_en: 'The Thief and the Dogs', author_ar: 'نجيب محفوظ', author_en: 'Naguib Mahfouz',
}

/** What a visitor gets, one idea a slide. The writing in it is ours and says that it is an example. */
export function WhatNadiDoes() {
  const t = useTranslations()
  const head = (title: 'howTitle' | 'talkTitle' | 'safeTitle' | 'hostTitle', lead: 'journal' | 'talkBody' | 'safeBody' | 'hostBody') =>
    <div className="stack"><h2 className="big">{t.rich(`home.${title}`, marked)}</h2><p className="lead">{t(`home.${lead}`)}</p></div>
  const note = <p className="note">{t('home.howExampleNote')}</p>
  return (
    <Slides slides={[
      { name: t('home.howName'), body: <>
        {head('howTitle', 'journal')}
        <Sheet look="joined"
          first={<><div className="tag-row"><Who audience="you" /></div><Hand className="thought">{t('home.howExample')}</Hand><p className="note">{t('home.howStart')}</p></>}
          second={<><p className="ask">{t('home.howQuestion')}</p><p className="note">{t('home.howEnd')}</p></>} />
        {note}
      </> },
      { name: t('home.talkName'), body: <>
        {head('talkTitle', 'talkBody')}
        <div className="scene talking">
          <Cover book={example} />
          <div className="bubble"><div className="tag-row"><Here>{t('home.exampleFirst')}</Here><Who audience="members" /></div><p className="ask">{t('home.talkExample')}</p></div>
        </div>
        {note}
      </> },
      { name: t('home.safeName'), body: <>
        {head('safeTitle', 'safeBody')}
        <div className="scene">
          <div className="closed"><p className="ask"><Icon name="shut" />{t('spoiler.revealTitle', { section: t('home.exampleLater') })}</p><p>{t('home.safeExample')}</p></div>
        </div>
        {note}
      </> },
      { name: t('home.hostName'), body: <>
        {head('hostTitle', 'hostBody')}
        <div className="scene hosting">
          <Link className="btn large" href="/clubs/new">{t('home.hostButton')}</Link>
          <span className="seat" aria-hidden="true"><Scrap seed={77} w={340} h={300} color="lime" /><CutOut name="door" /></span>
        </div>
      </> },
    ]} />
  )
}
