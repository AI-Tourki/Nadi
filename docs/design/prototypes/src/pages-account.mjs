export const profile = (k, page) => {
  const { t, B, C, u, avatar, btn, link, sample, clubRow, bookCard, msgBox, empty, skeleton, icon } = k
  const head = (n, bio, extra = '') => `<header class="row" style="align-items:start;gap:1.5rem">${avatar(n, 'l')}<div class="grow stack" style="min-inline-size:14rem"><h1>${u(n, 'span')} ${sample}</h1>${bio ? `<p class="read measure">${u(bio, 'span')}</p>` : ''}<p class="note soft">${t('profile.reads')}: ${t('language.arName')}${n === 'Omar' ? '' : k.ar ? '، ' : ', '}${n === 'Omar' ? '' : t('language.enName')}</p>${extra}</div></header>`
  const hosted = list => `<section class="stack"><h2>${t('profile.hosts')}</h2><ul class="rows">${list.map(c => clubRow(c)).join('')}</ul></section>`
  const bio = k.ar ? 'أقرأ على مهل، وأكتب في الهوامش.' : 'Slow reader. I write in the margins.'
  const shelf = prog => `<section class="stack g2"><h2>${t('profile.shelf')}</h2><ul class="books">${[[B.farm, 'finished'], [B.rings, 'reading']].map(([b, st]) => bookCard(b).replace('</a></li>', `<span class="note">${t('status.' + st)}${prog && st === 'reading' ? `. ${t('profile.progressAt', { section: t('section.partChapter', { part: 1, number: 4 }) })}` : ''}</span></a></li>`)).join('')}</ul></section>`
  const wrap = (b, user = 'guest') => page(user, user === 'guest' ? '' : 'profile', `<div class="stack g3">${b}</div>`)
  const nm = k.ar ? 'هند' : 'هند'
  return {
    public: wrap(head(nm, bio) + hosted([C.slow]) + shelf(true) + `<section class="stack"><h2>${t('profile.memberOf')}</h2><ul class="rows">${clubRow(C.circle)}</ul></section>`),
    'everything-hidden': wrap(head('Omar', '') + `<p>${t('profile.quiet')}</p>`),
    'long-name-host': wrap(head(C.long.h, bio) + hosted([C.long])),
    own: wrap(msgBox(t('profile.selfNote'), '', `<p class="note">${t('profile.shelfHidden')}</p>${link(t('nav.settings'), { href: 'settings.html' })}`) + head(k.ar ? 'نورة' : 'Noura', bio, btn(t('profile.edit'), { href: 'settings.html', cls: 'sec small' })) + `<section class="stack"><h2>${t('profile.hosts')}</h2><p>${t('profile.noHosted')}</p>${link(t('nav.createClub'), { href: 'create-club.html' })}</section>`, 'reader'),
    loading: wrap(`<div class="row" aria-busy="true"><span class="skel avatar l"></span><div class="grow stack"><p role="status">${t('common.loading')}</p>${skeleton(50, 80)}</div></div>`),
    'not-found': page('guest', '', empty('shelf-gap', t('profile.notFoundTitle'), t('profile.notFoundBody'), btn(t('errors.goHome'), { href: 'home.html' }), 'h1')),
  }
}

export const settings = (k, page) => {
  const { t, C, field, input, area, btn, link, msgBox, avatar, dialog, closeBtn, seg, icon, err, empty } = k
  const check = (id, label, help, on, dis) => `<label class="opt"><input type="checkbox" id="${id}"${on ? ' checked' : ''}${dis ? ' disabled' : ''} aria-describedby="${id}-h"><b>${label}</b><small class="help" id="${id}-h">${help}</small></label>`
  const nav = [['profile', 'Profile'], ['visibility', 'Visibility'], ['language', 'Language'], ['account', 'Account']]
  const wrap = (cur, body, status = '') => page('reader', 'profile', `<div class="stack g2"><h1>${t('settings.title')}</h1><div class="cols c"><nav class="subnav side" aria-label="${t('settings.title')}">${nav.map(([g, n]) => `<a href="#${g}"${cur === g ? ' aria-current="page"' : ''}>${t('settings.section' + n)}</a>`).join('')}</nav><div class="measure stack g2 min0">${status}${body}</div></div></div>`)
  const bio = k.ar ? 'أقرأ على مهل، وأكتب في الهوامش.' : 'Slow reader. I write in the margins.'
  const prof = (e = '') => `<form class="stack g2" data-go="profile-saved"><p>${t('settings.alwaysPublic')}</p><div class="row" style="align-items:start">${avatar(k.ar ? 'نورة' : 'Noura', 'l')}<div class="grow stack g05"><p class="label">${t('settings.photo')}</p><p class="help" id="ph-h">${t('settings.photoHelp', { size: 2 })}</p>${e ? err('ph-e', e) : ''}<div class="row"><label class="btn sec small" style="position:relative">${t('settings.photoChange')}<input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="ph-h" style="position:absolute;inset:0;opacity:0;inline-size:100%"></label></div></div></div>
${field('dn', t('settings.displayName'), input('dn', { value: k.ar ? 'نورة' : 'Noura', help: true }), { help: t('settings.displayNameHelp') })}${field('bi', t('settings.bio'), area('bi', { value: bio, rows: 3 }), { optional: true, help: t('settings.bioHelp') })}
<fieldset><legend>${t('settings.readingLanguages')}</legend><div class="opts">${['arName', 'enName'].map(x => `<label class="opt"><input type="checkbox" checked><b>${t('language.' + x)}</b></label>`).join('')}</div></fieldset>${btn(t('settings.save'), { submit: true })}</form>`
  const vis = `<form class="stack g2" data-go="visibility-saved"><div class="opts">${check('v1', t('settings.showShelves'), t('settings.showShelvesHelp'), false)}${check('v2', t('settings.showProgress'), t('settings.showProgressHelp'), false, true)}${check('v3', t('settings.showClubs'), t('settings.showClubsHelp'), false)}</div><p class="who" style="align-items:start">${icon('lock')}${t('settings.alwaysPrivate')}</p><div class="row">${btn(t('settings.save'), { submit: true })}${link(t('settings.viewProfile'), { href: 'profile.html#own' })}</div></form>`
  const word = k.esc(t('deleteAccount.confirmWord'))
  const cons = clubs => `<div class="stack g2"><div class="stack"><h2>${t('deleteAccount.title')}</h2><p>${t('deleteAccount.intro')}</p></div><div class="rows stack g2"><section class="stack g05"><h3>${t('deleteAccount.goneTitle')}</h3><p>${t('deleteAccount.goneBody')}</p></section><section class="stack g05"><h3>${t('deleteAccount.postsTitle')}</h3><p>${t('deleteAccount.postsBody')}</p></section><section class="stack g05"><h3>${t('deleteAccount.clubsTitle')}</h3>${clubs}</section></div>`
  const conf = o => `<form class="stack panel" style="border:1px solid var(--color-error)" data-go="${o?.go ?? 'delete-mismatch'}">${field('cw', t('deleteAccount.confirmLabel', { word }), input('cw', { value: o?.v ?? '', invalid: o?.bad }), { err: o?.bad && t('deleteAccount.confirmMismatch', { word }) })}<div class="row">${btn(t('deleteAccount.submit'), { submit: true, cls: 'bad' })}${btn(t('deleteAccount.keep'), { go: 'account', cls: 'sec' })}</div></form></div>`
  const hosted = `<ul class="stack g05"><li>${t('deleteAccount.clubArchived', { club: C.slow.n, count: 5 })}</li><li>${t('deleteAccount.clubDeleted', { club: C.road.n })}</li></ul><p class="note soft">${t('deleteAccount.archivedNote')}</p>`
  const ok = `<div tabindex="-1" data-focus>${msgBox(t('settings.saved'))}</div>`
  return {
    profile: wrap('profile', prof()), 'profile-saved': wrap('profile', prof(), ok), 'photo-too-large': wrap('profile', prof(t('settings.photoTooLarge', { size: 2 }))), 'save-failed': wrap('profile', prof(), msgBox(t('settings.saveError'), 'bad')),
    visibility: wrap('visibility', vis), 'visibility-saved': wrap('visibility', vis, ok),
    language: wrap('language', `<div class="stack">${seg('il', t('language.label'), ['العربية', 'English'], k.ar ? 0 : 1)}<p>${t('settings.languageHelp')}</p></div>`),
    account: wrap('account', `<section class="stack"><div><p class="label">${t('settings.email')}</p><p><bdi dir="ltr">reader@example.com</bdi></p><p class="help">${t('auth.emailHelp')}</p></div><div class="row">${btn(t('settings.changePassword'), { href: 'sign-in.html#new-password', cls: 'sec' })}${btn(t('nav.signOut'), { href: 'sign-in.html#signed-out', cls: 'sec' })}</div></section><hr><section class="stack"><h2>${t('deleteAccount.title')}</h2><p>${t('deleteAccount.goneBody')}</p>${btn(t('deleteAccount.open'), { go: 'delete-hosting-clubs', cls: 'bad sec' })}</section>`),
    'delete-hosting-clubs': wrap('account', cons(hosted) + conf()), 'delete-no-clubs': wrap('account', cons(`<p>${t('deleteAccount.clubsNone')}</p>`) + conf()),
    'delete-mismatch': wrap('account', cons(hosted) + conf({ bad: true, v: k.ar ? 'حذ' : 'delet', go: 'deleted' })),
    'delete-interrupted': wrap('account', msgBox(`<b>${t('deleteAccount.interruptedTitle')}</b>`, 'bad', `<p>${t('deleteAccount.interruptedBody')}</p>${btn(t('common.retry'), { go: 'deleted', cls: 'bad small' })}`)),
    deleted: page('guest', '', empty('door', t('deleteAccount.doneTitle'), t('deleteAccount.doneBody'), btn(t('errors.goHome'), { href: 'home.html' }), 'h1')),
  }
}

export const activity = (k, page) => {
  const { t, C, u, btn, link, msgBox, empty, skeleton, icon, sample, date } = k, ch = n => t('section.chapter', { number: n }), c = { club: C.slow.n }, o = { club: C.circle.n }
  const row = (text, meta, when, href, unread) => `<li><a class="t-link row" style="flex-wrap:nowrap;align-items:start" href="${href}"><span aria-hidden="true" style="inline-size:.65rem;block-size:.65rem;border-radius:99px;margin-block-start:.55rem;flex:none;${unread ? 'background:var(--color-green)' : ''}"></span><span class="grow"><span style="${unread ? 'font-weight:600' : ''}">${text}</span><br><span class="note soft">${meta ? meta + ' · ' : ''}${date(when)}</span></span></a></li>`
  const wrap = b => page('reader', 'activity', `<div class="measure stack g2"><h1>${t('activity.title')}</h1>${b}</div>`)
  return {
    list: wrap(`<section class="stack"><div class="row between"><h2>${t('activity.new')}</h2>${link(t('activity.markAllRead'), { go: 'all-read' })}</div><ul class="rows">${row(t('activity.reply', o), t('activity.aboutSection', { section: ch(2) }), '2026-12-24', 'thread.html', true)}${row(t('activity.threadReply', o), t('activity.beyond'), '2026-12-23', 'thread.html#beyond-your-place', true)}${row(t('activity.requestReceived', { ...c, name: 'عبدالرحمن بن عبدالعزيز المنصوري' }), '', '2026-12-23', 'host.html', true)}</ul></section><section class="stack"><h2>${t('activity.earlier')}</h2><ul class="rows">${row(t('activity.requestApproved', { club: C.long.n }), '', '2026-12-18', 'club.html#long-name-named-sections')}${row(t('activity.postMoved', o), t('activity.aboutSection', { section: ch(2) }), '2026-12-11', 'thread.html')}${row(t('activity.postingGranted', c), '', '2026-12-10', 'club.html#member')}</ul></section>`),
    'all-read': wrap(`<section class="stack"><h2>${t('activity.earlier')}</h2><ul class="rows">${row(t('activity.reply', o), t('activity.aboutSection', { section: ch(2) }), '2026-12-24', 'thread.html')}${row(t('activity.threadReply', o), t('activity.beyond'), '2026-12-23', 'thread.html#beyond-your-place')}</ul></section>`),
    empty: wrap(`<h2>${t('activity.emptyTitle')}</h2><p>${t('activity.emptyBody')}</p>`),
    loading: wrap(`<div class="stack" aria-busy="true"><p role="status">${t('common.loading')}</p>${skeleton(85, 40, 75, 45)}</div>`),
    error: wrap(msgBox(t('activity.errorTitle'), 'bad', btn(t('common.retry'), { go: 'list', cls: 'sec small' }))),
  }
}

export const signIn = (k, page) => {
  const { t, B, field, input, btn, link, msgBox } = k
  const wrap = b => page('guest', '', `<div class="narrow stack g2">${b}</div>`)
  const mail = (o = {}) => field('em', t('auth.email'), input('em', { type: 'email', dir: 'ltr', auto: 'email', mode: 'email', value: o.v ?? '', invalid: o.bad, help: o.help }), { err: o.bad, help: o.help })
  const pass = (label, auto, help) => `<div class="field"><div class="row between"><label for="pw">${label}</label></div>${input('pw', { type: 'password', dir: 'ltr', auto, help })}${help ? `<small id="pw-h">${help}</small>` : ''}</div>`
  const back = `<p>${t('auth.returnTo', { title: B.farm.t })}</p>`
  const si = (o = {}) => wrap(`<div class="stack g05"><h1>${t('auth.signInTitle')}</h1>${o.plain ? '' : back}</div>${o.status ?? ''}<form class="stack" style="--gap:1.25rem" data-go="wrong-password">${mail(o)}${pass(t('auth.password'), 'current-password')}${btn(t('auth.signIn'), { submit: true, attrs: ' style="inline-size:100%"' })}${link(t('auth.forgot'), { go: 'reset' })}</form><hr><p>${t('auth.noAccount')} ${link(t('auth.goSignUp'), { go: 'sign-up' })}</p>`)
  const v = 'reader@example.com'
  return {
    'sign-in': si(), 'wrong-password': si({ v, status: msgBox(t('auth.wrongCredentials'), 'bad') }), 'not-confirmed': si({ v, status: msgBox(t('auth.notConfirmed'), 'wait', link(t('auth.resend'), { go: 'link-sent-again' })) }),
    'sign-up': wrap(`<div class="stack g05"><h1>${t('auth.signUpTitle')}</h1>${back}</div><form class="stack" style="--gap:1.25rem" data-go="check-email">${field('dn', t('auth.displayName'), input('dn', { auto: 'nickname', help: true }), { help: t('settings.displayNameHelp') })}${mail({ help: t('auth.emailHelp') })}${pass(t('auth.password'), 'new-password', t('auth.passwordHelp', { min: 8 }))}${btn(t('auth.signUp'), { submit: true, attrs: ' style="inline-size:100%"' })}</form><hr><p>${t('auth.haveAccount')} ${link(t('auth.goSignIn'), { go: 'sign-in' })}</p>`),
    'check-email': wrap(`<h1>${t('auth.checkEmailTitle')}</h1><p>${t('auth.checkEmailBody', { email: v })}</p>${btn(t('auth.resend'), { cls: 'sec', go: 'link-sent-again' })}`),
    'link-sent-again': wrap(`${msgBox(t('auth.resent'))}<h1>${t('auth.checkEmailTitle')}</h1><p>${t('auth.checkEmailBody', { email: v })}</p>`),
    reset: wrap(`<h1>${t('auth.resetTitle')}</h1><p>${t('auth.resetBody')}</p><form class="stack" data-go="reset-sent">${mail()}${btn(t('auth.resetSend'), { submit: true })}</form>${link(t('auth.goSignIn'), { go: 'sign-in' })}`),
    'reset-sent': wrap(`<h1>${t('auth.checkEmailTitle')}</h1>${msgBox(t('auth.resetSent'))}${link(t('auth.goSignIn'), { go: 'sign-in' })}`),
    'new-password': wrap(`<h1>${t('auth.newPasswordTitle')}</h1><form class="stack" data-go="password-changed">${pass(t('auth.newPassword'), 'new-password', t('auth.passwordHelp', { min: 8 }))}${btn(t('auth.newPasswordSave'), { submit: true })}</form>`),
    'password-changed': si({ plain: true, v, status: msgBox(t('auth.passwordChanged')) }),
    'link-expired': wrap(`<h1>${t('auth.linkExpiredTitle')}</h1><p>${t('auth.linkExpiredBody')}</p>${btn(t('auth.resend'), { go: 'link-sent-again' })}`),
    'signed-out': si({ plain: true, status: msgBox(t('auth.signedOut')) }),
  }
}
