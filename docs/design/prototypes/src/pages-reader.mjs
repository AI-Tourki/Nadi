const copy = ar => ar ? {
  first: 'أثق بالخنازير حتى الآن. تُرى، هل سأغيّر رأيي؟',
  second: 'الحليب اختفى ولم يسأل أحد بجدية. لماذا مرّ الأمر هكذا؟',
  final: 'لا. وأكثر ما يزعجني أنني لاحظت الحليب وقتها، ثم وجدت له عذرًا.',
  firstRings: 'أريد أن أبقى في الشاير فصلًا آخر قبل أن يبدأ الطريق.',
} : {
  first: 'I trust the pigs so far. I wonder if I’ll change my mind.',
  second: 'The milk disappeared and nobody really asked. Why did that pass so easily?',
  final: 'No. What bothers me most is that I noticed the milk at the time, then found an excuse for it.',
  firstRings: 'I’d like one more chapter in the Shire before the road begins.',
}

export const composer = (k, o = {}) => {
  const { t, field, area, select, btn, who, msgBox, chapters } = k
  return `<form class="stack" data-go="${o.go ?? 'saved'}">${o.status ?? ''}
${field('thought', t('journal.textLabel'), area('thought', { ph: t('journal.textPlaceholder'), value: o.value, keep: o.keep, invalid: o.invalid }), { err: o.invalid })}
<div class="row" style="align-items:end"><div class="grow" style="min-inline-size:8rem">${o.custom ? field('place', t('book.customPlace'), k.input('place', { value: t('section.opening') })) : field('at', t('journal.sectionLabel'), select('at', chapters(10), 2))}</div>${btn(t('journal.save'), { submit: true })}</div>
${o.quiet ? '' : `<div>${who('you')}</div>`}</form>`
}

export const home = (k, page) => {
  const { t, B, C, OLD, bookCard, clubRow, btn, link, empty, line, who } = k
  const hero = `<div class="hero"><div class="wrap"><div class="hero-text stack g2"><div class="stack"><h1 class="display">${t('home.title')}</h1><p class="read measure">${t('home.intro')}</p></div>
<form class="finder" role="search"><label for="q" style="font-size:1.125rem">${t('home.searchLabel')}</label><div class="go"><input id="q" type="search" dir="auto" placeholder="${t('home.searchPlaceholder')}">${btn(t('home.searchButton'), { href: 'discover.html#results', ic: 'search' })}</div>
<p class="note">${t('home.searchExamples')} ${[B.farm, B.rings, B.qalaq].map(b => `<a href="discover.html#results" style="display:inline-block;padding-block:.6rem;margin-inline-end:.6rem">${k.u(b.t)}</a>`).join('')}</p></form></div>
<img class="hero-shelf" src="${OLD}/shelf.svg" alt=""></div></div>`
  const books = `<section class="stack g2"><div class="row between"><h2>${t('home.booksTitle')}</h2>${link(t('home.allBooks'), { href: 'discover.html' })}</div><ul class="books">${[B.farm, B.rings, B.qalaq].map(b => bookCard(b, 'h3', 'book.html#guest')).join('')}</ul></section>`
  const twice = `<section class="stack g2"><h2>${t('home.howTitle')}</h2><div>${line(10, 2, 10)}<div class="twice"><div class="panel private stack"><p>${t('home.howStart')}</p><p class="read" style="font-size:1.625rem">${t('home.howExample')}</p><p class="note">${t('home.howExampleNote')}</p></div><div class="panel sheet stack"><p>${t('home.howEnd')}</p></div></div></div></section>`
  const wrap = clubs => page('guest', '', `${hero}<div class="wrap stack" style="--gap:4rem;padding-block:3rem 5rem">${books}${clubs}${twice}</div>`, { bare: true })
  return {
    'with-clubs': wrap(`<section class="stack g2"><div class="row between"><h2>${t('home.clubsTitle')}</h2>${link(t('home.allClubs'), { href: 'discover.html#clubs' })}</div><ul class="rows">${[C.slow, C.circle, C.long].map(c => clubRow(c)).join('')}</ul></section>`),
    'launch-day-no-clubs': wrap(`<section>${empty('club-empty', t('home.noClubsTitle'), t('home.noClubsBody'), btn(t('nav.createClub'), { href: 'create-club.html#signed-out', cls: 'sec' }))}</section>`),
  }
}

export const discover = (k, page) => {
  const { t, B, C, bookCard, clubRow, btn, link, empty, field, input, select, radios, msgBox, skeleton, cover } = k
  const head = (tab, q = '', sum = '') => `<div class="stack g2"><h1>${t('discover.title')}</h1><form class="finder" role="search" data-go="results"><label for="q">${t('home.searchLabel')}</label><div class="go"><input id="q" type="search" dir="auto" value="${q}" placeholder="${t('home.searchPlaceholder')}">${btn(t('home.searchButton'), { submit: true, ic: 'search' })}</div></form>
<div class="subnav">${['books', 'clubs'].map((x, i) => `<button type="button" data-go="${x === 'books' ? (q ? 'results' : 'books') : 'clubs'}"${tab === x ? ' aria-current="true"' : ''}>${t('discover.tab' + ['Books', 'Clubs'][i])}</button>`).join('')}</div>${sum}</div>`
  const wrap = (b, u = 'guest') => page(u, 'discover', `<div class="stack g2">${b}</div>`)
  const q = k.ar ? 'مزرعه' : 'animal', q2 = k.ar ? 'مدن الملح' : 'Cities of Salt'
  const add = extra => `<div class="measure stack g2"><div class="stack"><h1>${t('addBook.title')}</h1><p>${t('addBook.intro')}</p></div>${extra}<form class="stack g2" data-go="similar">
${field('ta', t('addBook.titleAr'), input('ta', { value: k.ar ? 'مزرعة الحيوانات' : '' }))}${field('te', t('addBook.titleEn'), input('te', { value: k.ar ? '' : 'The Animal Farm' }))}${field('aa', t('addBook.authorAr'), input('aa'), { optional: true })}${field('ae', t('addBook.authorEn'), input('ae'), { optional: true })}
${radios('div', t('addBook.sectionsLegend'), [t('addBook.sectionsChapters'), t('addBook.sectionsNamed'), t('addBook.sectionsUnknown')])}${field('cc', t('addBook.chapterCount'), input('cc', { mode: 'numeric', value: '10', dir: 'ltr' }))}
<div class="row">${btn(t('addBook.submit'), { submit: true })}${btn(t('common.cancel'), { go: 'books', cls: 'sec' })}</div></form></div>`
  return {
    books: wrap(`${head('books')}<ul class="books">${[B.farm, B.rings, B.qalaq].map(b => bookCard(b, 'h2', 'book.html#guest')).join('')}</ul>`),
    clubs: wrap(`${head('clubs')}<div style="max-inline-size:16rem">${field('lng', t('discover.filterLanguage'), select('lng', [t('discover.filterAny'), t('language.arName'), t('language.enName')], 0))}</div><ul class="rows">${[C.slow, C.circle, C.road, C.long].map(c => clubRow(c, 'h2')).join('')}</ul>`),
    results: wrap(`${head('books', q, `<p role="status">${t('discover.resultsFor', { query: q })}: ${t('discover.bookCount', { count: 1 })}</p>`)}<ul class="books">${bookCard(B.farm, 'h2', 'book.html#guest')}</ul>`),
    loading: wrap(`${head('books', q, `<p role="status">${t('discover.loading')}</p>`)}<ul class="books" aria-hidden="true">${'<li><span class="skel" style="aspect-ratio:2/3;block-size:auto"></span><span class="skel" style="margin-block-start:.75rem;inline-size:70%"></span></li>'.repeat(3)}</ul>`),
    'no-results': wrap(`${head('books', q2)}${empty('shelf-gap', t('discover.emptyTitle'), t('discover.emptyBody'), btn(t('discover.addMissing'), { go: 'add-book' }))}`, 'reader'),
    'no-results-signed-out': wrap(`${head('books', q2)}${empty('shelf-gap', t('discover.emptyTitle'), t('discover.emptyGuestBody'), btn(t('discover.signInToAdd'), { href: 'sign-in.html' }))}`),
    'no-clubs': wrap(`${head('clubs')}${empty('club-empty', t('discover.clubsEmptyTitle'), t('discover.clubsEmptyBody'), btn(t('nav.createClub'), { href: 'create-club.html' }))}`, 'reader'),
    error: wrap(`${head('books', q)}${msgBox(t('discover.errorTitle'), 'bad', `<p>${t('discover.errorBody')}</p>${btn(t('common.retry'), { go: 'results', cls: 'sec small' })}`)}`),
    'add-book': wrap(add(''), 'reader'),
    similar: wrap(add(`<div class="panel sheet stack" tabindex="-1" data-focus role="status"><h2>${t('addBook.similarTitle')}</h2><p>${t('addBook.similarBody')}</p><div class="row" style="flex-wrap:nowrap;align-items:start"><span class="w-xs">${cover(B.farm, 'xs')}</span><div class="stack g05"><p class="read"><b>${k.esc(B.farm.t)}</b> ${k.u(B.farm.t2)}</p><p class="note soft">${t('common.by', { author: B.farm.a })}</p></div></div><div class="row">${btn(t('addBook.useThis'), { href: 'book.html#not-on-shelf' })}${btn(t('addBook.different'), { cls: 'sec', go: 'add-failed' })}</div></div>`), 'reader'),
    'add-failed': wrap(add(msgBox(t('addBook.error'), 'bad')), 'reader'),
  }
}

export const readerHome = (k, page) => {
  const { t, B, C, u, cover, btn, link, line, msgBox, empty, bookCard, skeleton, sample } = k, s = copy(k.ar)
  const current = o => `<section class="stack"><h2>${t('reader.currentBook')}</h2><div class="cols a" style="align-items:start"><div class="panel private stack" style="--gap:1.25rem;order:0">
<div class="row" style="flex-wrap:nowrap;align-items:start"><span class="w-s">${cover(B.farm)}</span><div class="grow stack g05"><h3 style="font-size:var(--text-title)"><a class="t-link" href="book.html">${k.esc(B.farm.t)}</a></h3><p>${t('progress.now', { section: t('section.chapter', { number: 2 }) })}</p><p class="note">${t('progress.order', { current: 2, total: 10 })}</p></div></div>
<div>${line(10, 2)}</div>${composer(k, o)}</div>
<div class="stack g2"><section class="stack"><h3>${t('reader.lastThought')}</h3><div class="entry"><span class="at">${t('section.chapter', { number: 2 })}</span><p class="read">${s.second}</p></div>${link(t('reader.openBook'), { href: 'book.html' })}</section>
<section class="stack"><h3>${t('reader.clubsTitle')}</h3><ul class="rows"><li><a class="t-link read" href="club.html#member">${u(C.slow.n)}</a> ${sample}<p class="note soft">${t('reader.clubNew')}</p></li></ul></section></div></div></section>`
  const want = `<section class="stack g2"><h2>${t('reader.wantTitle')}</h2><ul class="books">${[B.rings, B.qalaq].map(b => bookCard(b)).join('')}</ul></section>`
  const wrap = b => page('reader', 'home', `<h1 class="vh">${t('reader.title')}</h1><div class="stack g3">${b}</div>`)
  return {
    reading: wrap(current({}) + want),
    saved: wrap(current({ keep: false, status: `<div tabindex="-1" data-focus>${msgBox(t('journal.saved', { section: t('section.chapter', { number: 2 }) }))}</div>` }) + want),
    'save-failed': wrap(current({ value: s.first, status: msgBox(t('journal.saveError'), 'bad') }) + want),
    'nothing-written': wrap(current({ invalid: t('validation.textRequired') }) + want),
    'finished-thought-waiting': wrap(`<section class="panel private stack g2"><div class="row" style="flex-wrap:nowrap;align-items:start"><span class="w-s">${cover(B.farm)}</span><div class="stack grow"><h2>${t('reader.finishedTitle')}</h2><p>${t('reader.finishedBody', { title: B.farm.t })}</p></div></div>${btn(t('reader.finishedAction'), { href: 'reflection.html' })}</section>${want}`),
    'nothing-open': wrap(`<section class="stack"><h2>${t('reader.noneTitle')}</h2><p>${t('reader.noneBody')}</p></section>${want}`),
    'first-visit': wrap(empty('shelf-gap', t('reader.emptyTitle'), t('reader.emptyBody'), btn(t('home.searchLabel'), { href: 'discover.html', ic: 'search' }))),
    loading: wrap(`<div class="panel private stack" aria-busy="true"><p role="status">${t('common.loading')}</p>${skeleton(60, 90, 40)}<span class="skel" style="block-size:7rem"></span></div>`),
    error: wrap(msgBox(t('reader.errorTitle'), 'bad', `<p>${t('reader.errorBody')}</p>${btn(t('common.retry'), { go: 'reading', cls: 'sec small' })}`)),
  }
}

export const book = (k, page) => {
  const { t, B, C, u, cover, btn, link, line, who, seg, msgBox, empty, clubRow, dialog, closeBtn, more, field, area, chapters, sample } = k, s = copy(k.ar)
  const head = (b, status, count) => `<header class="book-head"><span class="w-s">${cover(b, '', true)}</span><div class="stack g05"><h1 lang="${k.lang(b.t)}">${k.esc(b.t)}</h1>${b.t2 ? `<p class="read soft">${u(b.t2)}</p>` : ''}<p>${t('common.by', { author: b.a })}</p><p class="note soft">${count}</p></div>${status ? `<div class="status stack g05">${status}</div>` : ''}</header>`
  const status = i => `<div style="max-inline-size:26rem" class="stack g05">${seg('st', t('status.label'), [t('status.want'), t('status.reading'), t('status.finished')], i)}</div>`
  const clubs = list => `<section class="panel shared stack"><div class="row between"><h2>${t('book.clubsTitle')}</h2>${who('all')}</div>${list.length ? `<p>${t('book.clubsNote')}</p><ul class="rows">${list.map(c => clubRow(c, 'h3', false)).join('')}</ul>${link(t('nav.createClub'), { href: 'create-club.html' })}` : `<h3>${t('book.clubsEmptyTitle')}</h3><p>${t('book.clubsEmptyBody')}</p>${btn(t('nav.createClub'), { href: 'create-club.html', cls: 'sec' })}`}</section>`
  const entry = (n, text, extra = '', id = 'del') => `<li class="entry"><div class="row between" style="flex-wrap:nowrap"><span class="at">${n}</span>${more(link(t('common.edit'), { go: 'editing' }) + link(t('journal.share'), { href: 'share.html' }) + link(t('common.delete'), { open: id, cls: 'bad' }))}</div><p class="read">${text}</p>${extra}</li>`
  const ch = n => t('section.chapter', { number: n })
  const dels = dialog('del', t('journal.deleteTitle'), `<p>${t('journal.deleteBody')}</p>`, btn(t('common.delete'), { cls: 'bad', go: 'journal-empty' }) + closeBtn()) + dialog('del2', t('journal.deleteTitle'), `<p>${t('journal.deleteSharedBody')}</p>`, btn(t('common.delete'), { cls: 'bad', go: 'journal-empty' }) + closeBtn()) + dialog('rm', t('status.removeTitle', { title: B.farm.t }), `<p>${t('status.removeBody', { count: 2 })}</p>`, btn(t('status.removeConfirm'), { cls: 'bad', go: 'not-on-shelf' }) + closeBtn())
  const entries = `<ul class="rows">${entry(ch(2), s.second)}${entry(ch(2), s.first, `<p class="note">${t('journal.shared', { club: C.slow.n })}. <a href="thread.html#own-copy">${t('journal.viewCopy')}</a></p>`, 'del2')}</ul>`
  const journal = (inner, o = {}) => `<section class="panel private stack" style="--gap:1.25rem"><div class="row between"><h2>${t('journal.title')}</h2>${who('you')}</div>${o.line === false ? '' : `<div class="stack g05"><div class="row between"><p>${t('progress.now', { section: ch(2) })}</p>${link(t('common.change'), { open: 'place' })}</div>${line(10, 2)}</div>`}${inner}<p class="note">${t('journal.privateNote')}</p></section>`
  const place = dialog('place', t('progress.label'), field('pl', t('section.choose'), k.select('pl', chapters(10), 2)) + `<p class="note soft">${t('progress.private')}</p>`, btn(t('progress.update'), { go: 'reading' }) + btn(t('progress.finishBook'), { href: 'reflection.html', cls: 'sec' }) + closeBtn())
  const wrap = (user, h, left, right) => page(user, 'discover', `<div class="stack g2">${h}<div class="cols a" style="align-items:start">${left}${right}</div></div>`)
  const n10 = t('book.sectionCount', { count: 10 }), two = [C.slow, C.circle]
  const full = body => wrap('reader', head(B.farm, status(1) + `<div class="row">${link(t('status.remove'), { open: 'rm' })}</div>`, n10), journal(body) + place + dels, clubs(two))
  return {
    reading: full(composer(k, { quiet: true }) + entries),
    saved: full(composer(k, { quiet: true, keep: false, status: `<div tabindex="-1" data-focus>${msgBox(t('journal.saved', { section: ch(2) }))}</div>` }) + entries),
    editing: full(`<form class="stack" data-go="reading" tabindex="-1" data-focus>${field('ed', t('journal.editTitle'), area('ed', { value: s.first, rows: 4 }))}<p class="note">${t('journal.editNote')}</p><div class="row">${btn(t('common.save'), { submit: true })}${btn(t('common.cancel'), { cls: 'sec', go: 'reading' })}</div></form>`),
    'journal-empty': wrap('reader', head(B.farm, status(1), n10), journal(`<div class="stack g05"><h3>${t('journal.emptyTitle')}</h3><p>${t('journal.emptyBody')}</p></div>${composer(k, { quiet: true })}`) + place, clubs([])),
    'not-on-shelf': wrap('reader', head(B.farm, btn(t('status.add'), { go: 'journal-empty' }), n10), `<section class="stack">${empty('journal-empty', t('book.guestTitle'), t('book.guestBody'))}</section>`, clubs(two)),
    guest: wrap('guest', head(B.farm, '', n10), `<section>${empty('journal-empty', t('book.guestTitle'), t('book.guestBody'), btn(t('book.guestAction'), { href: 'sign-in.html' }))}</section>`, clubs(two)),
    finished: wrap('reader', head(B.farm, status(2), n10), `<section class="panel private stack"><div class="row between"><h2>${t('journal.title')}</h2>${who('you')}</div><p>${t('book.reflectionReady')}</p>${btn(t('reader.finishedAction'), { href: 'reflection.html' })}${entries}</section>${dels}`, clubs(two)),
    'named-sections': wrap('reader', head(B.qalaq, status(1), t('book.sectionsUnset')), journal(`<p>${t('book.noSections')}</p>${composer(k, { custom: true, quiet: true })}`, { line: false }), clubs([C.long])),
    'not-found': page('guest', 'discover', empty('shelf-gap', t('book.notFoundTitle'), t('book.notFoundBody'), btn(t('home.searchLabel'), { href: 'discover.html', ic: 'search' }), 'h1')),
  }
}

export const reflection = (k, page) => {
  const { t, B, cover, btn, link, line, who, msgBox, area, field, dialog, closeBtn, date } = k, s = copy(k.ar), ch = n => t('section.chapter', { number: n })
  const top = `<header class="row" style="flex-wrap:nowrap;gap:1rem"><span class="w-xs">${cover(B.farm, 'xs')}</span><div class="grow"><p class="soft">${t('reflection.pageTitle')}</p><h1 style="font-size:var(--text-title)">${t('reflection.finishedLine', { title: B.farm.t })}</h1></div></header>`
  const then = o => `<article class="leaf then" aria-labelledby="then"><h2 id="then" class="who" style="font:600 1rem/1.5 var(--font-ui)">${t('reflection.then', { section: ch(2) })}</h2><p class="thought">${o?.long ?? s.first}</p><div class="meta stack g05 note"><p>${t('reflection.writtenOn', { date: date('2026-09-14') })}</p>${o?.done ? `<p>${t('reflection.originalKept')}</p>` : link(t('reflection.chooseAnother'), { open: 'choose' })}</div></article>`
  const write = o => `<form class="leaf now" data-go="${o?.go ?? 'together'}" aria-labelledby="ques"><h2 id="ques" class="question">${t('reflection.question')}</h2>${o?.status ?? ''}<div class="field"><label for="ans" class="note soft">${t('reflection.answerLabel')}</label>${area('ans', { value: o?.value, ph: t('reflection.answerPlaceholder'), rows: 4 })}</div><div class="row">${btn(t('reflection.save'), { submit: true })}${link(t('reflection.later'), { href: 'book.html#finished' })}</div><div>${who('you')}</div></form>`
  const now = `<article class="leaf now" aria-labelledby="now"><h2 id="now" style="font:600 1rem/1.5 var(--font-ui)">${t('reflection.now')}</h2><p class="thought">${s.final}</p><div class="meta stack g05 note"><p>${t('reflection.writtenOn', { date: date('2026-10-25') })}</p>${link(t('reflection.edit'), { go: 'editing-reflection' })}</div></article>`
  const gap = `<p class="gap-label">${t('reflection.between', { count: 41 })}</p>`
  const spread = (a, b, g = '', l = line(10, 2, 10)) => `<div class="spread">${l}${a}${g}${b}</div>`
  const choose = dialog('choose', t('reflection.chooseTitle'), `<div class="opts">${[[s.first, t('reflection.earliest')], [s.second, '']].map(([x, tag], i) => `<label class="opt"><input type="radio" name="pick"${i ? '' : ' checked'}><span><span class="note" style="font-weight:600;color:var(--color-fig)">${ch(2)}</span> ${tag ? `<span class="tag">${tag}</span>` : ''}<span class="read" style="display:block">${x}</span></span></label>`).join('')}</div>`, btn(t('reflection.useThis'), { go: 'look-back' }) + closeBtn())
  const wrap = b => page('reader', 'home', `<div class="stack g2">${top}${b}</div>`)
  const long = k.ar ? 'أثق بالخنازير حتى الآن. تعلّموا القراءة، ونظّموا العمل، ويتكلمون كأنهم فكّروا في كل شيء قبل غيرهم. لكنني ألاحظ أنني أقول «حتى الآن»، وأن أحدًا لم يسأل أين ذهب الحليب. تُرى، هل سأغيّر رأيي حين أصل إلى النهاية، أم سأجد لهم عذرًا في كل مرة؟' : 'I trust the pigs so far. They learned to read, they organised the work, and they talk as if they thought everything through before anyone else did. But I notice I keep saying “so far”, and nobody asked where the milk went. I wonder if I’ll change my mind by the end, or keep finding excuses for them.'
  const foot = `<div class="row">${link(t('reflection.backToBook'), { href: 'book.html#finished' })}${link(t('reflection.shareReflection'), { href: 'share.html' })}</div>`
  return {
    'look-back': wrap(spread(then(), write()) + choose),
    'save-failed': wrap(spread(then(), write({ value: s.final, status: msgBox(t('reflection.saveError'), 'bad') })) + choose),
    together: wrap(`<div tabindex="-1" data-focus>${msgBox(t('reflection.saved'))}</div>${spread(then({ done: true }), now, gap)}${foot}`),
    'editing-reflection': wrap(spread(then({ done: true }), write({ value: s.final }))),
    'long-thought': wrap(spread(then({ long }), write()) + choose),
    'no-earlier-thought': wrap(spread(`<div class="leaf then"><p class="thought">${t('reflection.none')}</p></div>`, `<form class="leaf now" data-go="together"><h2 class="question">${t('reflection.noneBody')}</h2><div class="field"><label for="ans" class="note soft">${t('reflection.firstLabel')}</label>${area('ans', { rows: 4 })}</div><div class="row">${btn(t('reflection.save'), { submit: true })}${link(t('reflection.later'), { href: 'book.html#finished' })}</div><div>${who('you')}</div></form>`, '', line(10, 10))),
    'original-deleted': wrap(spread(`<div class="leaf then"><p>${t('reflection.originalDeleted')}</p></div>`, now, '', line(10, 10)) + foot),
  }
}
