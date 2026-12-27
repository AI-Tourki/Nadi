// Prototype behaviour only. Each state is a <template>, so hidden text is not in the page until its state is chosen.
const root = document.getElementById('root'), pick = document.getElementById('state')
const show = (name, first) => {
  const kept = Object.fromEntries([...root.querySelectorAll('textarea')].map(t => [t.name, t.value]))
  const tpl = document.getElementById('s-' + name) ?? document.querySelector('template')
  root.replaceChildren(tpl.content.cloneNode(true))
  pick.value = tpl.id.slice(2)
  history.replaceState(null, '', '#' + pick.value)
  root.querySelectorAll('a[data-lang]').forEach(a => { a.href = a.href.split('#')[0] + '#' + pick.value })
  if (/failed/.test(pick.value)) root.querySelectorAll('textarea').forEach(t => { if (kept[t.name]) t.value = kept[t.name] })
  seam()
  if (!first) { (root.querySelector('[data-focus]') ?? root.querySelector('main')).focus(); scrollTo(0, 0) }
}
/** On phones the halves differ in height, so the tape has to be told where the seam is. */
const seam = () => root.querySelectorAll('.sheet').forEach(s => s.style.setProperty('--seam', s.querySelector('.one').offsetHeight - 10 + 'px'))
new ResizeObserver(seam).observe(root)
pick.addEventListener('change', () => show(pick.value))
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== pick.value && document.getElementById('s-' + h)) show(h) })
document.addEventListener('submit', e => { e.preventDefault(); const { go, to } = e.target.dataset; if (to) location.href = to; else if (go) show(go) })
document.addEventListener('change', e => { const go = e.target.dataset?.pick; if (go) go.includes('.') ? location.href = go : show(go) })
document.addEventListener('click', e => {
  if (e.target.closest('a[href="#"]')) return e.preventDefault()
  const eye = e.target.closest('[data-show]')
  if (eye) { const f = document.getElementById(eye.dataset.show); f.type = f.type === 'password' ? 'text' : 'password'; return }
  const move = e.target.closest('[data-move]')
  if (move) return shift(move)
  const b = e.target.closest('[data-go],[data-open],[data-close]')
  if (!b || b.type === 'submit' || b.tagName === 'FORM' || b.contains(e.target.closest('input,select,textarea,label'))) return
  if (b.dataset.open) document.getElementById(b.dataset.open).showModal()
  else if ('close' in b.dataset) b.closest('dialog').close()
  else show(b.dataset.go)
})
const shift = b => {
  const li = b.closest('li'), what = b.dataset.move
  if (b.ariaDisabled === 'true') return
  if (what === 'moveUp') li.previousElementSibling?.before(li)
  if (what === 'moveDown') li.nextElementSibling?.after(li)
  if (what === 'removeSection') li.remove()
  b.focus()
}
show(location.hash.slice(1), true)
