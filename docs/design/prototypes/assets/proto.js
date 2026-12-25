// Prototype behaviour only. Each state lives in a <template>, so gated text is not in the page until its state is chosen.
const root = document.getElementById('root'), pick = document.getElementById('state')
const show = (name, { first, keep } = {}) => {
  const kept = Object.fromEntries([...root.querySelectorAll('textarea')].map(t => [t.name, t.value]))
  document.querySelectorAll('dialog[open]').forEach(d => d.close())
  const tpl = document.getElementById('s-' + name) ?? document.querySelector('template')
  root.replaceChildren(tpl.content.cloneNode(true))
  pick.value = tpl.id.slice(2)
  history.replaceState(null, '', '#' + pick.value)
  document.querySelectorAll('a[data-lang]').forEach(a => { a.href = a.href.split('#')[0] + '#' + pick.value })
  root.querySelectorAll('textarea[data-keep]').forEach(t => { if (keep && /failed|missing/.test(name) && kept[t.name]) t.value = kept[t.name] })
  root.querySelectorAll('[data-reveal-select]').forEach(sync)
  if (!first) (root.querySelector('[data-focus]') ?? root.querySelector('main'))?.focus()
}
const sync = s => { document.getElementById(s.dataset.revealSelect).textContent = s.selectedOptions[0].dataset.label }
pick.addEventListener('change', () => show(pick.value))
addEventListener('hashchange', () => show(location.hash.slice(1)))
document.addEventListener('change', e => { if (e.target.matches('[data-reveal-select]')) sync(e.target) })
document.addEventListener('click', e => {
  const move = e.target.closest('[data-move]')
  if (!move) return
  const li = move.closest('li'), list = li?.parentElement ?? move.previousElementSibling
  if (move.dataset.move === 'moveUp') li.previousElementSibling?.before(li)
  if (move.dataset.move === 'moveDown') li.nextElementSibling?.after(li)
  if (move.dataset.move === 'removeSection') li.remove()
  if (move.dataset.move === 'add') { const row = list.lastElementChild.cloneNode(true); row.querySelector('input').value = ''; list.append(row); row.querySelector('input').focus() }
  list.querySelectorAll('li > [aria-hidden]').forEach((n, i) => { n.textContent = i + 1 })
  if (move.dataset.move.startsWith('move')) move.focus()
})
document.addEventListener('submit', e => { e.preventDefault(); const go = e.submitter?.dataset.go ?? e.target.dataset.go; if (go) show(go, { keep: true }) })
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-open],[data-close]')
  if (!b || b.type === 'submit') return
  if (b.dataset.open) document.getElementById(b.dataset.open).showModal()
  else if ('close' in b.dataset) b.closest('dialog').close()
  else show(b.dataset.go, { keep: true })
})
show(location.hash.slice(1), { first: true })
