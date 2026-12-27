// Finding a cover for a book a reader added. The candidates are real Open Library records; `details-missing` blanks one on purpose.
export const bookCover = (k, page) => {
  const { t, B, A, btn, link, msgBox, empty, dialog, closeBtn, icon, skeleton, cover, esc, u } = k
  const language = code => new Intl.DisplayNames(k.L, { type: 'language' }).of(code)
  const records = [
    { id: 'OL34854536M', t: 'مزرعة الحيوان : رواية', a: 'George Orwell', y: '2014', l: 'ar', src: 'animal-farm-ar' },
    { id: 'OL15551754M', t: 'Animal Farm', a: 'George Orwell', y: '1945', l: 'en', src: 'animal-farm-en' },
    { id: 'OL16181323M', t: 'Animal farm', a: 'George Orwell', y: '1962', l: 'en' },
  ]
  const picture = (r, alt = '') => `<span class="cover real"><img src="${A}/covers/${r.src}.webp" alt="${alt}"></span>`
  const chosen = records[k.ar ? 0 : 1]
  const contact = '[RIGHTS_CONTACT]' // Open question: the owner has not chosen an address.
  const removal = dialog('removal', t('cover.removalTitle'), `<p>${t('cover.removalBody', { contact })}</p><p>${t('cover.removalAfter')}</p>`, closeBtn(t('common.close')))

  /** The top of the book page, which is all this feature adds to it. */
  const book = (b, o = {}) => page('reader', 'discover', `<div class="stack g2">${o.message ? `<div tabindex="-1" data-focus>${msgBox(o.message)}</div>` : ''}<header class="book-head"><span class="w-s">${o.real ? picture(chosen, t('common.coverAlt', { title: b.t })) : cover(b, '', true)}</span>
<div class="stack g05"><h1 lang="${k.lang(b.t)}">${esc(b.t)}</h1>${b.t2 ? `<p class="read soft">${u(b.t2)}</p>` : ''}<p>${t('common.by', { author: b.a })}</p>${o.real ? `<p class="note"><a href="https://openlibrary.org/books/${chosen.id}">${t('cover.source')}</a></p>` : ''}</div>
<div class="status stack g05">${o.adder === false ? '' : `<div class="row">${btn(t(o.real ? 'cover.change' : 'cover.find'), { go: 'searching', cls: 'sec', ic: 'search', attrs: ' aria-describedby="lookup"' })}</div><p class="note soft measure" id="lookup">${t('cover.lookupNote')}</p>`}${o.real ? `<div class="row">${link(t('cover.removalLink'), { open: 'removal' })}</div>` : ''}</div></header></div>${o.real ? removal : ''}`)

  const picker = (body, b = B.farm) => page('reader', 'discover', `<div class="stack g2 measure"><h1>${t('cover.heading', { title: b.t })}</h1>${body}</div>`)
  const candidate = (r, i, failed) => `<li class="row" style="flex-wrap:nowrap;align-items:start;gap:1.25rem"><span class="w-s">${failed ? `<span class="cover real missing">${icon('alert')}</span>` : picture(r)}</span>
<div class="grow stack g05"><h2 class="read" id="c${i}">${u(r.t)}</h2><p class="note soft">${t('common.by', { author: r.a })}</p><ul class="facts" id="f${i}"><li>${r.y ?? t('cover.yearUnknown')}</li><li>${r.l ? t('cover.editionIn', { language: language(r.l) }) : t('cover.editionUnknown')}</li></ul>
${failed ? `<p class="note"><b>${t('cover.imageFailed')}.</b> ${t('cover.imageFailedNote')}</p><div class="row">${btn(t('common.retry'), { go: 'results', cls: 'sec small', attrs: ` aria-describedby="c${i} f${i}"` })}</div>` : `<div class="row">${btn(t('cover.use'), { go: 'saved', cls: 'small', attrs: ` aria-describedby="c${i} f${i}"` })}</div>`}</div></li>`
  const results = (o = {}) => { const list = o.failed ? records : records.slice(0, 2); return picker(`${o.top ?? ''}<div class="stack g05"><p role="status" tabindex="-1"${o.top ? '' : ' data-focus'}>${t('cover.found', { count: list.length })}</p><p>${t('cover.check')}</p></div>
<ul class="rows">${list.map((r, i) => candidate(o.unknown && i === 1 ? { ...r, y: null, l: null } : r, i, o.failed === i)).join('')}</ul>
<div class="row">${o.has ? btn(t('cover.restore'), { go: 'restored', cls: 'sec' }) : btn(t('cover.keep'), { go: 'start', cls: 'sec' })}</div>`) }
  const stopped = (title, body, retry) => picker(`<div tabindex="-1" data-focus>${msgBox(`<b>${t(title)}</b>`, retry ? 'bad' : 'wait', `<p>${t(body)}</p>`)}</div><div class="row">${retry ? btn(t('common.retry'), { go: 'searching' }) : ''}${btn(t('cover.backToBook'), { go: 'start', cls: 'sec' })}</div>`)
  const row = `<li class="row" style="flex-wrap:nowrap;align-items:start;gap:1.25rem"><span class="w-s"><span class="skel" style="aspect-ratio:2/3;block-size:auto"></span></span><div class="grow stack">${skeleton(60, 35, 45)}</div></li>`
  return {
    start: book(B.farm),
    searching: picker(`<p role="status" tabindex="-1" data-focus>${t('cover.searching')}</p><ul class="rows" aria-hidden="true">${row.repeat(3)}</ul><div class="row">${btn(t('common.cancel'), { go: 'start', cls: 'sec' })}</div>`),
    results: results(),
    'changing-a-cover': results({ has: true }),
    'details-missing': results({ unknown: true }),
    'image-fails': results({ failed: 2 }),
    'nothing-found': picker(`<div tabindex="-1" data-focus role="status">${empty('shelf-gap', t('cover.emptyTitle'), t('cover.emptyBody'), btn(t('cover.backToBook'), { go: 'start' }))}</div>`, B.qalaq),
    unavailable: stopped('cover.unavailableTitle', 'cover.unavailableBody', true),
    'too-many': stopped('cover.tooManyTitle', 'cover.tooManyBody', false),
    'save-failed': results({ top: `<div tabindex="-1" data-focus>${msgBox(t('cover.saveFailed'), 'bad')}</div>` }),
    saved: book(B.farm, { real: true, message: t('cover.saved') }),
    restored: book(B.farm, { message: t('cover.restored') }),
    'seen-by-others': book(B.farm, { real: true, adder: false }),
  }
}
