// Activity, profile, settings, signing in, and the pages for when something is not there.
export const activity = k => {
  const { t, C2, btn, link, title, bars, failed, date, ch } = k, c = { club: C2.slow.n }, o = { club: C2.circle.n }
  const row = (text, meta, when, href, fresh) => `<li class="news${fresh ? ' fresh' : ''}"><a href="${href}">${text}</a><span class="note">${meta ? `${meta} · ` : ''}<time datetime="${when}">${date(when)}</time></span></li>`
  const wrap = b => k.page('activity', 'reader', 'activity', `<div class="wrap block form-page">${title(t('activity.title'))}${b}</div>`)
  const list = (...x) => `<ul class="lines">${x.join('')}</ul>`
  const a = f => [row(t('activity.reply', o), t('activity.aboutSection', { section: ch(2) }), '2026-12-24', 'thread.html', f), row(t('activity.threadReply', o), t('activity.beyond'), '2026-12-23', 'thread.html#beyond-your-place', f), row(t('activity.requestReceived', { ...c, name: 'عبدالرحمن بن عبدالعزيز المنصوري' }), '', '2026-12-23', 'host.html', f)]
  const old = [row(t('activity.requestApproved', { club: C2.long.n }), '', '2026-12-18', 'club.html#long-name'), row(t('activity.postMoved', o), t('activity.aboutSection', { section: ch(2) }), '2026-12-11', 'thread.html'), row(t('activity.postingGranted', c), '', '2026-12-10', 'club.html')]
  return {
    list: wrap(`<section class="stack"><div class="split"><h2>${t('activity.new')}</h2>${link(t('activity.markAllRead'), { go: 'all-read' })}</div>${list(...a(true))}</section><section class="stack"><h2>${t('activity.earlier')}</h2>${list(...old)}</section>`),
    'all-read': wrap(`<section class="stack"><h2>${t('activity.earlier')}</h2>${list(...a(), ...old)}</section>`), empty: wrap(`<div class="stack"><h2>${t('activity.emptyTitle')}</h2><p class="lead">${t('activity.emptyBody')}</p></div>`),
    loading: wrap(`<div class="stack" aria-busy="true"><p role="status">${t('common.loading')}</p>${bars(85, 40, 75, 45)}</div>`), 'load-failed': wrap(failed(t('activity.errorTitle'), '', 'list')),
  }
}

export const profile = k => {
  const { t, s, B, C2, u, avatar, btn, link, clubCards, bookCard, msg, sample } = k
  const both = `${t('language.arName')}${k.ar ? ' و' : ' and '}${t('language.enName')}`
  const head = (n, bio, reads, extra = '') => `<header class="profile-head">${avatar(n, 'xl')}<div class="stack"><h1>${u(n)}</h1>${bio ? `<p class="lead" dir="auto">${bio}</p>` : ''}<p class="facts"><span>${t('profile.reads')}: ${reads}</span>${sample}</p>${extra}</div></header>`
  const part = (name, body) => `<section class="stack"><h2>${t(name)}</h2>${body}</section>`
  const shelf = `<ul class="books">${bookCard(B.farm, { note: t('status.finished') })}${bookCard(B.rings, { note: `${t('status.reading')}. ${t('section.position', { current: 4, total: 62 })}` })}${bookCard(B.kalila, { note: t('status.want') })}</ul>`
  const wrap = (b, user = 'guest') => k.page('profile', user, user === 'guest' ? '' : 'profile', `<div class="wrap block roomy">${b}</div>`)
  return {
    public: wrap(head('هند', s.bio, both) + part('profile.hosts', clubCards([C2.slow])) + part('profile.shelf', shelf) + part('profile.memberOf', clubCards([C2.circle]))),
    own: wrap(msg(t('profile.selfNote'), 'eye', `<p class="plain">${t('profile.shelfHidden')}</p>${link(t('settings.sectionVisibility'), { href: 'settings.html#visibility' })}`) + head(s.me, s.bio, both, `<div>${btn(t('profile.edit'), { href: 'settings.html', cls: 'sec small' })}</div>`) + part('profile.hosts', `<p>${t('profile.noHosted')}</p>${link(t('nav.createClub'), { href: 'create-club.html' })}`), 'reader'),
    'everything-hidden': wrap(head('Omar', '', t('language.enName')) + `<p class="lead">${t('profile.quiet')}</p>`), 'long-name': wrap(head(C2.long.h, s.bio, t('language.arName')) + part('profile.hosts', clubCards([C2.long]))),
  }
}

export const settings = k => {
  const { t, s, C2, esc, btn, link, msg, avatar, tabs, text, longText, check, seg, icon, err } = k
  const wrap = (cur, body, top = '') => k.page('settings', 'reader', 'profile', `<div class="wrap block desk"><h1 class="quiet">${t('settings.title')}</h1><div class="cols side">${tabs(t('settings.title'), [['profile', 'Profile'], ['visibility', 'Visibility'], ['language', 'Language'], ['account', 'Account']].map(([go, n]) => [t('settings.section' + n), go, cur === go]), 'side')}<div class="main form-page">${top}${body}</div></div></div>`)
  const prof = (o = {}) => `<p>${t('settings.alwaysPublic')}</p><div class="photo">${avatar(s.me, 'xl')}<div class="stack"><p class="label">${t('settings.photo')}</p><p class="note" id="ph-h">${t('settings.photoHelp', { size: 2 })}</p>${o.photo ?? ''}<div class="row"><label class="btn sec small file"><span>${t('settings.photoChange')}</span><input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="ph-h"></label>${o.has ? link(t('settings.photoRemove'), { go: 'profile' }) : ''}</div></div></div><form data-go="profile-saved">${text('dn', t('settings.displayName'), { value: o.blank ? '' : s.me, help: t('settings.displayNameHelp'), err: o.blank && t('validation.required') })}${longText('bi', t('settings.bio'), { rows: 3, value: s.bio, optional: true, help: t('settings.bioHelp') })}<fieldset class="choices"><legend>${t('settings.readingLanguages')}</legend>${['arName', 'enName'].map(x => check(x, t('language.' + x), { on: true })).join('')}</fieldset><div>${o.busy ? btn(t('common.saving'), { busy: true }) : btn(t('settings.save'), { submit: true })}</div></form>`
  const vis = on => `<form data-go="visibility-saved"><fieldset class="choices"><legend>${t('settings.sectionVisibility')}</legend>${check('v1', t('settings.showShelves'), { on, help: t('settings.showShelvesHelp') })}${check('v2', t('settings.showProgress'), { off: !on, help: t('settings.showProgressHelp') })}${check('v3', t('settings.showClubs'), { help: t('settings.showClubsHelp') })}</fieldset><p class="who wide">${icon('lock')}${t('settings.alwaysPrivate')}</p><div class="row">${btn(t('settings.save'), { submit: true })}${link(t('settings.viewProfile'), { href: 'profile.html#own' })}</div></form>`
  const word = esc(t('deleteAccount.confirmWord')), saved = msg(t('settings.saved'))
  const pass = (o = {}) => `<form data-go="password-changed"><h2>${t('settings.changePassword')}</h2>${o.bad ? msg(t('auth.wrongCurrentPassword'), 'bad') : ''}${text('cp', t('auth.currentPassword'), { type: 'password', dir: 'ltr', auto: 'current-password' })}${text('np', t('auth.newPassword'), { type: 'password', dir: 'ltr', auto: 'new-password', help: t('auth.passwordHelp', { min: 8 }), err: o.short && t('validation.passwordShort') })}<div>${btn(t('auth.newPasswordSave'), { submit: true })}</div></form>`
  const leaving = (clubs, o = {}) => `<div class="stack"><h2>${t('deleteAccount.title')}</h2><p class="lead">${t('deleteAccount.intro')}</p></div><ul class="lines facts-list"><li><h3>${t('deleteAccount.goneTitle')}</h3><p>${t('deleteAccount.goneBody')}</p></li><li><h3>${t('deleteAccount.postsTitle')}</h3><p>${t('deleteAccount.postsBody')}</p></li><li><h3>${t('deleteAccount.clubsTitle')}</h3>${clubs}</li></ul><form class="card danger" data-go="${o.go ?? 'delete-word-wrong'}">${text('cw', t('deleteAccount.confirmLabel', { word }), { value: o.v, err: o.bad && t('deleteAccount.confirmMismatch', { word }) })}<div class="row">${o.busy ? btn(t('deleteAccount.deleting'), { busy: true, cls: 'bad' }) : btn(t('deleteAccount.submit'), { submit: true, cls: 'bad' })}${btn(t('deleteAccount.keep'), { go: 'account', cls: 'sec' })}</div></form>`
  const hosted = `<p>${t('deleteAccount.clubArchived', { club: C2.slow.n, count: 5 })}</p><p>${t('deleteAccount.clubDeleted', { club: C2.road.n })}</p><p class="note">${t('deleteAccount.archivedNote')}</p>`
  return {
    profile: wrap('profile', prof()), 'profile-saving': wrap('profile', prof({ busy: true })), 'profile-saved': wrap('profile', prof(), saved), 'name-missing': wrap('profile', prof({ blank: true })), 'photo-saved': wrap('profile', prof({ has: true, photo: msg(t('settings.photoSaved')) })), 'photo-too-large': wrap('profile', prof({ photo: err('ph', t('settings.photoTooLarge', { size: 2 })) })), 'save-failed': wrap('profile', prof(), msg(t('settings.saveError'), 'bad')),
    visibility: wrap('visibility', vis(false)), 'visibility-saved': wrap('visibility', vis(true), saved), language: wrap('language', `${seg('il', t('language.label'), ['العربية', 'English'], k.ar ? 0 : 1)}<p>${t('settings.languageHelp')}</p>`),
    account: wrap('account', `<section class="stack"><div><p class="label">${t('settings.email')}</p><p><bdi dir="ltr">reader@example.com</bdi></p><p class="note">${t('auth.emailHelp')}</p></div><div class="row">${btn(t('settings.changePassword'), { go: 'password', cls: 'sec' })}${btn(t('nav.signOut'), { href: 'sign-in.html#signed-out', cls: 'sec' })}</div></section><section class="stack apart-line"><h2>${t('deleteAccount.title')}</h2><p>${t('deleteAccount.goneBody')}</p><div>${btn(t('deleteAccount.open'), { go: 'delete-hosting-clubs', cls: 'bad-line' })}</div></section>`),
    password: wrap('account', pass()), 'password-wrong': wrap('account', pass({ bad: true })), 'password-too-short': wrap('account', pass({ short: true })), 'password-changed': wrap('account', pass(), msg(t('auth.passwordChanged'))),
    'delete-hosting-clubs': wrap('account', leaving(hosted)), 'delete-no-clubs': wrap('account', leaving(`<p>${t('deleteAccount.clubsNone')}</p>`)), 'delete-word-wrong': wrap('account', leaving(hosted, { bad: true, v: k.ar ? 'حذ' : 'DELET', go: 'deleting' })), deleting: wrap('account', leaving(hosted, { busy: true, v: word })),
    'delete-interrupted': wrap('account', msg(t('deleteAccount.interruptedTitle'), 'bad', `<p class="plain">${t('deleteAccount.interruptedBody')}</p>${btn(t('common.retry'), { href: 'not-there.html#account-deleted', cls: 'bad small' })}`)),
  }
}

export const signIn = k => {
  const { t, B, C, text, btn, link, msg, title, scrap, sparks } = k, v = 'reader@example.com'
  const art = `<div class="beside" aria-hidden="true"><span class="p">${scrap(204, 420, 460, C.blue)}</span><span class="q">${scrap(88, 260, 240, C.lime)}</span><img src="../assets/art/door.webp" alt="">${sparks('lime-ink')}</div>`
  const wrap = b => k.page('sign-in', 'guest', '', `<div class="wrap block entry-page"><div class="form-page">${b}</div>${art}</div>`)
  const mail = (o = {}) => text('em', t('auth.email'), { type: 'email', dir: 'ltr', auto: 'email', mode: 'email', value: o.v, err: o.bad, help: o.help })
  const pass = (label, auto, o = {}) => `<div>${text('pw', label, { type: 'password', dir: 'ltr', auto, ...o })}${link(t('auth.showPassword'), { attrs: ' data-show="pw"' })}</div>`
  const from = `<p class="lead">${t('auth.returnTo', { title: B.farm.t })}</p>`, wide = { submit: true, cls: 'wide' }
  const si = (o = {}) => wrap(`<div class="stack">${title(t('auth.signInTitle'))}${o.plain ? '' : from}</div>${o.top ?? ''}<form data-go="wrong-password">${mail(o)}${pass(t('auth.password'), 'current-password', { err: o.blank })}${o.busy ? btn(t('auth.signIn'), { busy: true, cls: 'wide' }) : btn(t('auth.signIn'), wide)}${link(t('auth.forgot'), { go: 'reset' })}</form><p class="switch">${t('auth.noAccount')} ${link(t('auth.goSignUp'), { go: 'sign-up' })}</p>`)
  const su = (o = {}) => wrap(`<div class="stack">${title(t('auth.signUpTitle'))}${from}</div>${o.top ?? ''}<form data-go="check-email">${text('dn', t('auth.displayName'), { auto: 'nickname', help: t('settings.displayNameHelp'), err: o.bad && t('validation.required') })}${mail({ help: t('auth.emailHelp'), v: o.bad ? 'reader@' : '', bad: o.bad && t('validation.emailInvalid') })}${pass(t('auth.password'), 'new-password', { help: t('auth.passwordHelp', { min: 8 }), err: o.bad && t('validation.passwordShort') })}${btn(t('auth.signUp'), wide)}</form><p class="switch">${t('auth.haveAccount')} ${link(t('auth.goSignIn'), { go: 'sign-in' })}</p>`)
  const ask = (name, body, go, label, top = '') => wrap(`<div class="stack">${title(t(name))}<p class="lead">${t(body)}</p></div>${top}<form data-go="${go}">${mail()}${btn(t(label), wide)}</form>${link(t('auth.goSignIn'), { go: 'sign-in' })}`)
  const check = top => `<div class="stack">${title(t('auth.checkEmailTitle'))}<p class="lead" role="status">${t('auth.checkEmailBody', { email: v })}</p></div>${top}`
  const fresh = (o = {}) => wrap(`${title(t('auth.newPasswordTitle'))}<form data-go="new-password-saved">${pass(t('auth.newPassword'), 'new-password', { help: t('auth.passwordHelp', { min: 8 }), err: o.short && t('validation.passwordShort') })}${btn(t('auth.newPasswordSave'), wide)}</form>`)
  return {
    'sign-in': si(), 'signing-in': si({ v, busy: true }), 'missing-fields': si({ bad: t('validation.required'), blank: t('validation.required') }), 'wrong-password': si({ v, top: msg(t('auth.wrongCredentials'), 'bad') }), 'not-confirmed': si({ v, top: msg(t('auth.notConfirmed'), 'wait', link(t('auth.resend'), { go: 'link-sent-again' })) }), 'too-many-tries': si({ v, top: msg(t('errors.generic'), 'bad', `<p class="plain">${t('errors.rateLimited')}</p>`) }),
    'signed-out': si({ plain: true, top: msg(t('auth.signedOut')) }), 'sign-up': su(), 'sign-up-errors': su({ bad: true }), 'check-email': wrap(check(`<div>${btn(t('auth.resend'), { cls: 'sec', go: 'link-sent-again' })}</div>`)), 'link-sent-again': wrap(msg(t('auth.resent')) + check('')),
    reset: ask('auth.resetTitle', 'auth.resetBody', 'reset-sent', 'auth.resetSend'), 'reset-sent': wrap(`<div class="stack">${title(t('auth.resetTitle'))}</div>${msg(t('auth.resetSent'))}${link(t('auth.goSignIn'), { go: 'sign-in' })}`), 'new-password': fresh(), 'new-password-too-short': fresh({ short: true }), 'new-password-saved': wrap(`${title(t('auth.newPasswordTitle'))}${msg(t('auth.passwordChanged'))}<div>${btn(t('auth.continue'), { href: 'reader-home.html' })}</div>`),
    'link-expired': ask('auth.linkExpiredTitle', 'auth.linkExpiredBody', 'reset-sent', 'auth.resend'),
  }
}

/** Every page that says something is missing, closed or broken. */
export const notThere = k => {
  const { t, btn, link, empty } = k
  const wrap = (art, name, body, action, user = 'guest') => k.page('not-there', user, '', `<div class="wrap block">${empty(art, t(name), t(body), action, 'h1')}</div>`)
  const home = btn(t('errors.goHome'), { href: 'home.html' })
  return {
    'page-not-found': wrap('gap', 'errors.notFoundTitle', 'errors.notFoundBody', home), 'page-stopped': wrap('tipped', 'errors.crashTitle', 'errors.crashBody', btn(t('common.retry'), { go: 'page-stopped' }) + link(t('errors.goHome'), { href: 'reader-home.html' }), 'reader'),
    'book-not-found': wrap('gap', 'book.notFoundTitle', 'book.notFoundBody', btn(t('home.searchLabel'), { href: 'discover.html', ic: 'search' })), 'club-not-found': wrap('one', 'club.notFoundTitle', 'club.notFoundBody', btn(t('home.allClubs'), { href: 'discover.html#clubs' })), 'profile-not-found': wrap('gap', 'profile.notFoundTitle', 'profile.notFoundBody', home),
    'account-deleted': wrap('door', 'deleteAccount.doneTitle', 'deleteAccount.doneBody', home),
  }
}
