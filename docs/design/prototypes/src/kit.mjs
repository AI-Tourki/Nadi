// Shared pieces for the prototype pages. t() reads messages/*.json, so a missing key stops the build.
import { readFileSync } from 'node:fs'
import { IntlMessageFormat } from 'intl-messageformat'

export const kit = (L, messagesDir) => {
  const ar = L === 'ar', msg = JSON.parse(readFileSync(`${messagesDir}/${L}.json`))
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const t = (key, v) => {
    const m = key.split('.').reduce((o, k) => o?.[k], msg)
    if (typeof m !== 'string') throw new Error(`Missing message: ${key}`)
    // <m> marks the words under the app's marker. Here they are plain words.
    return esc(new IntlMessageFormat(m, L).format({ m: x => x.join(''), ...v }))
  }
  // Published covers are the app's. The rest of this old look's art lives here, since the app no longer uses it.
  const A = '../../../../public/art', OLD = '../art'
  const paths = {
    lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
    home: '<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.500 3.600-7 8-7s7.400 2.500 8 7"/>',
    check: '<path d="M5 13l4.500 4.500L19 7"/>', alert: '<path d="M12 4l9 16H3zM12 10v4.500M12 17.200v.1"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M8 4h8l-1.500 6 3 4h-11l3-4zM12 14v6"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', chev: '<path d="M6 9l6 6 6-6"/>',
    fwd: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', eye: '<path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  }
  const icon = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${paths[n]}</svg>`
  const lang = s => /[\u0600-\u06ff]/.test(s) ? 'ar' : 'en'
  /** Anything a person typed: isolate it and tag its language so the right leading and font apply. */
  const u = (s, tag = 'bdi') => `<${tag} lang="${lang(s)}" dir="auto">${esc(s)}</${tag}>`

  /** A paragraph a person wrote follows its own direction. Titles and names stay on the page's side. */
  const prose = (s, cls = 'read', attrs = '') => `<p class="${cls}" lang="${lang(s)}" dir="auto"${attrs}>${esc(s)}</p>`

  const chapters = (n, on) => [t('section.beforeStart'), ...Array.from({ length: n }, (_, i) => t('section.chapter', { number: i + 1 }))].slice(0, on)
  const B = {
    farm: { c: 1, t: ar ? 'مزرعة الحيوان' : 'Animal Farm', t2: ar ? 'Animal Farm' : 'مزرعة الحيوان', a: ar ? 'جورج أورويل' : 'George Orwell', n: 10 },
    rings: { c: 3, t: ar ? 'سيد الخواتم' : 'The Lord of the Rings', t2: ar ? 'The Lord of the Rings' : 'سيد الخواتم', a: ar ? 'ج. ر. ر. تولكين' : 'J. R. R. Tolkien' },
    qalaq: { c: 6, t: 'صلاة القلق', a: 'محمد سمير ندا' },
  }
  // Sample clubs and people exist only in these prototypes.
  const C = {
    slow: { b: B.farm, n: 'مزرعة على مهل', h: 'هند', l: 'ar', open: false, start: 'Selected', reply: 'All' },
    circle: { b: B.farm, n: 'Four Legs, One Table', h: 'Omar', l: 'en', open: true, start: 'All', reply: 'All' },
    road: { b: B.rings, n: 'رفقة الطريق', h: 'سالم', l: 'ar', open: true, start: 'All', reply: 'All' },
    long: { b: B.qalaq, n: 'جلسة المساء لقراءة الرواية العربية المعاصرة قسمًا بعد قسم', h: 'عبدالرحمن بن عبدالعزيز المنصوري', l: 'ar', open: false, start: 'All', reply: 'All' },
  }
  const sample = `<span class="tag">${t('common.sample')}</span>`
  const cover = (b, size = '', alt = false) => `<span class="cover ${size}"${alt ? ` role="img" aria-label="${t('common.coverAlt', { title: b.t })}"` : ' aria-hidden="true"'}><img src="${OLD}/covers/cover-${b.c}.svg" alt=""><span lang="${lang(b.t)}" dir="auto">${esc(b.t)}<small lang="${lang(b.a)}">${esc(b.a)}</small></span></span>`
  const btn = (label, o = {}) => {
    const { go, open, cls = '', href, submit, ic, attrs = '' } = o, inner = `${ic ? icon(ic) : ''}${label}`
    if (href) return `<a class="btn ${cls}" href="${href}"${attrs}>${inner}</a>`
    return `<button class="btn ${cls}" type="${submit ? 'submit' : 'button'}"${go ? ` data-go="${go}"` : ''}${open ? ` data-open="${open}"` : ''}${attrs}>${inner}</button>`
  }
  const link = (label, o = {}) => btn(label, o).replace('class="btn ', 'class="link ')
  const closeBtn = (label = t('common.cancel')) => `<button class="btn sec" type="button" data-close>${label}</button>`
  const msgBox = (text, kind = '', extra = '') => `<div class="msg ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}">${icon(kind === 'bad' ? 'alert' : kind === 'wait' ? 'clock' : 'check')}<div class="grow stack g05"><p>${text}</p>${extra}</div></div>`
  const err = (id, text) => `<p class="err" id="${id}">${icon('alert')}${text}</p>`
  const empty = (art, title, body, action = '', h = 'h2') => `<div class="empty"><img src="${OLD}/${art}.svg" alt=""><div class="stack">${`<${h}>${title}</${h}>`}<p class="measure">${body}</p>${action ? `<div class="row">${action}</div>` : ''}</div></div>`
  const field = (id, label, control, o = {}) => `<div class="field"><label for="${id}">${label}${o.optional ? ` <span class="soft note" style="font-weight:400">${t('common.optional')}</span>` : ''}</label>${control}${o.help ? `<small id="${id}-h">${o.help}</small>` : ''}${o.err ? err(id + '-e', o.err) : ''}</div>`
  const input = (id, o = {}) => `<input id="${id}" name="${id}" type="${o.type ?? 'text'}" dir="${o.dir ?? 'auto'}" value="${esc(o.value ?? '')}" placeholder="${o.ph ?? ' '}"${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}${o.invalid ? ` aria-invalid="true" aria-describedby="${id}-e"` : o.help ? ` aria-describedby="${id}-h"` : ''}>`
  const area = (id, o = {}) => `<textarea id="${id}" name="${o.name ?? id}" dir="auto" rows="${o.rows ?? 3}"${o.keep === false ? '' : ' data-keep'} placeholder="${o.ph ?? ' '}"${o.invalid ? ` aria-invalid="true" aria-describedby="${id}-e"` : ''}>${esc(o.value ?? '')}</textarea>`
  const select = (id, opts, sel, attrs = '') => `<select id="${id}" name="${id}"${attrs}>${opts.map((o, i) => `<option${i === sel || o === sel ? ' selected' : ''}>${o}</option>`).join('')}</select>`
  const radios = (name, legend, opts, sel = 0, help = '') => `<fieldset><legend>${legend}</legend>${help ? `<p class="help">${help}</p>` : ''}<div class="opts">${opts.map((o, i) => `<label class="opt"><input type="radio" name="${name}"${i === sel ? ' checked' : ''}><b>${o}</b></label>`).join('')}</div></fieldset>`
  const seg = (name, legend, opts, sel) => `<fieldset><legend class="vh">${legend}</legend><div class="seg">${opts.map((o, i) => `<label><input type="radio" name="${name}"${i === sel ? ' checked' : ''}>${o}</label>`).join('')}</div></fieldset>`
  const line = (n, ...at) => `<div class="line" aria-hidden="true"><span class="ticks">${'<i></i>'.repeat(n + 1)}</span>${at.map((a, i) => `<span class="rib${i ? ' late' : ''}" style="--at:${a / n}"></span>`).join('')}</div>`
  const who = k => k === 'you' ? `<span class="who">${icon('lock')}${t('common.onlyYou')}</span>` : k === 'members' ? `<span class="who">${icon('people')}${t('common.membersOnly')}</span>` : `<span class="who">${icon('globe')}${t('common.publicToAll')}</span>`
  const avatar = (n, c = '') => `<span class="avatar ${c}" aria-hidden="true">${[...n][0]}</span>`
  const dialog = (id, title, body, actions) => `<dialog id="${id}" aria-labelledby="${id}-t"><form method="dialog" class="stack"><h2 id="${id}-t">${title}</h2>${body}<div class="row">${actions}</div></form></dialog>`
  const clubLang = c => t(c.l === 'ar' ? 'language.discussionAr' : 'language.discussionEn')
  const rules = c => `${t(c.open ? 'participation.joinOpen' : 'participation.joinApproval')} ${t(`participation.post${c.start}${c.reply}`)}`
  const clubRow = (c, h = 'h3', withBook = true) => `<li class="club-row">${withBook ? `<span class="w-xs">${cover(c.b, 'xs')}</span>` : avatar(c.n)}<div class="stack g05"><${h}><a href="club.html">${u(c.n)}</a> ${sample}</${h}>${withBook ? `<p>${t('club.readsBook', { title: c.b.t })}</p>` : ''}<ul class="facts"><li>${t('club.hostedBy', { host: c.h })}</li><li>${clubLang(c)}</li><li>${t(c.open ? 'participation.shortOpen' : 'participation.shortApproval')}</li></ul></div></li>`
  const bookCard = (b, h = 'h3', href = 'book.html') => `<li><a href="${href}">${cover(b)}<${h} style="font:inherit"><b lang="${lang(b.t)}">${esc(b.t)}</b></${h}><span class="note soft">${t('common.by', { author: b.a })}</span></a></li>`
  const skeleton = (...w) => w.map(x => `<span class="skel" style="inline-size:${x}%"></span>`).join('')
  const more = items => `<details class="menu"><summary aria-label="${t('common.moreActions')}">${icon('dots')}</summary><div>${items}</div></details>`

  const other = ar ? 'en' : 'ar'
  /** @param who 'guest' | 'reader' */
  const page = (user, current, body, o = {}) => {
    const items = [['home', 'reader-home', 'home'], ['discover', 'discover', 'search'], ['activity', 'activity', 'bell'], ['profile', 'profile', 'user']]
    const cur = k => k === current ? ' aria-current="page"' : ''
    const guest = user === 'guest'
    return `<a class="skip" href="#main" onclick="event.preventDefault();document.getElementById('main').focus()">${t('common.skipToContent')}</a>
<header class="top"><div class="wrap"><a class="logo" href="${guest ? 'home' : 'reader-home'}.html" aria-label="${t('nav.homeLink')}"><img src="${OLD}/wordmark-${L}.svg" alt=""></a>
<nav aria-label="${t('nav.label')}">${(guest ? [items[1]] : items).map(([k, f, i]) => `<a href="${f}.html"${cur(k)}>${k === 'activity' ? `<span class="dot">${icon(i)}</span>` : ''}${t('nav.' + k)}</a>`).join('')}</nav>
<div class="end"><a class="lang" data-lang href="../${other}/${o.file}.html" lang="${other}" hreflang="${other}">${t('language.switchTo')}</a>${guest ? link(t('nav.signIn'), { href: 'sign-in.html' }) : `<a class="lang" href="settings.html" aria-label="${t('nav.settings')}">${avatar('ن')}</a>`}</div></div></header>
<main id="main" tabindex="-1" class="${o.bare ? '' : 'wrap '}${guest ? '' : 'has-tabs'}">${body}</main>${guest ? '' : `<nav class="tabs" aria-label="${t('nav.label')}">${items.map(([k, f, i]) => `<a href="${f}.html"${cur(k)}><span class="${k === 'activity' ? 'dot' : ''}">${icon(i)}</span>${t('nav.' + k)}</a>`).join('')}</nav>`}`
  }
  const date = d => new Intl.DateTimeFormat(L, { dateStyle: 'long' }).format(new Date(d))
  return { OLD, L, ar, t, esc, u, prose, lang, icon, B, C, sample, cover, btn, link, closeBtn, msgBox, err, empty, field, input, area, select, radios, seg, line, who, avatar, dialog, clubLang, rules, clubRow, bookCard, skeleton, more, page, date, chapters, A }
}
