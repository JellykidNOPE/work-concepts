import { $, grid, tile, title, button } from './shared.js'
import { learn, sources, bindLearn } from './learn.js'
import { calculator, bindTools, names } from './tools.js'
import { explorer, tracker, bindScenario, scenario, products } from './catalog.js'
import { institutions, bindDirectory, results, bindResults } from './directory.js'
const main = $('main'),
  nav = $('nav'),
  menu = $('#menu')
let rows = []
function toggle(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
}
menu.onclick = () => toggle(!nav.classList.contains('open'))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    toggle(false)
    menu.focus()
  }
})
nav.onclick = () => toggle(false)
function home() {
  return (
    title('Find your own <em>way forward.</em>') +
    grid([
      tile('loans', 'Explore Loans', 'Compare borrowing options.', 'compass'),
      tile('institutions', 'Explore Institutions', 'Discover Utah banks and credit unions.', 'bank'),
      tile('learn', 'Learn', 'Build financial confidence.', 'book'),
    ])
  )
}
function render() {
  toggle(false)
  const path = location.hash.slice(1),
    parts = path.split('/'),
    [root, a, b] = parts
  const side = parts.at(-1) === 'compare',
    isResults = side || parts.at(-1) === 'results'
  let html = '',
    track = '',
    bind = () => {}
  if (!/^[a-zA-Z0-9/]*$/.test(path) || parts.some((k) => Object.hasOwn(Object.prototype, k)))
    return location.replace('#')
  if (root === 'loans') {
    const trail = isResults ? parts.slice(0, side ? -2 : -1) : parts
    html = explorer(trail, rows)
    if (isResults && scenario.path === trail.join('/')) {
      html = results(rows, side)
      if (!side) bind = () => bindResults(rows)
    } else {
      track = tracker(!a ? 1 : !b ? 2 : products[parts.at(-1)] ? 4 : 3)
      bind = bindScenario
    }
  } else if (root === 'institutions') {
    html = institutions(rows, a)
    if (!a) bind = () => bindDirectory(rows)
  } else if (root === 'learn') html = learn(a, b)
  else if (root === 'tools') html = calculator(names[a] ? a : null, scenario)
  else if (root === 'sources') html = sources()
  else html = home()
  if (!rows.length && ['institutions', 'loans'].includes(root))
    html = '<p>Directory unavailable. Reload to retry.</p>' + html
  main.className = root ? '' : 'home'
  main.innerHTML =
    (root ? '<div class="spread"><button id="back">← Back</button>' + track + '</div>' : '') + html
  if (root)
    $('#back').onclick = () =>
      history.state?.internal ? history.back() : (location.hash = parts.slice(0, -1).join('/'))
  nav.querySelectorAll('a').forEach((el) => {
    if (el.hash === '#' + root) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  })
  bind()
  bindLearn()
  bindTools()
  document.title = root
    ? (main.querySelector('h1')?.textContent || 'Explore') + ' · Borrow Utah'
    : 'Borrow Utah'
  main.focus({ preventScroll: true })
  scrollTo(0, 0)
  main.classList.add('enter')
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  if (a.hash !== location.hash) history.pushState({ internal: true }, '', a.getAttribute('href'))
  render()
})
window.onpopstate = render
try {
  rows = await fetch('institutions.json').then((r) => r.json())
  rows.sort((a, b) => a.name.localeCompare(b.name))
} catch {
  rows = []
}
render()
