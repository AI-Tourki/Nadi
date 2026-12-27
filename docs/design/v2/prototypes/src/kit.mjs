import { kit as v1 } from '../../../prototypes/src/kit.mjs'
import { C, depth, hash, inks, poster, scrap, sparks } from './shapes.mjs'

const REAL = '../../../../../public/art/covers'
export const kit = (L, messages) => {
  const k = v1(L, messages), { t, esc, u, lang, ar } = k
  const own = { pen: 'M4 20l1-5L16.500 3.500l4 4L9 19zM14 6l4 4', shut: 'M2.500 9c2.500 3.800 5.700 5.700 9.500 5.700S19 12.800 21.500 9M12 14.700V18.500M6.700 13.400L5 16.800M17.300 13.400L19 16.800' }
  const icon = (n, c = '') => own[n] ? `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${own[n]}"/></svg>` : k.icon(n, c)
  // One letter is too narrow for a stroke to have two ends.
  const mk = (s, how = 'under') => [...s].length < 2 ? s : `<span class="mk ${how} ${depth(s)}">${s}</span>`
  /** Marks a phrase inside a message, or everything in [[ ]]. A phrase that is not there stops the build. */
  const mark = (s, phrase, how) => {
    if (s.includes('[[')) return s.replace(/\[\[(.+?)]]/g, (_, p) => mk(p, how))
    if (!s.includes(phrase)) throw new Error(`Nothing to mark: ${phrase}`)
    return s.replace(phrase, mk(phrase, how))
  }
  const B = { ...k.B,
    kalila: { id: 'kalila', t: 'كليلة ودمنة', a: 'عبد الله بن المقفع' },
    time: { id: 'time-machine', t: 'The Time Machine', a: 'H. G. Wells' } }
  Object.assign(B.farm, { id: 'farm', real: ar ? 'animal-farm-ar' : 'animal-farm-en' })
  Object.assign(B.rings, { id: 'rings', real: ar ? 'lord-of-the-rings-ar' : 'lord-of-the-rings-en' })
  Object.assign(B.qalaq, { id: 'qalaq', real: 'prayer-of-anxiety-ar' })
  const cover = (b, cls = '') => `<span class="cover ${cls}" aria-hidden="true">${poster(b.id, esc, b.t, b.a, lang)}${b.real && !cls.includes('made') ? `<img src="${REAL}/${b.real}.webp" alt="">` : ''}</span>`
  /** Two clubs for one book must not look alike, so the scrap behind the cover comes from the club, not the book. */
  const patch = (c, cls = '') => { const h = hash(c.n), color = [C.blue, C.lime, C.tomato, C.lilac, C.mint][(h >>> 9) % 5]; return `<span class="patch ${cls}" style="--turn:${(h >>> 4) % 9 - 4}deg">${scrap(h % 9999, 300, 260, color, { rough: 1.7 })}${cover(c.b)}</span>` }
  const btn = (label, o = {}) => {
    const inner = `${o.ic ? icon(o.ic) : ''}<span>${label}</span>${o.go2 ? icon('fwd', 'flip') : ''}`, cls = `btn ${o.cls ?? ''}`
    if (o.href) return `<a class="${cls}" href="${o.href}">${inner}</a>`
    return `<button class="${cls}" type="${o.submit ? 'submit' : 'button'}"${o.go ? ` data-go="${o.go}"` : ''}${o.open ? ` data-open="${o.open}"` : ''}${o.attrs ?? ''}>${inner}</button>`
  }
  const link = (label, o = {}) => btn(label, o).replace('class="btn ', 'class="link ')
  const close = () => `<button class="btn sec" type="button" data-close><span>${t('common.cancel')}</span></button>`
  const who = kind => `<span class="who">${icon({ you: 'lock', members: 'people', all: 'globe' }[kind])}${t({ you: 'common.onlyYou', members: 'common.membersOnly', all: 'common.publicToAll' }[kind])}</span>`
  const avatar = n => { const h = hash(n); return `<span class="avatar" style="background:${[C.lime, C.lilac, C.mint, C.sand, C.tomato][(h >>> 13) % 5]}" aria-hidden="true">${[...n][0]}</span>` }
  const msg = (text, kind = '', extra = '') => `<div class="msg ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}" tabindex="-1" data-focus>${icon(kind === 'bad' ? 'alert' : kind === 'wait' ? 'eye' : 'check')}<div><p>${text}</p>${extra}</div></div>`
  /** The way through the book. `from` to `to` is inked with the marker; everything after is still blank. */
  const way = (n, from, to, labels = []) => `<div class="way" aria-hidden="true" style="--a:${from / n};--b:${to / n}"><i class="done"></i><span class="ticks">${'<i></i>'.repeat(n + 1)}</span><b style="--at:${to / n}"></b>${labels.length ? `<b style="--at:${from / n}"></b><small style="--at:${from / n}">${labels[0]}</small><small class="last" style="--at:1">${labels[1]}</small>` : ''}</div>`
  const select = (id, opts, sel) => `<span class="select"><select id="${id}">${opts.map((o, i) => `<option${i === sel ? ' selected' : ''}>${o}</option>`).join('')}</select>${icon('chev')}</span>`
  const area = (id, o = {}) => `<textarea id="${id}" name="${id}" dir="auto" rows="${o.rows ?? 4}" data-keep placeholder="${o.ph ?? ' '}">${esc(o.value ?? '')}</textarea>`
  const hand = (s, cls = '') => `<p class="hand ${cls}" lang="${lang(s)}" dir="auto">${esc(s)}</p>`
  const dialog = (id, title, body, actions) => `<dialog id="${id}" aria-labelledby="${id}-t"><form method="dialog"><h2 id="${id}-t">${title}</h2>${body}<div class="row">${actions}</div></form></dialog>`
  const other = ar ? 'en' : 'ar'
  const page = (file, user, cur, body) => {
    const items = [['home', 'home'], ['discover', 'search'], ['activity', 'bell'], ['profile', 'user']], guest = user === 'guest'
    const at = key => key === cur ? ' aria-current="page"' : ''
    const nav = cls => (guest && cls ? [items[1]] : items).map(([key, ic]) => `<a href="#"${at(key)}>${cls ? '' : icon(ic)}<span>${t('nav.' + key)}</span></a>`).join('')
    return `<a class="skip" href="#main" onclick="event.preventDefault();document.getElementById('main').focus()">${t('common.skipToContent')}</a>
<header class="top"><div class="wrap"><a class="logo" href="home.html" aria-label="${t('nav.homeLink')}"><span class="mk swipe" lang="${L}">${ar ? 'نادي' : 'NADI'}</span></a><nav aria-label="${t('nav.label')}">${nav('top')}</nav>
<div class="end"><a class="lang" data-lang href="../${other}/${file}.html" lang="${other}" hreflang="${other}">${t('language.switchTo')}</a>${guest ? btn(t('nav.signIn'), { href: '#', cls: 'small' }) : `<a class="me" href="#" aria-label="${t('nav.settings')}">${avatar(ar ? 'ل' : 'L')}</a>`}</div></div></header>
<main id="main" tabindex="-1" class="${guest ? '' : 'has-tabs'}">${body}</main>${guest ? '' : `<nav class="tabs" aria-label="${t('nav.label')}">${nav('')}</nav>`}`
  }
  return { ...k, C2: k.C, icon, C, B, mk, mark, cover, patch, scrap, sparks, btn, link, close, who, avatar, msg, way, select, area, hand, dialog, page, inks }
}
