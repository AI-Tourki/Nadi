import { kit as v1 } from '../../../prototypes/src/kit.mjs'
import { copy } from './copy.mjs'
import { C, depth, hash, inks, poster, scrap, sparks } from './shapes.mjs'

const REAL = '../../../../../public/art/covers'
export const kit = (L, messages) => {
  const k = v1(L, messages), { t, esc, u, lang, ar } = k, s = copy(ar), other = ar ? 'en' : 'ar'
  const own = { pen: 'M4 20l1-5L16.500 3.500l4 4L9 19zM14 6l4 4', shut: 'M2.500 9c2.500 3.800 5.700 5.700 9.500 5.700S19 12.800 21.500 9M12 14.700V18.500M6.700 13.400L5 16.800M17.300 13.400L19 16.800' }
  const icon = (n, c = '') => own[n] ? `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${own[n]}"/></svg>` : k.icon(n, c)

  /* the marker */
  // One letter is too narrow for a stroke to have two ends.
  const mk = (x, how = 'under') => [...x].length < 2 ? x : `<span class="mk ${how} ${depth(x)}">${x}</span>`
  /** Marks a phrase inside a message, or everything in [[ ]]. A phrase that is not there stops the build. */
  const mark = (x, phrase, how) => {
    if (x.includes('[[')) return x.replace(/\[\[(.+?)]]/g, (_, p) => mk(p, how))
    if (!x.includes(phrase)) throw new Error(`Nothing to mark: ${phrase}`)
    return x.replace(phrase, mk(phrase, how))
  }
  /** A page title in our own words: the end takes the marker, so the stroke has clear space under it. A short last word brings the one before it. */
  const title = x => `<h1>${x.replace(x.split(' ').at(-1).length < 5 ? /\S+\s\S+$|\S+$/ : /\S+$/, w => mk(w))}</h1>`

  /* books and clubs */
  const B = { ...k.B, kalila: { id: 'kalila', t: 'كليلة ودمنة', a: 'عبد الله بن المقفع' }, time: { id: 'time-machine', t: 'The Time Machine', a: 'H. G. Wells' } }
  Object.assign(B.farm, { id: 'farm', real: ar ? 'animal-farm-ar' : 'animal-farm-en' })
  Object.assign(B.rings, { id: 'rings', real: ar ? 'lord-of-the-rings-ar' : 'lord-of-the-rings-en' })
  Object.assign(B.qalaq, { id: 'qalaq', real: 'prayer-of-anxiety-ar' })
  const spinner = `<span class="spin"><i class="turn"></i>${icon('clock')}</span>`
  /** `made`: NADI's own poster only. `coming`: that poster, blinking, while the published picture is on its way.
      A book with no published cover has nothing to wait for, so its poster stays still. */
  const cover = (b, how = '') => { const coming = how === 'coming' && (b.real || !b.t), cls = how === 'coming' && !coming ? '' : how; return `<span class="cover ${cls}" aria-hidden="true">${poster(b.id, esc, b.t, b.a, lang)}${coming ? spinner : b.real && !cls.includes('made') ? `<img src="${REAL}/${b.real}.webp" alt="">` : ''}</span>` }
  /** Two clubs for one book must not look alike, so the scrap behind the cover comes from the club, not the book. */
  const patch = (c, cls = '', how = '') => { const h = hash(c.n), color = [C.blue, C.lime, C.tomato, C.lilac, C.mint][(h >>> 9) % 5]; return `<span class="patch ${cls}" style="--turn:${(h >>> 4) % 9 - 4}deg">${scrap(h % 9999, 300, 260, color, { rough: 1.7 })}${cover(c.b, how)}</span>` }
  const bookCard = (b, o = {}) => `<li><a href="${o.href ?? 'book.html'}">${cover(b, o.how)}<${o.h ?? 'h3'}>${u(b.t)}</${o.h ?? 'h3'}><span>${t('common.by', { author: b.a })}</span>${o.note ? `<span class="state">${o.note}</span>` : ''}</a></li>`
  const shelf = (list, o) => `<ul class="books">${list.map(b => bookCard(b, o)).join('')}</ul>`
  const joinFact = c => `<span>${icon(c.open ? 'people' : 'user')}${t(c.open ? 'participation.shortOpen' : 'participation.shortApproval')}</span>`
  const clubCard = (c, o = {}) => `<li class="club">${patch(c, '', o.how)}<div><${o.h ?? 'h3'}><a href="${o.href ?? 'club.html#visitor'}">${u(c.n)}</a></${o.h ?? 'h3'}>${o.book === false ? '' : `<p>${t('club.readsBook', { title: c.b.t })}</p>`}<p class="note">${t('club.hostedBy', { host: c.h })}</p><p class="facts">${joinFact(c)}<span>${k.clubLang(c)}</span>${k.sample}</p></div></li>`
  const clubCards = (list, o) => `<ul class="clubs">${list.map(c => clubCard(c, o)).join('')}</ul>`

  /* controls */
  const btn = (label, o = {}) => {
    const cls = `btn ${o.cls ?? ''}`, inner = `${o.busy ? '<i class="turn" aria-hidden="true"></i>' : o.ic ? icon(o.ic, o.ic === 'back' ? 'flip' : '') : ''}<span>${label}</span>${o.go2 ? icon('fwd', 'flip') : ''}`
    if (o.href) return `<a class="${cls}" href="${o.href}"${o.attrs ?? ''}>${inner}</a>`
    if (o.busy || o.off) return `<button class="${cls}" type="button" aria-disabled="true"${o.attrs ?? ''}>${inner}</button>`
    return `<button class="${cls}" type="${o.submit ? 'submit' : 'button'}"${o.go ? ` data-go="${o.go}"` : ''}${o.open ? ` data-open="${o.open}"` : ''}${o.attrs ?? ''}>${inner}</button>`
  }
  const link = (label, o = {}) => btn(label, o).replace('class="btn ', 'class="link ')
  const close = (label = t('common.cancel')) => `<button class="btn sec" type="button" data-close><span>${label}</span></button>`
  const back = (n, href) => `<p>${btn(u(n), { href, cls: 'back', ic: 'back' })}</p>`
  const err = (id, text) => `<p class="err" id="${id}-e">${icon('alert')}<span>${text}</span></p>`
  const described = (id, o) => { const ids = [o.help && `${id}-h`, o.err && `${id}-e`].filter(Boolean).join(' '); return `${ids ? ` aria-describedby="${ids}"` : ''}${o.err ? ' aria-invalid="true"' : ''}` }
  const frame = (id, label, control, o) => `<div class="field ${o.cls ?? ''}"><label for="${id}">${label}${o.optional ? ` <span class="note">${t('common.optional')}</span>` : ''}</label>${control}${o.help ? `<p class="note" id="${id}-h">${o.help}</p>` : ''}${o.err ? err(id, o.err) : ''}</div>`
  const select = (id, opts, sel, attrs = '') => `<span class="select"><select id="${id}"${attrs}>${opts.map((o, i) => `<option${i === sel ? ' selected' : ''}>${o}</option>`).join('')}</select>${icon('chev')}</span>`
  const area = (id, o = {}) => `<textarea id="${id}" name="${id}" dir="auto" rows="${o.rows ?? 4}" placeholder="${o.ph ?? ' '}"${o.attrs ?? ''}>${esc(o.value ?? '')}</textarea>`
  const text = (id, label, o = {}) => frame(id, label, `<input id="${id}" name="${id}" type="${o.type ?? 'text'}" dir="${o.dir ?? 'auto'}" value="${esc(o.value ?? '')}" placeholder="${o.ph ?? ' '}"${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}${described(id, o)}>`, o)
  const longText = (id, label, o = {}) => frame(id, label, area(id, { ...o, attrs: described(id, o) }), o)
  const choose = (id, label, opts, sel, o = {}) => frame(id, label, select(id, opts, sel, described(id, o)), o)
  const radios = (name, legend, opts, sel = 0, help = '') => `<fieldset class="choices"${help ? ` aria-describedby="${name}-h"` : ''}><legend>${legend}</legend>${help ? `<p class="note" id="${name}-h">${help}</p>` : ''}${opts.map((o, i) => `<label><input type="radio" name="${name}"${i === sel ? ' checked' : ''}><span>${o}</span></label>`).join('')}</fieldset>`
  const check = (id, label, o = {}) => `<label class="check"><input type="checkbox" id="${id}"${o.on ? ' checked' : ''}${o.off ? ' disabled' : ''}${o.aria ? ` aria-label="${o.aria}"` : ''}${o.help ? ` aria-describedby="${id}-h"` : ''}><span${o.aria ? ' aria-hidden="true"' : ''}><b>${label}</b>${o.help ? `<small class="note" id="${id}-h">${o.help}</small>` : ''}</span></label>`
  const seg = (name, legend, opts, sel, go = []) => `<fieldset class="seg"><legend class="vh">${legend}</legend>${opts.map((o, i) => `<label><input type="radio" name="${name}"${i === sel ? ' checked' : ''}${go[i] ? ` data-pick="${go[i]}"` : ''}><span>${o}</span></label>`).join('')}</fieldset>`
  /** Tabs across a page, or down its side on a wide screen. */
  const tabs = (label, items, cls = '') => `<nav class="subnav ${cls}" aria-label="${label}">${items.map(([name, go, on, n]) => `<a href="#${go}"${on ? ' aria-current="page"' : ''}>${name}${n ? ` <span class="count">${n}</span>` : ''}</a>`).join('')}</nav>`
  const menu = items => `<details class="menu"><summary aria-label="${t('common.moreActions')}">${icon('dots')}</summary><div>${items}</div></details>`
  const dialog = (id, name, body, actions) => `<dialog id="${id}" aria-labelledby="${id}-t"><form method="dialog"><h2 id="${id}-t">${name}</h2>${body}<div class="row">${actions}</div></form></dialog>`
  const search = (o = {}) => `<form class="find" role="search" data-go="results"><label for="q">${t('home.searchLabel')}</label><div><input id="q" type="search" dir="auto" value="${o.q ?? ''}" placeholder="${t('home.searchPlaceholder')}">${btn(t('home.searchButton'), { submit: true, ic: 'search', cls: o.quiet ? 'sec' : '' })}</div></form>`

  /* what the page says */
  const who = kind => `<span class="who">${icon({ you: 'lock', members: 'people', all: 'globe' }[kind])}${t({ you: 'common.onlyYou', members: 'common.membersOnly', all: 'common.publicToAll' }[kind])}</span>`
  const avatar = (n, cls = '') => { const h = hash(n); return `<span class="avatar ${cls}" style="background:${[C.lime, C.lilac, C.mint, C.sand, C.tomato][(h >>> 13) % 5]}" aria-hidden="true">${[...n][0]}</span>` }
  const person = (n, extra = '') => `<span class="person">${avatar(n)}<span><a href="profile.html">${u(n)}</a>${extra}</span></span>`
  const msg = (text, kind = '', extra = '') => `<div class="msg ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}" tabindex="-1" data-focus>${icon(kind === 'bad' ? 'alert' : kind === 'eye' ? 'eye' : kind === 'wait' ? 'clock' : 'check')}<div><p>${text}</p>${extra}</div></div>`
  const ART = { one: [900, 800], gap: [820, 456], door: [0, 0], tipped: [620, 400], pencil: [0, 0] }
  /** Nothing here yet, or nothing here at all. The cut-out says which before the words do. */
  const empty = (art, name, body, action = '', h = 'h2') => `<div class="empty ${art}"><span class="seat" aria-hidden="true">${scrap(art.length * 71 + 3, 340, 300, art === 'tipped' ? C.lilac : C.lime)}<img src="../assets/art/${art}.webp"${ART[art][0] ? ` width="${ART[art][0]}" height="${ART[art][1]}"` : ''} alt=""></span><div><${h} class="big">${name}</${h}><p class="lead">${body}</p>${action ? `<div class="row">${action}</div>` : ''}</div></div>`
  const bars = (...w) => `<span class="bars" aria-hidden="true">${w.map(x => `<i style="inline-size:${x}%"></i>`).join('')}</span>`
  const failed = (name, body, go) => msg(name, 'bad', `${body ? `<p class="plain">${body}</p>` : ''}${btn(t('common.retry'), { go, cls: 'sec small' })}`)
  const hand = (x, cls = '') => `<p class="hand ${cls}" lang="${lang(x)}" dir="auto">${esc(x)}</p>`
  /** The way through the book. `from` to `to` is inked with the marker; everything after is still blank. */
  const way = (n, from, to, labels = []) => `<div class="way" aria-hidden="true" style="--a:${from / n};--b:${to / n}"><i class="done"></i><span class="ticks">${'<i></i>'.repeat(n + 1)}</span><b style="--at:${to / n}"></b>${labels.length ? `<b style="--at:${from / n}"></b><small style="--at:${from / n}">${labels[0]}</small><small class="last" style="--at:1">${labels[1]}</small>` : ''}</div>`
  const ch = n => n ? t('section.chapter', { number: n }) : t('section.beforeStart')

  /** `cur` names the page in the main navigation, when it is one of them. */
  const page = (file, user, cur, body) => {
    const items = [['home', 'home', 'reader-home'], ['discover', 'search', 'discover'], ['activity', 'bell', 'activity'], ['profile', 'user', 'profile']], guest = user === 'guest'
    const at = key => key === cur ? ' aria-current="page"' : ''
    const nav = cls => (guest && cls ? [items[1]] : items).map(([key, ic, to]) => `<a href="${to}.html${key === 'profile' ? '#own' : ''}"${at(key)}>${cls ? '' : icon(ic)}<span>${t('nav.' + key)}</span></a>`).join('')
    return `<a class="skip" href="#main" onclick="event.preventDefault();document.getElementById('main').focus()">${t('common.skipToContent')}</a>
<header class="top"><div class="wrap"><a class="logo" href="${guest ? 'home' : 'reader-home'}.html" aria-label="${t('nav.homeLink')}"><span class="mk swipe" lang="${L}">${ar ? 'نادي' : 'NADI'}</span></a><nav aria-label="${t('nav.label')}">${nav('top')}</nav>
<div class="end"><a class="lang" data-lang href="../${other}/${file}.html" lang="${other}" hreflang="${other}">${t('language.switchTo')}</a>${guest ? btn(t('nav.signIn'), { href: 'sign-in.html', cls: 'small' }) : `<a class="me" href="settings.html" aria-label="${t('nav.settings')}">${avatar(s.me)}</a>`}</div></div></header>
<main id="main" tabindex="-1" class="${guest ? '' : 'has-tabs'}">${body}</main>${guest ? '' : `<nav class="tabs" aria-label="${t('nav.label')}">${nav('')}</nav>`}`
  }
  return { ...k, s, C2: k.C, C, B, icon, mk, mark, title, cover, patch, scrap, sparks, spinner, bookCard, shelf, clubCard, clubCards, btn, link, close, back, err, select, area, text, longText, choose, radios, check, seg, tabs, menu, dialog, search, who, avatar, person, msg, empty, bars, failed, hand, way, ch, page, inks }
}
