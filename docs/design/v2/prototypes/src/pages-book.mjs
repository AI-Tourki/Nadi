// Book page, cover finder, reflection, sharing a thought.
import { stops } from './copy.mjs'
import { composer, division, sheet } from './pages.mjs'

const bookHead = (k, b, o = {}) => {
  const { t, u, esc, cover, icon } = k, how = o.how ?? ''
  const source = o.source ?? (b.real && !how.includes('made') ? 'credit' : ''), credits = { farm: k.ar ? 'المركز الثقافي العربي، 2014' : 'Secker & Warburg, 1945', qalaq: k.ar ? 'مسكيلياني، 2024' : 'Masciliana, 2024' }
  return `<header class="book-head"><span class="w">${cover(b, how)}</span><div class="stack"><h1>${u(b.t)}</h1>${b.t2 ? `<p class="lead">${u(b.t2)}</p>` : ''}<p>${t('common.by', { author: b.a })}</p><p class="facts"><span>${o.count === 0 ? t('book.sectionsUnset') : t('book.sectionCount', { count: 10 })}</span>${source === 'credit' ? `<span>${t('common.coverCredit', { credit: credits[b.id] })}</span>` : source ? `<span><a href="https://openlibrary.org/books/${source}">${t('cover.source')}</a></span>` : ''}</p>${o.status ?? ''}</div>${o.tools ? `<div class="keeper">${o.tools}</div>` : ''}</header>`
}

export const book = k => {
  const { t, s, B, C2, u, esc, btn, link, who, seg, msg, empty, clubCards, dialog, close, menu, hand, longText, choose, way, ch, chapters } = k
  const status = (i, extra = '') => `<div class="status">${seg('st', t('status.label'), [t('status.want'), t('status.reading'), t('status.finished')], i, ['', 'reading', 'reflection.html'])}${link(t('status.remove'), { open: 'rm' })}${extra}</div>`
  const clubs = list => `<section class="ours"><div class="tag-row"><h2>${t('book.clubsTitle')}</h2>${who('all')}</div>${list.length ? `<p>${t('book.clubsNote')}</p>${clubCards(list, { book: false })}${link(t('nav.createClub'), { href: 'create-club.html' })}` : `<h3>${t('book.clubsEmptyTitle')}</h3><p>${t('book.clubsEmptyBody')}</p>${btn(t('nav.createClub'), { href: 'create-club.html', cls: 'sec' })}`}</section>`
  const entry = (at, text, o = {}) => `<li><div class="tag-row"><span class="here">${at}</span>${menu(link(t('common.edit'), { go: 'editing' }) + link(t('journal.share'), { href: 'share.html' }) + link(t('common.delete'), { open: o.shared ? 'del2' : 'del', cls: 'bad' }))}</div>${hand(text)}${o.shared ? `<p class="note">${t('journal.shared', { club: C2.circle.n })}. <a href="thread.html#your-copy">${t('journal.viewCopy')}</a></p>` : ''}</li>`
  const edit = `<li><form class="compose" data-go="reading">${longText('ed', t('journal.editTitle'), { value: s.first, rows: 3 })}<p class="note">${t('journal.editNote')}</p><div class="row">${btn(t('common.save'), { submit: true })}${btn(t('common.cancel'), { cls: 'sec', go: 'reading' })}</div></form></li>`
  const dialogs = dialog('del', t('journal.deleteTitle'), `<p>${t('journal.deleteBody')}</p>`, btn(t('common.delete'), { cls: 'bad', go: 'thought-deleted' }) + close()) + dialog('del2', t('journal.deleteTitle'), `<p>${t('journal.deleteSharedBody')}</p>`, btn(t('common.delete'), { cls: 'bad', go: 'thought-deleted' }) + close()) + dialog('rm', t('status.removeTitle', { title: B.farm.t }), `<p>${t('status.removeBody', { count: 2 })}</p>`, btn(t('status.removeConfirm'), { cls: 'bad', go: 'not-on-shelf' }) + close()) + dialog('place', t('progress.label'), `${choose('pl', t('section.choose'), [...chapters(10), t('book.customPlace')], 2)}<p class="note">${t('progress.private')}</p>`, btn(t('progress.update'), { go: 'place-changed' }) + btn(t('progress.finishBook'), { href: 'reflection.html', cls: 'sec' }) + close())
  const journal = (inner, o = {}) => `<section class="mine journal"><div class="tag-row"><h2>${t('journal.title')}</h2>${who('you')}</div>${o.place === false ? '' : `${o.moved ?? ''}<div><p class="tag-row"><span>${t('progress.now', { section: o.own ? t('section.opening') : ch(2) })}</span>${link(t('common.change'), { open: 'place' })}</p>${o.own ? '' : way(10, 0, 2)}</div>`}${inner}<p class="note">${t('journal.privateNote')}</p></section>`
  const list = (...x) => `<ul class="entries">${x.join('')}</ul>`, first = entry(ch(2), s.first, { shared: true }), second = entry(ch(2), s.second)
  const wrap = (user, head, main, side) => k.page('book', user, 'discover', `<div class="wrap block">${head}<div class="cols even">${main}${side}</div></div>${dialogs}`)
  const two = [C2.slow, C2.circle]
  const reading = (o = {}) => wrap('reader', bookHead(k, o.b ?? B.farm, { status: status(1), tools: o.tools, count: o.count, how: o.how }), journal(`${o.own ? `<p>${t('book.noSections')}</p>` : ''}${composer(k, { quiet: true, own: o.own, ...o.write })}${o.list ?? list(second, first)}`, o), clubs(o.clubs ?? two))
  const blank = `<div class="blank"><h3>${t('journal.emptyTitle')}</h3><p>${t('journal.emptyBody')}</p></div>`
  /* only for the reader who added the book */
  const find = `<div>${btn(t('cover.find'), { href: 'book-cover.html#searching', cls: 'sec small', ic: 'search', attrs: ' aria-describedby="look"' })}<p class="note" id="look">${t('cover.lookupNote')}</p></div>`
  const add = `<div>${btn(t('chapters.add'), { go: 'adding-chapters', cls: 'sec small', attrs: ' aria-describedby="chn"' })}<p class="note" id="chn">${t('chapters.addNote')}</p></div>`
  const change = `<div>${link(t('chapters.edit'), { go: 'adding-chapters', attrs: ' aria-describedby="chn"' })}<p class="note" id="chn">${t('chapters.editNote')}</p></div>`
  const form = (o = {}) => `<form class="card" data-go="chapters-saved"><h2 tabindex="-1"${o.bad ? '' : ' data-focus'}>${t('chapters.add')}</h2><p>${t('chapters.everyone')}</p>${o.bad ? msg(t('chapters.error'), 'bad') : ''}${division(k, 0, { later: true })}<div class="row">${btn(t('common.save'), { submit: true })}${btn(t('common.cancel'), { go: 'added-by-you', cls: 'sec' })}</div></form>${find}`
  const mineToKeep = { b: B.kalila, clubs: [], list: '' }
  return {
    reading: reading(), saved: reading({ write: { status: msg(t('journal.saved', { section: ch(2) })) } }), 'save-failed': reading({ write: { value: s.first, status: msg(t('journal.saveError'), 'bad') } }),
    'place-changed': reading({ moved: msg(t('progress.updated', { section: ch(2) })) }),
    editing: reading({ list: list(second, edit) }), 'thought-deleted': reading({ list: msg(t('journal.deleted')) + list(second) }),
    'journal-empty': reading({ list: blank, clubs: [] }),
    'covers-coming': reading({ how: 'coming' }),
    'not-on-shelf': wrap('reader', bookHead(k, B.farm, { status: btn(t('status.add'), { go: 'journal-empty', cls: 'large' }) }), `<section>${empty('pencil', t('book.guestTitle'), t('book.guestBody'))}</section>`, clubs(two)),
    guest: wrap('guest', bookHead(k, B.farm), `<section>${empty('pencil', t('book.guestTitle'), t('book.guestBody'), btn(t('book.guestAction'), { href: 'sign-in.html' }))}</section>`, clubs(two)),
    finished: wrap('reader', bookHead(k, B.farm, { status: status(2) }), journal(`<div class="blank"><p>${t('book.reflectionReady')}</p>${btn(t('reader.finishedAction'), { href: 'reflection.html' })}</div>${list(second, first)}`, { place: false }), clubs(two)),
    'finished-with-reflection': wrap('reader', bookHead(k, B.farm, { status: status(2) }), journal(`<div>${btn(t('book.openReflection'), { href: 'reflection.html#together' })}</div>${list(entry(t('journal.reflectionTag'), s.final), first)}`, { place: false }), clubs(two)),
    'added-by-you': reading({ ...mineToKeep, tools: add + find, count: 0, own: true }), 'adding-chapters': reading({ ...mineToKeep, tools: form(), count: 0, own: true }), 'chapters-failed': reading({ ...mineToKeep, tools: form({ bad: true }), count: 0, own: true }),
    'chapters-saved': reading({ ...mineToKeep, tools: msg(t('chapters.saved')) + change + find }), 'chapters-fixed': reading({ b: B.kalila, tools: `<p class="note">${t('chapters.fixed')}</p>${find}` }),
    'no-chapters-listed': reading({ b: B.time, count: 0, own: true, list: blank, clubs: [] }),
  }
}

export const bookCover = k => {
  const { t, B, u, esc, btn, link, icon, msg, empty, dialog, close, cover, bars } = k
  const language = code => new Intl.DisplayNames(k.L, { type: 'language' }).of(code)
  // Real Open Library records. `details-missing` blanks one on purpose.
  const records = [{ id: 'OL34854536M', t: 'مزرعة الحيوان : رواية', a: 'George Orwell', y: '2014', l: 'ar', real: 'animal-farm-ar' }, { id: 'OL15551754M', t: 'Animal Farm', a: 'George Orwell', y: '1945', l: 'en', real: 'animal-farm-en' }, { id: 'OL16181323M', t: 'Animal farm', a: 'George Orwell', y: '1962', l: 'en' }]
  const chosen = records[k.ar ? 0 : 1], added = { ...B.farm, real: undefined }
  const contact = '[RIGHTS_CONTACT]' // Open question: the owner has not chosen an address.
  const removal = dialog('removal', t('cover.removalTitle'), `<p>${t('cover.removalBody', { contact })}</p><p>${t('cover.removalAfter')}</p>`, close(t('common.close')))
  const onBook = (o = {}) => k.page('book-cover', 'reader', 'discover', `<div class="wrap block">${o.message ? msg(o.message) : ''}${bookHead(k, o.real ? { ...B.farm, real: chosen.real } : added, { source: o.real ? chosen.id : '', how: o.how, status: btn(t('status.add'), { href: 'book.html#journal-empty' }), tools: `${o.adder === false ? '' : `<div>${btn(t(o.real ? 'cover.change' : 'cover.find'), { go: o.real ? 'changing-a-cover' : 'searching', cls: 'sec small', ic: 'search', attrs: ' aria-describedby="look"' })}<p class="note" id="look">${t('cover.lookupNote')}</p></div>`}${o.real ? `<div>${link(t('cover.removalLink'), { open: 'removal' })}</div>` : ''}` })}</div>${o.real ? removal : ''}`)
  const picker = (body, name = B.farm.t) => k.page('book-cover', 'reader', 'discover', `<div class="wrap block form-page"><h1 class="quiet">${t('cover.heading', { title: name })}</h1>${body}</div>`)
  const candidate = (r, i, o) => { const bad = o.failed === i; return `<li><span class="w">${bad ? `<span class="cover missing">${icon('alert')}</span>` : cover(r, o.coming ? 'coming' : '')}</span><div><h2 id="c${i}">${u(r.t)}</h2><p class="note">${t('common.by', { author: r.a })}</p><p class="facts" id="f${i}"><span>${r.y ?? t('cover.yearUnknown')}</span><span>${r.l ? t('cover.editionIn', { language: language(r.l) }) : t('cover.editionUnknown')}</span></p>${bad ? `<p class="note"><b>${t('cover.imageFailed')}.</b> ${t('cover.imageFailedNote')}</p>${btn(t('common.retry'), { go: 'results', cls: 'sec small', attrs: ` aria-describedby="c${i} f${i}"` })}` : o.saving === i ? btn(t('common.saving'), { busy: true, cls: 'small' }) : btn(t('cover.use'), { go: 'saved', off: o.coming || o.saving !== undefined, cls: 'small', attrs: ` aria-describedby="c${i} f${i}"` })}</div></li>` }
  const results = (o = {}) => { const list = o.failed ? records : records.slice(0, 2); return picker(`${o.top ?? ''}<div><p role="status" class="lead"${o.top ? '' : ' tabindex="-1" data-focus'}>${t('cover.found', { count: list.length })}${o.coming ? `<span class="vh">. ${t('cover.picturesComing')}</span>` : ''}</p><p>${t('cover.check')}</p></div><ul class="candidates">${list.map((r, i) => candidate(o.unknown && i === 1 ? { ...r, y: null, l: null } : r, i, o)).join('')}</ul><div class="row">${o.has ? btn(t('cover.restore'), { go: 'restored', cls: 'sec' }) + btn(t('cover.backToBook'), { go: 'saved', cls: 'sec' }) : btn(t('cover.keep'), { go: 'start', cls: 'sec' })}</div>`) }
  const stopped = (name, body, retry) => picker(`${msg(t(name), retry ? 'bad' : 'wait', `<p class="plain">${t(body)}</p>`)}<div class="row">${retry ? btn(t('common.retry'), { go: 'searching' }) : ''}${btn(t('cover.backToBook'), { go: 'start', cls: 'sec' })}</div>`)
  return {
    start: onBook(),
    searching: picker(`<p role="status" class="lead" tabindex="-1" data-focus>${t('cover.searching')}</p><ul class="candidates" aria-hidden="true">${['k1', 'm5', 'x9'].map(id => `<li><span class="w">${cover({ id, t: '', a: '' }, 'coming')}</span><div>${bars(60, 35, 45)}</div></li>`).join('')}</ul><div class="row">${btn(t('common.cancel'), { go: 'start', cls: 'sec' })}</div>`),
    'pictures-coming': results({ coming: true }), results: results(), saving: results({ saving: 0 }), 'changing-a-cover': results({ has: true }), 'details-missing': results({ unknown: true }), 'picture-fails': results({ failed: 2 }),
    'nothing-found': picker(empty('gap', t('cover.emptyTitle'), t('cover.emptyBody'), btn(t('cover.backToBook'), { go: 'start' })), B.kalila.t),
    unavailable: stopped('cover.unavailableTitle', 'cover.unavailableBody', true), 'too-many': stopped('cover.tooManyTitle', 'cover.tooManyBody'),
    'save-failed': results({ top: msg(t('cover.saveFailed'), 'bad') }), 'cover-was-removed': results({ top: msg(t('cover.removed'), 'bad') }),
    saved: onBook({ real: true, message: t('cover.saved') }), 'new-cover-coming': onBook({ real: true, message: t('cover.saved'), how: 'coming' }), restored: onBook({ message: t('cover.restored') }), 'seen-by-others': onBook({ real: true, adder: false }),
  }
}

export const reflection = k => {
  const { t, s, B, cover, btn, link, mark, who, msg, longText, hand, dialog, close, date, way, sparks, esc, ch } = k
  const top = (from, saved) => `<header class="done"><span class="w">${cover(B.farm)}</span><div><p>${t('reflection.pageTitle')}</p><h1>${mark(t('reflection.finishedLine', { title: B.farm.t }), esc(B.farm.t))}</h1></div>${saved ? sparks() : ''}</header>${from === null ? '' : way(10, from, 10, [ch(from), t('section.end')])}`
  /** Both halves are set at the size the longer one needs, so neither thought outranks the other. */
  const size = text => text.length > 160 ? 'long' : 'thought'
  const first = (text = s.first, done) => `<article aria-labelledby="then"><div class="tag-row"><h2 id="then">${t('reflection.then', { section: ch(2) })}</h2>${who('you')}</div>${hand(text, size(text))}<footer class="note"><p>${t('reflection.writtenOn', { date: date('2026-09-14') })}</p>${done ? `<p>${t('reflection.originalKept')}</p>` : link(t('reflection.chooseAnother'), { open: 'choose' })}</footer></article>`
  const ask = (o = {}) => `<form data-go="together" aria-labelledby="ques"><h2 class="ask" id="ques">${o.q ?? t('reflection.question')}</h2>${o.bad ? msg(t('reflection.saveError'), 'bad') : ''}${longText('ans', o.label ?? t('reflection.answerLabel'), { value: o.value, ph: o.ph ?? t('reflection.answerPlaceholder'), err: o.err })}<div class="row">${o.busy ? btn(t('common.saving'), { busy: true }) : btn(t('reflection.save'), { submit: true })}${link(t('reflection.later'), { href: 'book.html#finished' })}</div><p>${who('you')}</p></form>`
  const last = (fit = 'thought') => `<article aria-labelledby="now"><div class="tag-row"><h2 id="now">${t('reflection.now')}</h2>${who('you')}</div>${hand(s.final, fit)}<footer class="note"><p>${t('reflection.writtenOn', { date: date('2026-10-25') })}</p>${link(t('reflection.edit'), { go: 'editing' })}</footer></article>`
  const choose = dialog('choose', t('reflection.chooseTitle'), `<fieldset><legend class="vh">${t('reflection.chooseTitle')}</legend>${[[s.first, t('reflection.earliest')], [s.second, '']].map(([x, tag], i) => `<label class="pick"><input type="radio" name="pick"${i ? '' : ' checked'}><span><b>${ch(2)}</b>${tag ? ` <span class="tag">${tag}</span>` : ''}${hand(x)}</span></label>`).join('')}</fieldset>`, btn(t('reflection.useThis'), { attrs: ' data-close' }) + close())
  const wrap = (...b) => k.page('reflection', 'reader', 'home', `<div class="room"><div class="wrap">${b.join('')}</div></div>`)
  const foot = `<div class="row foot">${link(t('reflection.backToBook'), { href: 'book.html#finished-with-reflection' })}${link(t('reflection.shareReflection'), { href: 'share.html#a-reflection' })}</div>`, tape = t('reflection.between', { count: 41 })
  return {
    'look-back': wrap(top(2), sheet(first(), ask(), { cls: 'apart' }), choose), saving: wrap(top(2), sheet(first(), ask({ busy: true, value: s.final }), { cls: 'apart' }), choose),
    'save-failed': wrap(top(2), sheet(first(), ask({ bad: true, value: s.final }), { cls: 'apart' }), choose), 'nothing-written': wrap(top(2), sheet(first(), ask({ err: t('validation.textRequired') }), { cls: 'apart' }), choose),
    together: wrap(top(2, true), msg(t('reflection.saved')), sheet(first(s.first, true), last(), { cls: 'joined arrive', tape }), foot),
    editing: wrap(top(2), sheet(first(s.first, true), ask({ value: s.final }), { cls: 'joined' })),
    'long-thought': wrap(top(2, true), sheet(first(s.long, true), last(size(s.long)), { cls: 'joined', tape }), foot),
    'no-earlier-thought': wrap(top(null), sheet(`<p class="lead">${t('reflection.none')}</p>`, ask({ q: t('reflection.noneBody'), label: t('reflection.firstLabel'), ph: ' ' }), { cls: 'apart blank' })),
    'original-deleted': wrap(top(null), sheet(`<p class="lead">${t('reflection.originalDeleted')}</p>`, last(), { cls: 'joined blank' }), foot),
  }
}

/** The private page on one side, in handwriting. What the club will read on the other, in print. */
export const share = k => {
  const { t, s, C2, btn, link, title, who, msg, longText, choose, text, radios, hand, empty, ch, chapters } = k
  const wrap = (body, cls = '') => k.page('share', 'reader', 'home', `<div class="wrap block ${cls}">${body}</div>`)
  const form = (o = {}) => { const c = o.club ?? C2.circle, words = o.text ?? s.first, at = o.at ?? ch(2)
    return wrap(`<div class="stack">${title(t('share.title'))}<p class="lead">${t('share.intro')}</p></div><div class="copying"><section class="mine"><div class="tag-row"><h2>${t('share.originalLabel')}</h2>${who('you')}</div><p><span class="here">${at}</span></p>${hand(words, 'thought')}</section>
<form class="bubble form" data-go="shared"><div class="tag-row"><h2>${t('share.copyLabel')}</h2>${who(o.pub ? 'all' : 'members')}</div>${o.bad ? msg(t('share.error'), 'bad') : ''}${choose('cl', t('share.clubLabel'), o.club ? [c.n] : [C2.circle.n, C2.slow.n], 0)}
${o.unsure ? `<p class="note strong">${t('share.sectionUnsure', { section: at })}</p>${choose('sc', t('share.sectionLabel'), [t('section.choose'), ...stops], 0, { err: o.missing && t('validation.sectionRequired') })}` : choose('sc', t('share.sectionLabel'), chapters(10), 2, { help: t('share.sectionMatched') })}
${text('ct', t('thread.titleLabel'), { optional: true, value: o.unsure ? '' : s.own[0] })}${longText('cb', t('share.textLabel'), { value: words, help: t('share.textHelp') })}${radios('aud', t('thread.audienceLabel'), [t('thread.audienceMembers'), t('thread.audiencePublic')], o.pub ? 1 : 0, t('thread.audiencePublicHelp'))}
<div class="row">${o.busy ? btn(t('share.publishing'), { busy: true }) : btn(t('share.publish', { club: c.n }), o.unsure ? { go: 'section-missing' } : { submit: true })}${btn(t('common.cancel'), { href: 'book.html', cls: 'sec' })}</div></form></div>`) }
  const unsure = { unsure: true, club: C2.long, text: s.slow, at: t('section.opening') }
  return {
    preview: form(), 'visible-to-everyone': form({ pub: true }), 'section-uncertain': form(unsure), 'section-missing': form({ ...unsure, missing: true }),
    'a-reflection': form({ ...unsure, text: s.final, at: t('journal.reflectionTag'), club: C2.circle }), publishing: form({ busy: true }), failed: form({ bad: true }),
    shared: wrap(`<section class="bubble big" role="status" tabindex="-1" data-focus><h1>${t('share.doneTitle', { club: C2.circle.n })}</h1><p class="lead">${t('share.doneBody', { section: ch(2) })}</p><div class="row">${btn(t('share.viewInClub'), { href: 'thread.html#your-copy' })}${link(t('reflection.backToBook'), { href: 'book.html' })}</div></section>`, 'form-page'),
    'no-club': wrap(empty('one', t('share.noClubTitle'), t('share.noClubBody'), btn(t('share.findClub'), { href: 'book.html' }) + btn(t('nav.createClub'), { href: 'create-club.html', cls: 'sec' }), 'h1')),
  }
}
