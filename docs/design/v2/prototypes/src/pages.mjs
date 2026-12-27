// Guest home, reader home, Discover, adding a book.
const pic = (n, w, h) => `<img src="../assets/art/${n}.webp" width="${w}" height="${h}" alt="">`

/** Two halves of one sheet. Apart while the second is unwritten, taped together once it is. */
export const sheet = (first, second, o = {}) => `<div class="sheet ${o.cls ?? ''}">${o.tape ? `<p class="tape"><span>${o.tape}</span></p>` : ''}<div class="half one">${first}</div><div class="half two">${second}</div></div>`

/** Writing a private thought. The box is squared paper and the words are in handwriting from the first letter. */
export const composer = (k, o = {}) => {
  const { t, longText, choose, text, btn, who, chapters, msg } = k
  return `<form class="compose" data-go="${o.go ?? 'saved'}">${o.status ?? ''}${longText('thought', t('journal.textLabel'), { ph: t('journal.textPlaceholder'), value: o.value, rows: 3, err: o.err, cls: 'loud' })}
<div class="at">${o.own ? text('spot', t('book.customPlace'), { value: t('section.opening') }) : choose('at', t('journal.sectionLabel'), [...chapters(10), t('book.customPlace')], 2)}${o.busy ? btn(t('journal.saving'), { busy: true }) : btn(t('journal.save'), { submit: true })}</div>${o.quiet ? '' : `<p>${who('you')}</p>`}</form>`
}

export const home = k => {
  const { t, s, B, C, C2, btn, link, mark, scrap, sparks, who, hand, L } = k
  const collage = `<div class="collage" aria-hidden="true"><span class="p lime">${scrap(12, 300, 340, C.lime)}</span><span class="p blue">${scrap(31, 420, 400, C.blue)}</span><span class="p grid">${scrap(58, 240, 200, 'url(#squares)', { grain: false })}<span class="hand" lang="${L}">${s.note}</span></span><span class="art">${pic('many', 1040, 814)}</span>${sparks('lime-ink')}</div>`
  const hero = go => `<section class="hero"><div class="wrap"><div class="say"><h1 class="giant">${mark(s.headline)}</h1><p class="lead">${s.lead}</p>${btn(s.explore, { href: `discover.html#${go}`, cls: 'large' })}${k.search({ quiet: true }).replace('data-go="results"', 'data-to="discover.html#results"')}</div>${collage}</div></section>`
  const head = (name, more, href) => `<div class="split"><h2>${name}</h2>${link(more, { href, go2: true })}</div>`
  const books = list => `<section class="wrap block">${head(t('home.booksTitle'), t('home.allBooks'), 'discover.html')}${k.shelf(list, { href: 'book.html#guest' })}</section>`
  const clubs = `<section class="wrap block">${head(t('home.clubsTitle'), t('home.allClubs'), 'discover.html#clubs')}${k.clubCards([C2.slow, C2.circle, C2.road, C2.long])}</section>`
  const none = `<section class="band blue"><div class="wrap"><div><h2 class="big">${t('home.noClubsTitle')}</h2><p class="lead">${t('home.noClubsBody')}</p>${btn(t('nav.createClub'), { href: 'create-club.html#signed-out', cls: 'paper' })}</div><span class="seat" aria-hidden="true">${scrap(77, 340, 300, C.lime)}${pic('one', 900, 800)}</span></div></section>`
  const twice = `<section class="room how"><div class="wrap"><div class="stack"><h2 class="big">${mark(t('home.howTitle'), k.ar ? 'مرتين' : 'twice')}</h2><p class="lead">${s.journal}</p></div>${sheet(`<div class="tag-row">${who('you')}</div>${hand(s.first, 'thought')}<p class="note">${t('home.howStart')}</p>`, `<p class="ask">${t('reflection.question')}</p><p class="note">${t('home.howEnd')}</p>`, { cls: 'joined' })}<p class="note">${t('home.howExampleNote')}</p></div></section>`
  const page = (...b) => k.page('home', 'guest', '', b.join(''))
  return { 'launch-day': page(hero('no-clubs-yet'), books([B.farm, B.rings, B.qalaq]), twice, none), 'with-clubs': page(hero('clubs'), clubs, books([B.farm, B.kalila, B.rings, B.time, B.qalaq]), twice) }
}

export const readerHome = k => {
  const { t, s, B, C2, u, esc, btn, link, cover, way, msg, empty, hand, bars, ch, shelf, sample, who } = k
  const now = (o, how) => `<section class="room now"><div class="wrap"><div class="reading"><span class="w">${cover(B.farm, how)}</span><div><h2>${t('reader.currentBook')}</h2><h3><a href="book.html">${u(B.farm.t)}</a></h3><p>${t('progress.now', { section: ch(2) })}</p><p class="note">${t('progress.order', { current: 2, total: 10 })}</p></div>${way(10, 0, 2)}</div><div class="mine">${composer(k, o)}</div></div></section>`
  const beside = `<div class="wrap block pair"><section><h2>${t('reader.lastThought')}</h2><div class="mine note-paper"><p class="tag-row"><span class="here">${ch(2)}</span>${who('you')}</p>${hand(s.second)}</div>${link(t('reader.openBook'), { href: 'book.html' })}</section><section><h2>${t('reader.clubsTitle')}</h2><ul class="lines">${[[C2.slow, 'reader.clubNew'], [C2.circle, 'reader.clubQuiet'], [C2.long, 'club.pendingTitle']].map(([c, x], i) => `<li class="news${i ? '' : ' fresh'}"><a href="club.html">${u(c.n)}</a><span class="note">${t(x)}</span></li>`).join('')}</ul>${sample}</section></div>`
  const row = (name, list, how) => `<section class="wrap block"><h2>${name}</h2>${shelf(list, { how })}</section>`
  const want = how => row(t('reader.wantTitle'), [B.rings, B.kalila, B.time, B.qalaq], how)
  const wrap = b => k.page('reader-home', 'reader', 'home', `<h1 class="vh">${t('reader.title')}</h1>${b}`)
  const all = (o = {}, how) => wrap(now(o, how) + beside + want(how))
  return {
    reading: all(), saving: all({ value: s.first, busy: true }),
    saved: all({ status: msg(t('journal.saved', { section: ch(2) })) }),
    'save-failed': all({ value: s.first, status: msg(t('journal.saveError'), 'bad') }),
    'nothing-written': all({ err: t('validation.textRequired') }),
    'covers-coming': all({}, 'coming'),
    'finished-thought-waiting': wrap(`<section class="room waiting"><div class="wrap"><span class="w">${cover(B.farm)}</span><div><h2 class="big">${t('reader.finishedTitle')}</h2><p class="lead">${t('reader.finishedBody', { title: B.farm.t })}</p>${btn(t('reader.finishedAction'), { href: 'reflection.html', cls: 'large' })}</div></div></section><section class="wrap block"><h2>${t('reader.noneTitle')}</h2><p class="lead">${t('reader.noneBody')}</p></section>${want()}${row(t('status.finished'), [B.farm])}`),
    'nothing-open': wrap(`<section class="wrap block"><h2 class="big">${t('reader.noneTitle')}</h2><p class="lead">${t('reader.noneBody')}</p></section>${want()}`),
    'first-visit': wrap(`<div class="wrap block">${empty('gap', t('reader.emptyTitle'), t('reader.emptyBody'), btn(t('home.searchLabel'), { href: 'discover.html', ic: 'search' }))}</div>`),
    'load-failed': wrap(`<div class="wrap block">${k.failed(t('reader.errorTitle'), t('reader.errorBody'), 'reading')}</div>`),
  }
}

export const discover = k => {
  const { t, s, B, C2, btn, link, title, search, tabs, shelf, clubCards, empty, choose, cover, bars } = k
  const q = k.ar ? 'مزرعه' : 'animal', missing = k.ar ? 'مدن الملح' : 'Cities of Salt'
  const wrap = (tab, body, o = {}) => k.page('discover', o.user ?? 'guest', 'discover', `<div class="wrap block find-page"><div class="find-head">${title(t('discover.title'))}${search({ q: o.q })}</div>${tabs(t('discover.title'), [[t('discover.tabBooks'), o.q ? 'results' : 'books', tab === 'books'], [t('discover.tabClubs'), 'clubs', tab === 'clubs']])}${body}</div>`)
  const lng = `<div class="narrow-field">${choose('lng', t('discover.filterLanguage'), [t('discover.filterAny'), t('language.arName'), t('language.enName')], 0)}</div>`
  const add = `<p>${t('discover.missingPrompt')} ${link(t('addBook.title'), { href: 'add-book.html' })}</p>`, make = btn(t('nav.createClub'), { href: 'create-club.html', cls: 'sec' })
  const all = [B.farm, B.kalila, B.rings, B.time, B.qalaq], found = n => `<p role="status" class="lead">${t('discover.resultsFor', { query: q })}: ${t('discover.bookCount', { count: n })}</p>`
  return {
    books: wrap('books', shelf(all, { h: 'h2', href: 'book.html#guest' })),
    'books-signed-in': wrap('books', shelf(all, { h: 'h2' }) + add, { user: 'reader' }),
    results: wrap('books', found(1) + shelf([B.farm], { h: 'h2', href: 'book.html#guest' }), { q }),
    searching: wrap('books', `<p role="status" class="lead">${t('discover.loading')}</p><ul class="books" aria-hidden="true">${['a1', 'b7', 'c3'].map(id => `<li>${cover({ id, t: '', a: '' }, 'coming')}${bars(75, 45)}</li>`).join('')}</ul>`, { q }),
    'covers-coming': wrap('books', shelf(all, { h: 'h2', how: 'coming', href: 'book.html#guest' })),
    'no-results': wrap('books', empty('gap', t('discover.emptyTitle'), t('discover.emptyBody'), btn(t('discover.addMissing'), { href: 'add-book.html' })), { user: 'reader', q: missing }),
    'no-results-signed-out': wrap('books', empty('gap', t('discover.emptyTitle'), t('discover.emptyGuestBody'), btn(t('discover.signInToAdd'), { href: 'sign-in.html' })), { q: missing }),
    clubs: wrap('clubs', lng + clubCards([C2.slow, C2.circle, C2.road, C2.long], { h: 'h2' }) + `<p>${make}</p>`),
    'no-clubs-yet': wrap('clubs', empty('one', t('home.noClubsTitle'), t('discover.clubsEmptyBody'), btn(t('nav.createClub'), { href: 'create-club.html#signed-out' }) + link(t('home.allBooks'), { href: 'discover.html' }))),
    'no-club-matches': wrap('clubs', lng + empty('one', t('discover.clubsEmptyTitle'), t('discover.clubsEmptyBody'), btn(t('nav.createClub'), { href: 'create-club.html' })), { user: 'reader', q: missing }),
    'load-failed': wrap('books', k.failed(t('discover.errorTitle'), t('discover.errorBody'), 'results'), { q }),
  }
}

/** How a book is divided. Used while adding a book and later on its page. */
export const division = (k, kind = 0, o = {}) => {
  const { t, radios, text, longText, check } = k
  return radios('div', t('addBook.sectionsLegend'), [t('addBook.sectionsChapters'), t('addBook.sectionsNamed'), ...(o.later ? [] : [t('addBook.sectionsUnknown')])], kind)
    + (kind === 0 ? `<div class="narrow-field">${text('cc', t('addBook.chapterCount'), { mode: 'numeric', dir: 'ltr', value: o.count ?? '10', err: o.err })}</div>` : kind === 1 ? longText('sn', t('addBook.sectionNames'), { rows: 4, value: o.names }) + check('rv', t('section.mayReveal')) : '')
}

export const addBook = k => {
  const { t, s, B, u, btn, title, text, msg, cover } = k
  const wrap = (top, o = {}) => k.page('add-book', 'reader', 'discover', `<div class="wrap block form-page"><div class="stack">${title(t('addBook.title'))}<p class="lead">${t('addBook.intro')}</p></div>${top}<form data-go="is-it-this-one">${text('ta', t('addBook.titleAr'), { value: o.blank ? '' : k.ar ? 'مزرعة الحيوانات' : '', err: o.blank && t('validation.titleRequired') })}${text('te', t('addBook.titleEn'), { value: o.blank || k.ar ? '' : 'The Animal Farm' })}<div class="duo">${text('aa', t('addBook.authorAr'), { optional: true })}${text('ae', t('addBook.authorEn'), { optional: true })}</div>${division(k, o.kind, { err: o.blank && t('validation.numberRange', { min: 1, max: 200 }), count: o.blank ? '' : '10', names: o.names })}<div class="row">${o.busy ? btn(t('addBook.submitting'), { busy: true }) : btn(t('addBook.submit'), { submit: true })}${btn(t('common.cancel'), { href: 'discover.html', cls: 'sec' })}</div></form></div>`)
  const same = `<section class="card" role="status" tabindex="-1" data-focus><h2>${t('addBook.similarTitle')}</h2><p>${t('addBook.similarBody')}</p><div class="found"><span class="w">${cover(B.farm)}</span><div><h3>${u(B.farm.t)}</h3><p class="note">${u(B.farm.t2)}</p><p class="note">${t('common.by', { author: B.farm.a })}</p>${btn(t('addBook.useThis'), { href: 'book.html#not-on-shelf', cls: 'small' })}</div></div>${btn(t('addBook.different'), { cls: 'sec', go: 'adding' })}</section>`
  return {
    form: wrap(''), 'named-sections': wrap('', { kind: 1, names: k.ar ? 'التمهيد\nالقسم الأول\nالخاتمة' : 'Prologue\nPart one\nEpilogue' }), 'not-sure-yet': wrap('', { kind: 2 }),
    'missing-fields': wrap('', { blank: true }), 'is-it-this-one': wrap(same), adding: wrap('', { busy: true }), failed: wrap(msg(t('addBook.error'), 'bad')),
  }
}
