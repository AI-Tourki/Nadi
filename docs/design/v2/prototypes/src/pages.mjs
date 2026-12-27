import { copy, replies } from './copy.mjs'
const ART = '../assets/art'
const pic = (n, w, h) => `<img src="${ART}/${n}.webp" width="${w}" height="${h}" alt="">`

/** Two halves of one sheet. Apart while the second is unwritten, taped together once it is. */
const sheet = (k, first, second, o = {}) => `<div class="sheet ${o.cls ?? ''}">${o.tape ? `<p class="tape"><span>${o.tape}</span></p>` : ''}<div class="half one">${first}</div><div class="half two">${second}</div></div>`

export const home = k => {
  const { t, B, C, u, esc, btn, link, icon, cover, patch, mark, scrap, sparks, who, hand, L } = k, s = copy(k.ar)
  const collage = `<div class="collage" aria-hidden="true"><span class="p lime">${scrap(12, 300, 340, C.lime)}</span><span class="p blue">${scrap(31, 420, 400, C.blue)}</span><span class="p grid">${scrap(58, 240, 200, 'url(#squares)', { grain: false })}<span class="hand" lang="${L}">${s.note}</span></span><span class="art">${pic('many', 1040, 814)}</span>${sparks('lime-ink')}</div>`
  const hero = `<section class="hero"><div class="wrap"><div class="say"><h1 class="giant">${mark(s.headline)}</h1><p class="lead">${t('home.intro')}</p>
<form class="find" role="search" data-go="with-clubs"><label for="q">${t('home.searchLabel')}</label><div><input id="q" type="search" dir="auto" placeholder="${t('home.searchPlaceholder')}">${btn(t('home.searchButton'), { submit: true, ic: 'search' })}</div></form></div>${collage}</div></section>`
  const books = list => `<section class="wrap block"><div class="split"><h2>${t('home.booksTitle')}</h2>${link(t('home.allBooks'), { href: '#', go2: true })}</div><ul class="books">${list.map(b => `<li><a href="#">${cover(b)}<h3>${u(b.t)}</h3><span>${t('common.by', { author: b.a })}</span></a></li>`).join('')}</ul></section>`
  const clubCard = c => `<li class="club">${patch(c)}<div><h3><a href="club.html">${u(c.n)}</a></h3><p>${t('club.readsBook', { title: c.b.t })}</p><p class="note">${t('club.hostedBy', { host: c.h })}</p><p class="facts"><span>${icon(c.open ? 'people' : 'user')}${t(c.open ? 'participation.shortOpen' : 'participation.shortApproval')}</span><span>${k.clubLang(c)}</span>${k.sample}</p></div></li>`
  const clubs = `<section class="wrap block"><div class="split"><h2>${t('home.clubsTitle')}</h2>${link(t('home.allClubs'), { href: '#', go2: true })}</div><ul class="clubs">${[k.C2.slow, k.C2.circle, k.C2.road, k.C2.long].map(clubCard).join('')}</ul></section>`
  const none = `<section class="band blue"><div class="wrap"><div><h2 class="big">${t('home.noClubsTitle')}</h2><p class="lead">${t('home.noClubsBody')}</p>${btn(t('nav.createClub'), { href: '#', cls: 'paper' })}</div><span class="seat" aria-hidden="true">${scrap(77, 340, 300, C.lime)}${pic('one', 900, 800)}</span></div></section>`
  const twice = `<section class="room how"><div class="wrap"><h2 class="big">${mark(t('home.howTitle'), k.ar ? 'مرتين' : 'twice')}</h2>${sheet(k, `<div class="tag-row">${who('you')}</div>${hand(s.first, 'thought')}<p class="note">${t('home.howStart')}</p>`, `<p class="ask">${t('reflection.question')}</p><p class="note">${t('home.howEnd')}</p>`, { cls: 'joined' })}<p class="note">${t('home.howExampleNote')}</p></div></section>`
  const page = (...b) => k.page('home', 'guest', '', b.join(''))
  return { 'launch-day': page(hero, books([B.farm, B.rings, B.qalaq]), twice, none), 'with-clubs': page(hero, clubs, books([B.farm, B.kalila, B.rings, B.time, B.qalaq]), twice) }
}

export const club = k => {
  const { t, C, u, esc, btn, link, icon, patch, scrap, mk, mark, who, avatar, msg, way, select, area, dialog, close, prose, date } = k, s = copy(k.ar), S = k.C2
  const ch = n => n ? t('section.chapter', { number: n }) : t('section.beforeStart'), chapters = k.chapters(10)
  const head = c => `<header class="club-head"><div class="wrap">${patch(c, 'lg')}<div><h1>${u(c.n)}</h1><p class="lead">${t('club.readsBook', { title: c.b.t })} ${k.sample}</p><p class="facts"><span>${avatar(c.h)}${t('club.hostedBy', { host: c.h })}</span><span>${k.clubLang(c)}</span></p></div><div class="mine-status"><span class="chip">${icon('check')}${t('club.memberStatus')}</span>${link(t('club.leave'), { open: 'leave' })}</div></div></header>`
  const where = n => `<form class="mine" data-go="member"><div class="tag-row"><label for="where">${t('club.whereTitle')}</label>${who('you')}</div>${way(10, 0, n)}<div class="row">${select('where', chapters, n)}${btn(t('club.whereShow'), { submit: true, cls: 'sec' })}</div><p class="note">${t('club.whereHelp')}</p></form>`
  const by = (x, n, extra = '') => `<p class="by">${avatar(x[2])}<span>${u(x[2])}</span><span class="note">${extra}</span></p>`
  const lead = (x, n, r) => `<li class="lead-post"><article class="bubble"><p class="facts"><span class="here">${ch(n)}</span><span>${icon('pin')}${t('club.pinned')}</span></p><h3><a href="#discussion">${u(x[0])}</a></h3><p dir="auto">${esc(x[1])}</p></article>${by(x, n, t('club.replyCount', { count: r }))}</li>`
  const post = (x, n, r) => `<li><article class="bubble plain"><p class="facts"><span class="here">${ch(n)}</span></p><h3><a href="#discussion">${u(x[0])}</a></h3></article>${by(x, n, t('club.replyCount', { count: r }))}</li>`
  const later = from => `<section class="closed"><h2>${icon('shut')}${t('spoiler.later')}</h2><p>${t('spoiler.laterHelp')}</p><div class="row"><label class="vh" for="lat">${t('section.choose')}</label>${select('lat', chapters.slice(from + 1), 0)}${btn(t('spoiler.reveal', { section: ch(from + 1) }), { go: 'revealed', cls: 'paper' })}</div></section>`
  const talk = (n, items, o = {}) => `<section class="talk"><div class="split"><h2>${t('club.discussions')} <span class="upto">${t('club.upTo', { section: ch(n) })}</span></h2>${o.start === false ? '' : btn(t('club.startThread'), { href: '#', ic: 'pen' })}</div><p class="tag-row">${who('members')}</p>${o.note ? `<p>${o.note}</p>` : ''}${items ? `<ul class="posts">${items}</ul>` : o.empty}</section>`
  const rules = c => `<aside><section><h2>${t('club.rules')}</h2>${prose(c.l === 'ar' ? copy(true).rules : copy(false).rules, '')}</section><section><h2>${t('club.howItWorks')}</h2><p>${k.rules(c)}</p></section></aside>`
  const leave = c => dialog('leave', t('club.leaveTitle', { club: c.n }), `<p>${t('club.leaveBody')}</p>`, btn(t('club.leave'), { cls: 'bad', attrs: ' data-close' }) + close())
  const wrap = (c, main) => k.page('club', 'reader', 'discover', `${head(c)}<div class="wrap cols"><div class="main">${main}</div>${rules(c)}</div>${leave(c)}`)
  const three = lead(s.zero, 0, 4) + post(s.two, 2, 2) + post(s.one, 1, 1), O = S.circle
  const reply = ([n, x, d]) => `<li>${avatar(n)}<div><p class="by"><b>${u(n)}</b><time class="note" datetime="${d}">${date(d)}</time></p><p lang="${k.lang(x)}" dir="auto">${esc(x)}</p></div><details class="menu"><summary aria-label="${t('common.moreActions')}">${icon('dots')}</summary><div>${link(t('report.action'), { open: 'report' })}</div></details></li>`
  const thread = (o = {}) => k.page('club', 'reader', 'discover', `<div class="wrap thread"><p>${btn(u(O.n), { go: 'member', cls: 'back', ic: 'back' })}</p><article><div class="bubble"><p class="facts"><span class="here">${ch(2)}</span>${who('members')}</p><h1>${esc(s.two[0])}</h1><p class="lead" dir="auto">${esc(s.two[1])}</p></div>${by(s.two, 2, date('2026-10-03'))}</article>
<section><h2>${t('thread.replies')}</h2>${o.none ? `<p class="lead">${t('thread.noRepliesBody')}</p>` : `<ul class="replies">${replies.map(reply).join('')}</ul>`}<form class="reply" data-go="discussion">${o.bad ? msg(t('thread.replyError'), 'bad') : ''}<label for="rep">${t('thread.replyLabel')}</label>${area('rep', { rows: 3, value: o.bad ? s.failedReply : '' })}<p class="note">${t('thread.replySpoilerNote', { section: ch(2) })}</p>${btn(t('thread.reply'), { submit: true })}</form></section></div>${dialog('report', t('report.title'), `<p>${t('report.body')}</p>`, btn(t('report.submit'), { attrs: ' data-close' }) + close())}`)
  const empty = `<div class="empty"><span class="seat" aria-hidden="true">${scrap(77, 340, 300, C.lime)}${pic('one', 900, 800)}</span><div><h3 class="big">${t('club.emptyTitle')}</h3><p class="lead">${t('club.emptyBody')}</p>${btn(t('club.startThread'), { href: '#', ic: 'pen' })}</div></div>`
  return {
    member: wrap(O, where(2) + talk(2, three) + later(2)),
    'member-empty': wrap(O, where(1) + talk(1, '', { empty, start: false }) + later(1)),
    revealed: wrap(O, where(2) + `<section class="talk"><h2>${t('club.discussions')}</h2>${msg(t('spoiler.revealed', { section: ch(3) }), 'wait', link(t('spoiler.hideAgain'), { go: 'member' }))}<p>${t('spoiler.revealedEmpty', { section: ch(3) })}</p></section>` + later(3)),
    discussion: thread(), 'no-replies-yet': thread({ none: true }), 'reply-failed': thread({ bad: true }),
    'reply-only-long-name': wrap({ ...S.long, b: k.B.kalila }, where(2) + talk(2, lead(s.zero, 0, 4), { start: false, note: t('club.canReplyOnly') }) + later(2)),
    'load-failed': wrap(O, where(2) + `<section class="talk"><h2>${t('club.discussions')}</h2>${msg(t('club.errorTitle'), 'bad', btn(t('common.retry'), { go: 'member', cls: 'sec small' }))}</section>`),
  }
}

export const reflection = k => {
  const { t, B, cover, btn, link, mark, mk, who, msg, area, hand, dialog, close, date, way, sparks, esc } = k, s = copy(k.ar), ch = n => t('section.chapter', { number: n })
  const top = (from, saved) => `<header class="done"><span class="w">${cover(B.farm)}</span><div><p>${t('reflection.pageTitle')}</p><h1>${mark(t('reflection.finishedLine', { title: B.farm.t }), esc(B.farm.t))}</h1></div>${saved ? sparks() : ''}</header>${from === null ? '' : way(10, from, 10, [ch(from), t('section.end')])}`
  /** Both halves are set at the size the longer one needs, so neither thought outranks the other. */
  const size = text => text.length > 160 ? 'long' : 'thought'
  const first = (text = s.first, done) => `<article aria-labelledby="then"><div class="tag-row"><h2 id="then">${t('reflection.then', { section: ch(2) })}</h2>${who('you')}</div>${hand(text, size(text))}<footer class="note"><p>${t('reflection.writtenOn', { date: date('2026-09-14') })}</p>${done ? `<p>${t('reflection.originalKept')}</p>` : link(t('reflection.chooseAnother'), { open: 'choose' })}</footer></article>`
  const ask = (o = {}) => `<form data-go="together" aria-labelledby="ques"><h2 class="ask" id="ques">${o.q ?? t('reflection.question')}</h2>${o.bad ? msg(t('reflection.saveError'), 'bad') : ''}<div class="tag-row"><label for="ans">${o.label ?? t('reflection.answerLabel')}</label>${who('you')}</div>${area('ans', { value: o.value, ph: o.ph ?? t('reflection.answerPlaceholder'), rows: 4 })}<div class="row">${btn(t('reflection.save'), { submit: true })}${link(t('reflection.later'), { href: 'club.html' })}</div></form>`
  const last = (size = 'thought') => `<article aria-labelledby="now"><div class="tag-row"><h2 id="now">${t('reflection.now')}</h2>${who('you')}</div>${hand(s.final, size)}<footer class="note"><p>${t('reflection.writtenOn', { date: date('2026-10-25') })}</p>${link(t('reflection.edit'), { go: 'editing' })}</footer></article>`
  const choose = dialog('choose', t('reflection.chooseTitle'), `<fieldset><legend class="vh">${t('reflection.chooseTitle')}</legend>${[[s.first, t('reflection.earliest')], [s.second, '']].map(([x, tag], i) => `<label class="pick"><input type="radio" name="pick"${i ? '' : ' checked'}><span><b>${ch(2)}</b>${tag ? ` <span class="tag">${tag}</span>` : ''}${hand(x)}</span></label>`).join('')}</fieldset>`, btn(t('reflection.useThis'), { attrs: ' data-close' }) + close())
  const wrap = (...b) => k.page('reflection', 'reader', 'home', `<div class="room"><div class="wrap">${b.join('')}</div></div>`)
  const foot = `<div class="row foot">${link(t('reflection.backToBook'), { href: '#', cls: '' })}${link(t('reflection.shareReflection'), { href: '#' })}</div>`
  return {
    'look-back': wrap(top(2), sheet(k, first(), ask(), { cls: 'apart' }), choose),
    'save-failed': wrap(top(2), sheet(k, first(), ask({ bad: true, value: s.final }), { cls: 'apart' }), choose),
    together: wrap(top(2, true), msg(t('reflection.saved')), sheet(k, first(s.first, true), last(), { cls: 'joined arrive', tape: t('reflection.between', { count: 41 }) }), foot),
    editing: wrap(top(2), sheet(k, first(s.first, true), ask({ value: s.final }), { cls: 'joined' })),
    'long-thought': wrap(top(2, true), sheet(k, first(s.long, true), last(size(s.long)), { cls: 'joined', tape: t('reflection.between', { count: 41 }) }), foot),
    'no-earlier-thought': wrap(top(null), sheet(k, `<p class="lead">${t('reflection.none')}</p>`, ask({ q: t('reflection.noneBody'), label: t('reflection.firstLabel'), ph: ' ' }), { cls: 'apart blank' })),
    'original-deleted': wrap(top(null), sheet(k, `<p class="lead">${t('reflection.originalDeleted')}</p>`, last(), { cls: 'joined blank' }), foot),
  }
}
