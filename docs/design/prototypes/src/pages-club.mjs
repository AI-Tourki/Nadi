const sampleThreads = ar => ar ? {
  zero: ['ما الذي تتوقعونه من الكتاب؟', 'قبل أن نبدأ: ما الذي سمعتموه عنه، وما الذي تفضّلون ألّا تعرفوه؟', 'هند'],
  one: ['خطبة ميجر العجوز', 'هل أقنعتكم الخطبة، أم أقنعكم حماس من سمعها؟', 'سالم'],
  two: ['من شرب الحليب؟', 'اختفى الحليب في آخر الفصل ولم يتوقف عنده أحد طويلًا. هل كان السؤال سيغيّر شيئًا؟', 'نورة'],
  own: ['أثق بهم حتى الآن', 'أثق بالخنازير حتى الآن. تُرى، هل سأغيّر رأيي؟', 'أنت'],
  r1: ['عبدالرحمن بن عبدالعزيز المنصوري', 'كنت أظن أن السؤال سيُطرح في الصباح التالي. عندما لم يُطرح بدأت أقرأ بحذر.'], r2: ['Maya', 'I read that line twice. Everyone notices, and then there is work to do.'],
} : {
  zero: ['What are you expecting?', 'Before we start: what have you heard about it, and what would you rather not know?', 'هند'],
  one: ['Old Major’s speech', 'Did the speech persuade you, or was it the way everyone else took it?', 'Omar'],
  two: ['Who drank the milk?', 'The milk is gone by the end of the chapter and nobody stays on it for long. Would asking have changed anything?', 'Maya'],
  own: ['I trust them so far', 'I trust the pigs so far. I wonder if I’ll change my mind.', 'You'],
  r1: ['عبدالرحمن بن عبدالعزيز المنصوري', 'كنت أظن أن السؤال سيُطرح في الصباح التالي. عندما لم يُطرح بدأت أقرأ بحذر.'], r2: ['Maya', 'I read that line twice. Everyone notices, and then there is work to do.'],
}

export const club = (k, page) => {
  const { t, B, C, u, cover, btn, link, line, who, msgBox, empty, icon, sample, clubLang, rules, skeleton, select, chapters, dialog, closeBtn, avatar } = k, s = sampleThreads(k.ar)
  const ch = n => n ? t('section.chapter', { number: n }) : t('section.beforeStart')
  const head = (c, action) => `<header class="shared" style="margin-inline:calc(50% - 50vw);padding-block:1.75rem"><div class="wrap cols b" style="gap:1.5rem 3rem;align-items:end"><div class="row" style="flex-wrap:nowrap;align-items:start;gap:1.25rem"><a class="w-s" href="book.html" aria-label="${k.esc(c.b.t)}">${cover(c.b)}</a><div class="grow stack g05"><h1 lang="${k.lang(c.n)}" style="font-size:clamp(2rem,1.5rem + 2vw,3rem)">${k.esc(c.n)}</h1><p>${t('club.readsBook', { title: c.b.t })} ${sample}</p><ul class="facts" style="color:inherit"><li>${t('club.hostedBy', { host: c.h })}</li><li>${clubLang(c)}</li></ul></div></div><div class="stack g05">${action}</div></div></header>`
  const joinBox = (c, label, o) => `${btn(label, o)}<p class="note">${rules(c)}</p>`
  const where = (n, o = {}) => `<form class="panel sheet stack" data-go="${o.go ?? 'member'}"><label for="where" style="font:600 var(--text-title)/var(--lh-title) var(--font-book)">${t('club.whereTitle')}</label>${n === null ? '' : line(10, n)}<div class="row" style="align-items:stretch"><div class="grow" style="min-inline-size:11rem">${select('where', n === null ? [t('club.whereUnset'), ...chapters(10).slice(1)] : chapters(10), n ?? 0)}</div>${btn(t('club.whereShow'), { submit: true, cls: n === null ? '' : 'sec' })}</div><p class="note soft">${t('club.whereHelp')}</p></form>`
  const row = (x, n, r, o = {}) => `<li class="stack g05"><div class="row note"><b style="color:var(--color-fig);font-weight:600">${ch(n)}</b>${o.pin ? `<span class="who">${icon('pin')}${t('club.pinned')}</span>` : ''}${o.pub ? who('all') : ''}</div><h3><a class="t-link" href="thread.html${o.pub ? '#visitor' : ''}">${u(x[0])}</a> ${sample}</h3><p class="note soft">${u(x[2])} <span aria-hidden="true">·</span> ${r === null ? t('thread.visitorTitle') : t('club.replyCount', { count: r })}</p></li>`
  const later = (from, last = 10) => `<section class="stack" style="border-block-start:2px dashed var(--color-edge);padding-block-start:1.25rem"><h3>${t('spoiler.later')}</h3><p class="measure">${t('spoiler.laterHelp')}</p><div class="row" style="align-items:end"><div class="field grow" style="min-inline-size:10rem;max-inline-size:18rem"><label for="lat">${t('section.choose')}</label><select id="lat" data-reveal-select="rv">${Array.from({ length: last - from }, (_, i) => `<option data-label="${t('spoiler.reveal', { section: ch(from + i + 1) })}">${ch(from + i + 1)}</option>`).join('')}</select></div>${btn('', { go: 'revealed', cls: 'sec', attrs: ' id="rv"' })}</div></section>`
  const list = (n, items, o = {}) => `<section class="stack" id="talk"><div class="row between"><h2>${t('club.discussions')} <span class="soft" style="font-weight:400">${n ? t('club.upTo', { section: ch(n) }) : t('club.upToStart')}</span></h2>${o.start ? btn(t('club.startThread'), { href: 'thread.html#new' }) : ''}</div>${o.note ? `<p>${o.note}</p>` : ''}${items.length ? `<ul class="rows">${items.join('')}</ul>` : o.empty}</section>`
  const about = (c, how) => `<aside class="stack g2"><section class="stack g05"><h2>${t('club.rules')}</h2>${k.prose(c.l === 'ar' ? 'نذكر الفصل قبل أن نتكلم، ونختلف مع الفكرة لا مع صاحبها.' : 'Say which chapter you mean. Argue with the idea, not the person.', '')}</section>${how ? `<section class="stack g05"><h2>${t('club.howItWorks')}</h2><p>${rules(c)}</p></section>` : ''}</aside>`
  const wrap = (user, c, action, main, extra = '') => page(user, 'discover', `<div class="stack g2 flush">${head(c, action)}<div class="cols b"><div class="stack g3 min0">${main}</div>${about(c, !action.includes(rules(c)))}</div></div>${extra}`)
  const mem = `<div class="row"><p class="who">${icon('check')}${t('club.memberStatus')}</p>${link(t('club.leave'), { open: 'leave' })}</div>`
  const leave = c => dialog('leave', t('club.leaveTitle', { club: c.n }), `<p>${t('club.leaveBody')}</p>`, btn(t('club.leave'), { cls: 'bad', go: 'visitor' }) + closeBtn())
  const A = C.slow, O = C.circle
  const z = row(s.zero, 0, 4, { pin: true }), one = row(s.one, 1, 1), two = row(s.two, 2, 2)
  return {
    'visitor-unknown-place': wrap('guest', A, joinBox(A, t('club.signInToJoin'), { href: 'sign-in.html' }), where(null, { go: 'visitor' }) + list(0, [row(s.zero, 0, null, { pub: true })])),
    visitor: wrap('guest', A, joinBox(A, t('club.signInToJoin'), { href: 'sign-in.html' }), where(2, { go: 'visitor' }) + list(2, [row(s.two, 2, null, { pub: true }), row(s.zero, 0, null, { pub: true })]) + later(2)),
    'visitor-nothing-public': wrap('guest', A, joinBox(A, t('club.signInToJoin'), { href: 'sign-in.html' }), where(null, { go: 'visitor' }) + list(0, [], { empty: `<div class="stack g05"><h3>${t('club.emptyVisitorTitle')}</h3><p>${t('club.emptyVisitorBody')}</p></div>` })),
    'can-request': wrap('reader', A, joinBox(A, t('club.request'), { go: 'pending' }), where(1, { go: 'can-request' }) + list(1, [row(s.zero, 0, null, { pub: true })]) + later(1)),
    'can-join': wrap('reader', O, joinBox(O, t('club.join'), { go: 'member-empty' }), where(null, { go: 'can-join' }) + list(0, [], { empty: `<div class="stack g05"><h3>${t('club.emptyVisitorTitle')}</h3><p>${t('club.emptyVisitorBody')}</p></div>` })),
    pending: wrap('reader', A, msgBox(`<b>${t('club.pendingTitle')}</b>`, 'wait', `<p>${t('club.pendingBody')}</p>${link(t('club.cancelRequest'), { go: 'can-request' })}`), where(1, { go: 'pending' }) + list(1, [row(s.zero, 0, null, { pub: true })])),
    member: wrap('reader', O, mem, where(2) + list(2, [z, two, one], { start: true }) + later(2), leave(O)),
    'member-reply-only': wrap('reader', A, mem, where(2, { go: 'member-reply-only' }) + list(2, [z, two, one], { note: t('club.canReplyOnly') }) + later(2), leave(A)),
    'member-read-only': wrap('reader', A, mem, where(1, { go: 'member-read-only' }) + list(1, [z, one], { note: t('club.readOnly') }) + later(1), leave(A)),
    'member-empty': wrap('reader', O, mem, where(1, { go: 'member' }) + list(1, [], { empty: empty('club-empty', t('club.emptyTitle'), t('club.emptyBody'), btn(t('club.startThread'), { href: 'thread.html#new' }), 'h3') }) + later(1), leave(O)),
    revealed: wrap('reader', O, mem, where(2) + `<section class="stack"><div class="msg wait" role="status" tabindex="-1" data-focus>${icon('eye')}<div class="grow row between"><p>${t('spoiler.revealed', { section: ch(3) })}</p>${link(t('spoiler.hideAgain'), { go: 'member' })}</div></div><p>${t('spoiler.revealedEmpty', { section: ch(3) })}</p></section>` + list(2, [z, two, one], { start: true }), leave(O)),
    host: wrap('reader', A, `<p class="who">${icon('check')}${t('club.hostStatus')}</p>${btn(t('club.manage'), { href: 'host.html', cls: 'sec' })}`, where(2, { go: 'host' }) + list(2, [z, two, one], { start: true }) + later(2)),
    'long-name-named-sections': wrap('reader', C.long, joinBox(C.long, t('club.request'), { go: 'pending' }), `<form class="panel sheet stack" data-go="long-name-named-sections"><label for="w2" style="font:600 var(--text-title)/var(--lh-title) var(--font-book)">${t('club.whereTitle')}</label>${select('w2', [t('club.whereUnset'), 'القسم الافتتاحي', 'حتى نقطة التوقف الأولى', 'نهاية الكتاب'], 1)}<p class="note soft">${t('club.whereHelp')}</p></form>` + list(0, [], { empty: `<p>${t('club.emptyReadOnlyBody')}</p>` })),
    removed: wrap('reader', A, msgBox(`<b>${t('club.removedTitle')}</b>`, 'wait', `<p>${t('club.removedBody')}</p>`), list(0, [row(s.zero, 0, null, { pub: true })])),
    archived: wrap('reader', A, msgBox(`<b>${t('club.archivedTitle')}</b>`, 'wait', `<p>${t('club.archivedBody')}</p>`), where(2, { go: 'archived' }) + list(2, [z, two, one])),
    loading: wrap('reader', O, mem, where(2) + `<section class="stack" aria-busy="true"><h2>${t('club.discussions')}</h2><p role="status">${t('common.loading')}</p>${skeleton(80, 45, 70, 35)}</section>`, leave(O)),
    error: wrap('reader', O, mem, where(2) + `<section class="stack"><h2>${t('club.discussions')}</h2>${msgBox(t('club.errorTitle'), 'bad', btn(t('common.retry'), { go: 'member', cls: 'sec small' }))}</section>`, leave(O)),
    'not-found': page('guest', 'discover', empty('door', t('club.notFoundTitle'), t('club.notFoundBody'), btn(t('home.allClubs'), { href: 'discover.html#clubs' }), 'h1')),
  }
}

export const thread = (k, page) => {
  const { t, C, u, btn, link, who, msgBox, icon, sample, field, input, area, select, radios, dialog, closeBtn, more, avatar, empty, chapters, date } = k, s = sampleThreads(k.ar), c = C.circle
  const ch = n => t('section.chapter', { number: n })
  const crumb = `<p><a class="link" href="club.html#member" style="color:inherit">${icon('back', 'flip')}${u(c.n)}</a></p>`
  const by = (n, when) => `<div class="row" style="flex-wrap:nowrap">${avatar(n)}<div class="grow"><a class="t-link" href="profile.html" style="font-weight:600">${u(n)}</a> ${sample}<br><span class="note soft">${date(when)}</span></div></div>`
  const report = dialog('report', t('report.title'), `<p>${t('report.body')}</p>${radios('why', t('report.legend'), [t('report.spoiler'), t('report.inappropriate'), t('report.other')])}${field('rd', t('report.details'), area('rd', { rows: 2 }), { optional: true })}`, btn(t('report.submit'), { go: 'reported' }) + closeBtn())
  const post = (x, o = {}) => `<article class="stack"><div class="row between" style="flex-wrap:nowrap"><div class="row note"><b style="color:var(--color-fig)">${ch(2)}</b>${who(o.pub ? 'all' : 'members')}</div>${o.menu === false ? '' : more(o.own ? link(t('share.removeCopy'), { open: 'rmcopy', cls: 'bad' }) : link(t('report.action'), { open: 'report' }))}</div><h1>${u(x[0], 'span')}</h1>${by(x[2], '2026-10-02')}${k.prose(x[1], 'read', ' style="font-size:1.625rem"')}${o.own ? `<p class="note who">${icon('lock')}${t('thread.fromJournal')}</p>` : ''}</article>`
  const reply = (r, when) => `<li class="stack"><div class="row between" style="flex-wrap:nowrap;align-items:start">${by(r[0], when)}${more(link(t('report.action'), { open: 'report' }))}</div>${k.prose(r[1])}</li>`
  const two = `<ul class="rows">${reply(s.r1, '2026-10-05')}${reply(s.r2, '2026-11-20')}</ul>`
  const form = (o = {}) => `<form class="stack" data-go="${o.go ?? 'member'}">${o.status ?? ''}${field('rep', t('thread.replyLabel'), area('rep', { value: o.value }))}<p class="note soft">${t('thread.replySpoilerNote', { section: ch(2) })}</p>${btn(t('thread.reply'), { submit: true })}</form>`
  const replies = (n, body) => `<section class="stack"><h2>${n ? t('club.replyCount', { count: n }) : t('thread.noReplies')}</h2>${body}</section>`
  const wrap = (b, user = 'reader') => page(user, 'discover', `<div class="measure stack g2" style="margin-inline:auto">${crumb}${b}</div>${report}`)
  const gate = (title, body, reached) => wrap(`<section class="panel shared stack"><h1 style="font-size:var(--text-title)">${title}</h1><p>${body}</p><div class="stack g05" style="display:grid;justify-items:start">${reached ? btn(t('spoiler.reached', { section: ch(2) }), { go: 'member' }) : ''}${btn(t('spoiler.revealOnce'), { go: 'revealed', cls: 'sec' })}${link(t('spoiler.goBack'), { href: 'club.html#member' })}</div></section>`)
  const make = (o = {}) => wrap(`<form class="stack g2" data-go="member"><h1>${t('thread.newTitle')}</h1>${o.status ?? ''}${field('sec', t('thread.sectionLabel'), select('sec', chapters(10), 2))}${field('tt', t('thread.titleLabel'), input('tt', { value: o.v ? s.two[0] : '', help: true }), { help: t('thread.titleHelp') })}${field('bd', t('thread.bodyLabel'), area('bd', { rows: 5, value: o.v ? s.two[1] : '' }))}${radios('aud', t('thread.audienceLabel'), [t('thread.audienceMembers'), t('thread.audiencePublic')], 0, t('thread.audiencePublicHelp'))}<div class="row">${btn(t('thread.publish'), { submit: true })}${btn(t('common.cancel'), { href: 'club.html#member', cls: 'sec' })}</div></form>`)
  return {
    member: wrap(post(s.two) + replies(2, two + form())),
    'no-replies': wrap(post(s.two) + replies(0, `<p>${t('thread.noRepliesBody')}</p>${form()}`)),
    'reply-failed': wrap(post(s.two) + replies(2, two + form({ status: msgBox(t('thread.replyError'), 'bad'), value: k.ar ? 'أظن أن السؤال وحده كان سيكفي.' : 'I think asking would have been enough on its own.' }))),
    'read-only': wrap(post(s.two) + replies(2, `${two}<p>${t('club.readOnly')}</p>`)),
    'beyond-your-place': gate(t('spoiler.revealTitle', { section: ch(2) }), t('spoiler.revealBody', { current: ch(1) }), true),
    'place-unknown': gate(t('spoiler.revealTitleUnknown'), t('spoiler.revealBodyUnknown'), false),
    revealed: wrap(`<div class="msg wait" role="status" tabindex="-1" data-focus>${icon('eye')}<div class="grow row between"><p>${t('spoiler.revealed', { section: ch(2) })}</p>${link(t('spoiler.hideAgain'), { go: 'beyond-your-place' })}</div></div>` + post(s.two) + replies(2, two + form())),
    visitor: wrap(post(s.two, { pub: true, menu: false }) + `<section class="panel shared stack"><h2>${t('thread.visitorTitle')}</h2><p>${t('thread.visitorBody')}</p>${btn(t('thread.seeClub'), { href: 'club.html#visitor' })}</section>`, 'guest'),
    'members-only': page('guest', 'discover', empty('door', t('thread.membersOnlyTitle'), t('thread.membersOnlyBody'), btn(t('thread.seeClub'), { href: 'club.html#visitor-nothing-public' }), 'h1')),
    'own-copy': wrap(post(s.own, { own: true }) + replies(1, `<ul class="rows">${reply(s.r1, '2026-10-05')}</ul>${form({ go: 'own-copy' })}`) + dialog('rmcopy', t('share.removeTitle', { club: c.n }), `<p>${t('share.removeBody')}</p>`, btn(t('share.removeCopy'), { cls: 'bad', go: 'author-removed' }) + closeBtn())),
    'author-removed': wrap(`<article class="stack"><b class="note" style="color:var(--color-fig)">${ch(2)}</b><h1 class="soft" style="font-size:var(--text-title)">${t('thread.removedByAuthor')}</h1></article>` + replies(1, `<ul class="rows">${reply(s.r1, '2026-10-05')}</ul>`)),
    reported: wrap(`<div tabindex="-1" data-focus>${msgBox(t('report.sent'))}</div>` + post(s.two) + replies(2, two + form())),
    new: make(),
    'post-failed': make({ v: true, status: msgBox(t('thread.publishError'), 'bad') }),
  }
}

export const share = (k, page) => {
  const { t, B, C, u, btn, link, who, msgBox, icon, field, area, select, radios, sample, chapters, empty, err } = k, s = sampleThreads(k.ar), text = s.own[1], ch = n => t('section.chapter', { number: n })
  const wrap = b => page('reader', 'home', `<div class="stack g2"><div class="stack measure"><h1>${t('share.title')}</h1><p>${t('share.intro')}</p></div>${b}</div>`)
  const form = (o = {}) => { const c = o.club ?? C.circle, named = ['القسم الافتتاحي', 'حتى نقطة التوقف الأولى', 'نهاية الكتاب']
    return `<form class="cols half" style="gap:0" data-go="shared"><section class="panel private stack"><p>${who('you')}</p><h2>${t('share.originalLabel')}</h2><p class="note" style="font-weight:600">${o.named ? t('section.opening') : ch(2)}</p><p class="read">${o.named ? (k.ar ? 'أقرأ ببطء عن قصد. لا أريد أن أسبق الرواية.' : 'Reading slowly on purpose. I don’t want to get ahead of this one.') : text}</p></section>
<section class="panel shared stack" style="--gap:1.25rem"><p>${who(o.pub ? 'all' : 'members')}</p><h2>${t('share.copyLabel')}</h2>${o.status ?? ''}
${field('cl', t('share.clubLabel'), select('cl', o.named ? [c.n] : [C.circle.n, C.slow.n], 0))}
<div class="field"><label for="sc">${t('share.sectionLabel')}</label>${o.named ? `<p class="note">${t('share.sectionUnsure', { section: t('section.opening') })}</p>${select('sc', [t('section.choose'), ...named], 0, o.missing ? ' aria-invalid="true" aria-describedby="sc-e"' : '')}${o.missing ? err('sc-e', t('validation.sectionRequired')) : ''}` : `${select('sc', chapters(10), 2)}<small style="color:inherit">${t('share.sectionMatched')}</small>`}</div>
${field('ct', t('thread.titleLabel'), k.input('ct', { value: o.named ? '' : s.own[0] }))}
${field('cb', t('share.textLabel'), area('cb', { rows: 4, value: o.named ? (k.ar ? 'أقرأ ببطء عن قصد. لا أريد أن أسبق الرواية.' : 'Reading slowly on purpose. I don’t want to get ahead of this one.') : text }))}<p class="note" style="margin-block-start:.35rem">${t('share.textHelp')}</p>
${radios('aud', t('thread.audienceLabel'), [t('thread.audienceMembers'), t('thread.audiencePublic')], 0, t('thread.audiencePublicHelp'))}
<div class="row">${btn(t('share.publish', { club: c.n }), { submit: !o.named, go: o.named ? 'section-missing' : '' })}${btn(t('common.cancel'), { href: 'book.html', cls: 'sec' })}</div></section></form>` }
  return {
    preview: wrap(form()),
    'section-uncertain': wrap(form({ named: true, club: C.long })),
    'section-missing': wrap(form({ named: true, club: C.long, missing: true })),
    failed: wrap(form({ status: msgBox(t('share.error'), 'bad') })),
    shared: page('reader', 'home', `<div class="panel shared stack measure" tabindex="-1" data-focus role="status"><h1 style="font-size:var(--text-title)">${t('share.doneTitle', { club: C.circle.n })}</h1><p>${t('share.doneBody', { section: ch(2) })}</p><div class="row">${btn(t('share.viewInClub'), { href: 'thread.html#own-copy' })}${link(t('reflection.backToBook'), { href: 'book.html' })}</div></div>`),
    'no-club': page('reader', 'home', empty('club-empty', t('share.noClubTitle'), t('share.noClubBody'), btn(t('share.findClub'), { href: 'discover.html#clubs' }) + btn(t('nav.createClub'), { href: 'create-club.html', cls: 'sec' }), 'h1')),
  }
}

export const createClub = (k, page) => {
  const { t, B, C, cover, btn, link, msgBox, empty, field, input, area, select, radios, icon } = k
  const v = k.ar ? ['مزرعة على مهل', 'نقرأ فصلًا في الأسبوع ونكتب متى شئنا.', 'نذكر الفصل قبل أن نتكلم، ونختلف مع الفكرة لا مع صاحبها.'] : ['Four Legs, One Table', 'A chapter a week. Write whenever you get there.', 'Say which chapter you mean. Argue with the idea, not the person.']
  const secs = ['القسم الافتتاحي', 'حتى نقطة التوقف الأولى', 'نهاية الكتاب']
  const own = `<div class="stack g05"><ol class="rows">${secs.map((x, i) => `<li class="row" style="flex-wrap:nowrap;padding-block:.5rem;gap:.25rem"><span class="note" aria-hidden="true">${i + 1}</span><div class="grow"><label class="vh" for="s${i}">${t('createClub.sectionName')} ${i + 1}</label>${input('s' + i, { value: x })}</div>${[['up', 'moveUp'], ['down', 'moveDown'], ['x', 'removeSection']].map(([ic, m]) => `<button type="button" class="link" data-move="${m}" style="min-inline-size:44px;justify-content:center" aria-label="${t('createClub.' + m, { section: x })}">${icon(ic)}</button>`).join('')}</li>`).join('')}</ol>${link(t('createClub.sectionsAdd'), { attrs: ' data-move="add"' })}</div>`
  const form = (o = {}) => page('reader', 'discover', `<div class="stack g2"><div class="stack g05"><h1>${t('createClub.title')}</h1><p>${t('createClub.intro')}</p></div>${o.status ?? ''}<form class="cols b" data-go="created"><div class="stack g2 min0">
<div class="stack g05"><p class="label">${t('createClub.book')}</p>${o.bad ? `${btn(t('createClub.bookChoose'), { href: 'discover.html', cls: 'sec', ic: 'search', attrs: ' aria-describedby="b-e"' })}${k.err('b-e', t('validation.bookRequired'))}` : `<div class="row" style="flex-wrap:nowrap"><span class="w-xs">${cover(o.own ? B.qalaq : B.farm, 'xs')}</span><p class="read grow">${k.u((o.own ? B.qalaq : B.farm).t)}<br><span class="note soft" style="font-family:var(--font-ui)">${t('createClub.bookHelp')}</span></p>${link(t('common.change'), { href: 'discover.html' })}</div>`}</div>
${field('nm', t('createClub.name'), input('nm', { value: o.bad ? '' : v[0], invalid: o.bad, help: !o.bad }), { help: t('createClub.nameHelp'), err: o.bad && t('validation.nameRequired') })}
${field('ds', t('createClub.description'), area('ds', { rows: 2, value: v[1] }), { optional: true })}
${field('lg', t('createClub.language'), select('lg', [t('language.arName'), t('language.enName')], k.ar ? 0 : 1), { help: t('createClub.languageHelp') })}
${field('rl', t('createClub.rules'), area('rl', { rows: 3, value: v[2] }), { help: t('createClub.rulesHelp') })}
${radios('jn', t('createClub.joinLegend'), [t('createClub.joinOpen'), t('createClub.joinApproval')], 1)}${radios('st', t('createClub.startLegend'), [t('createClub.allMembers'), t('createClub.selectedMembers')], 1)}${radios('rp', t('createClub.replyLegend'), [t('createClub.allMembers'), t('createClub.selectedMembers')], 0)}
${radios('sx', t('createClub.sections'), [t('createClub.sectionsUseBook'), t('createClub.sectionsOwn')], o.own ? 1 : 0, t('createClub.sectionsHelp'))}${o.own ? own : ''}</div>
<aside class="stack"><div class="panel shared stack" style="position:sticky;inset-block-start:1rem"><h2>${t('createClub.previewTitle')}</h2><p>${k.rules(C.slow)}</p>${btn(t('createClub.submit'), { submit: !o.bad, go: o.bad ? 'missing-fields' : '' })}</div></aside></form></div>`)
  return {
    form: form(), 'own-sections': form({ own: true }), 'missing-fields': form({ bad: true, status: `<div tabindex="-1" data-focus>${msgBox(t('validation.summary', { count: 2 }), 'bad')}</div>` }), failed: form({ status: msgBox(t('createClub.error'), 'bad') }),
    created: page('reader', 'discover', empty('club-empty', t('createClub.created', { club: v[0] }), t('host.noMembersBody'), btn(t('thread.seeClub'), { href: 'club.html#host' }) + btn(t('host.copyLink'), { cls: 'sec', go: 'link-copied' }), 'h1')),
    'link-copied': page('reader', 'discover', `<div class="stack g2">${msgBox(t('host.linkCopied'))}${empty('club-empty', t('createClub.created', { club: v[0] }), t('host.noMembersBody'), btn(t('thread.seeClub'), { href: 'club.html#host' }) + btn(t('host.copyLink'), { cls: 'sec', go: 'link-copied' }), 'h1')}</div>`),
    'signed-out': page('guest', 'discover', empty('door', t('createClub.signInTitle'), t('createClub.signInBody'), btn(t('nav.signIn'), { href: 'sign-in.html' }), 'h1')),
  }
}

export const host = (k, page) => {
  const { t, C, u, btn, link, msgBox, empty, icon, sample, avatar, dialog, closeBtn, radios, field, area, select, chapters } = k, s = sampleThreads(k.ar), c = C.slow, ch = n => t('section.chapter', { number: n })
  const tabs = [['requests', 'Requests', 2], ['reports', 'Reports', 1], ['members', 'Members', 0], ['rules', 'Settings', 0]]
  const wrap = (cur, body, status = '', o = {}) => page('reader', 'discover', `<div class="stack g2"><div class="stack g05"><p><a class="link" style="color:inherit" href="club.html#host">${icon('back', 'flip')}${u(c.n)}</a></p><h1>${t('host.title')}</h1></div><div class="cols c"><nav class="subnav side" aria-label="${t('host.title')}">${tabs.map(([g, n, x]) => `<a href="#${g}"${cur === g ? ' aria-current="page"' : ''}>${t('host.tab' + n)}${x && !o.clear ? ` <span class="note">(${x})</span>` : ''}</a>`).join('')}</nav><div class="stack g2 min0 measure" style="max-inline-size:44rem">${status ? `<div tabindex="-1" data-focus>${msgBox(status)}</div>` : ''}${body}</div></div></div>`)
  const people = [s.r1[0], k.ar ? 'ريم' : 'Lina']
  const req = list => `<ul class="rows">${list.map(n => `<li class="row between"><div class="row grow" style="flex-wrap:nowrap;min-inline-size:14rem">${avatar(n)}<p class="grow"><a class="t-link" href="profile.html" style="font-weight:600">${u(n)}</a> ${sample}</p></div><div class="row">${btn(t('host.approve'), { go: 'request-approved', cls: 'small' })}${btn(t('host.decline'), { go: 'no-requests', cls: 'small sec' })}</div></li>`).join('')}</ul>`
  const rep = `<article class="panel sheet stack"><div class="stack g05"><p class="who">${icon('alert')}${t('host.reportSpoiler')}</p><p class="note soft">${t('host.reportedBy', { name: people[1] })} · ${t('host.postedIn', { section: ch(1) })}</p></div><div class="stack g05"><h2>${u(s.two[0])} ${sample}</h2><p class="read">${s.two[1]}</p><p class="note soft">${u(s.two[2])}</p></div><div class="row">${btn(t('host.move'), { open: 'move' })}${btn(t('host.keep'), { go: 'no-reports', cls: 'sec' })}${btn(t('host.remove'), { open: 'kill', cls: 'bad sec' })}</div></article>${dialog('move', t('host.move'), field('mv', t('host.moveLabel'), select('mv', chapters(10), 2)), btn(t('host.moveConfirm'), { go: 'post-moved' }) + closeBtn())}${dialog('kill', t('host.removePostTitle'), `<p>${t('host.removePostBody')}</p>`, btn(t('host.remove'), { cls: 'bad', go: 'no-reports' }) + closeBtn())}`
  const members = `<h2>${t('host.memberCount', { count: 2 })}</h2><ul class="rows">${people.map((n, i) => `<li class="row between"><div class="row grow" style="flex-wrap:nowrap;min-inline-size:14rem">${avatar(n)}<p class="grow"><a class="t-link" href="profile.html" style="font-weight:600">${u(n)}</a> ${sample}</p></div><div class="row"><label class="opt" style="padding:.4rem 0"><input type="checkbox"${i ? ' checked' : ''} aria-label="${t('host.canPostFor', { name: n })}"><b aria-hidden="true">${t('host.canPost')}</b></label>${link(t('host.removeMember'), { open: 'out', cls: 'bad' })}</div></li>`).join('')}</ul><p class="note soft">${t('host.privacyNote')}</p>${dialog('out', t('host.removeMemberTitle', { name: people[0] }), `<p>${t('host.removeMemberBody')}</p>`, btn(t('host.removeMember'), { cls: 'bad', go: 'members' }) + closeBtn())}`
  const rulesForm = `<form class="stack g2" data-go="rules-saved">${field('rl', t('createClub.rules'), area('rl', { value: k.ar ? 'نذكر الفصل قبل أن نتكلم، ونختلف مع الفكرة لا مع صاحبها.' : 'Say which chapter you mean. Argue with the idea, not the person.' }))}${radios('jn', t('createClub.joinLegend'), [t('createClub.joinOpen'), t('createClub.joinApproval')], 1)}${radios('st', t('createClub.startLegend'), [t('createClub.allMembers'), t('createClub.selectedMembers')], 1)}${radios('rp', t('createClub.replyLegend'), [t('createClub.allMembers'), t('createClub.selectedMembers')], 0)}${btn(t('common.save'), { submit: true })}</form>`
  const none = (a, b, x = '') => `<div class="stack"><h2>${t(a)}</h2><p>${t(b)}</p>${x}</div>`
  return {
    requests: wrap('requests', req(people)), 'request-approved': wrap('requests', req([people[1]]), t('host.approved', { name: people[0] })), 'no-requests': wrap('requests', none('host.noRequests', 'host.noRequestsBody'), '', { clear: true }),
    reports: wrap('reports', rep), 'report-beyond-your-place': wrap('reports', `<article class="panel sheet stack"><p class="who">${icon('alert')}${t('host.reportSpoiler')}</p><p>${t('host.beyondPlace', { section: ch(6) })}</p>${btn(t('host.showPost'), { go: 'reports' })}</article>`), 'post-moved': wrap('reports', none('host.noReports', 'host.noReportsBody'), t('host.moved', { section: ch(2) }), { clear: true }), 'no-reports': wrap('reports', none('host.noReports', 'host.noReportsBody'), '', { clear: true }),
    members: wrap('members', members), 'no-members': wrap('members', `<div class="stack"><h2>${t('host.memberCount', { count: 0 })}</h2><p>${t('host.noMembersBody')}</p>${btn(t('host.copyLink'), { cls: 'sec', go: 'member-link-copied' })}</div>`, '', { clear: true }), 'member-link-copied': wrap('members', none('host.tabMembers', 'host.noMembersBody'), t('host.linkCopied'), { clear: true }),
    rules: wrap('rules', rulesForm), 'rules-saved': wrap('rules', rulesForm, t('host.settingsSaved')),
    'not-the-host': page('reader', 'discover', empty('door', t('host.deniedTitle'), t('host.deniedBody'), btn(t('thread.seeClub'), { href: 'club.html' }), 'h1')),
  }
}
