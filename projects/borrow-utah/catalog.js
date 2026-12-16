import { tile, grid, title, field, select, $, esc } from './shared.js'
export const groups = {
  vehicles: [
    'Vehicles & Recreation',
    ['new', 'used', 'refi', 'rv', 'boat', 'motorcycle', 'atv', 'rvRefi'],
    'car',
  ],
  property: ['Home & Property', ['purchase', 'mortRefi', 'equity', 'heloc'], 'home'],
  credit: ['Personal & Credit', ['personal', 'card', 'line', 'transfer', 'combine'], 'card'],
}
export const products = {
  new: ['New Vehicle'],
  used: ['Used Vehicle'],
  refi: ['Auto Refinance'],
  rv: ['RV & Trailer', [60, 72, 84, 120, 144, 180]],
  boat: ['Boat', [60, 72, 84, 120, 180]],
  motorcycle: ['Motorcycle', [60]],
  atv: ['ATV', [60, 72, 84, 120]],
  rvRefi: ['RV Refinance', [60, 72, 84, 120]],
  transfer: ['Credit Card Balance Transfer', []],
  purchase: ['Mortgage · Purchase', [120, 180, 360]],
  mortRefi: ['Mortgage · Refinance', [120, 180, 360]],
  equity: ['Fixed Home Equity Loan', [60, 120]],
  heloc: ['HELOC', []],
  personal: ['Personal Loan', [24, 36, 48, 60]],
  card: ['Credit Card', []],
  line: ['Personal Line of Credit', []],
  combine: ['Debt Consolidation', [24, 36, 48, 60]],
}
const goals = {
  fresh: ['Something New', 'Purchase or borrow', 'compass'],
  better: ['Better Terms', 'Refinance or consolidate', 'swap'],
}
const parents = {
  bike: ['Motorcycle & Powersports', null, 'trail'],
  auto: ['Auto', null, 'car'],
  rec: ['Recreational', null, 'trail'],
  mortgage: ['Mortgage', null, 'home'],
  homeEq: ['Home Equity', null, 'home'],
}
const memory = new Map(),
  choices = new Map()
export let scenario = {}
export const types = ['All institutions', 'Bank', 'Credit union']
export const counties = (rows) => [
  'All counties',
  ...new Set(rows.flatMap((r) => r.branches.map((b) => b.county)).sort()),
]
export function geo(row, type, county, query = '') {
  const q = query.toLowerCase().trim()
  return (
    (type === types[0] || type === row.type) &&
    ((county === 'All counties' && !q) ||
      row.branches.some(
        (b) =>
          (county === 'All counties' || b.county === county) &&
          (b.city + ' ' + b.zip).toLowerCase().includes(q),
      ))
  )
}
export function filters(rows, state, search = false) {
  return `<div class="fields">${search ? '<label>Institution name<input id="query" type="search" value="' + esc(state.query || '') + '"></label>' : ''}
 ${select('type', 'Institution type', types, state.type)}${select('county', 'Branch county', counties(rows), state.county)}
 <label>City or ZIP<input type="search" id="city" value="${esc(state.city || '')}"></label></div><small>Location filters cover selected branches only.</small>`
}
export function bindFilters(state, update) {
  for (const id of ['type', 'county', 'city', 'query', 'sort']) {
    const el = $('#' + id)
    if (el)
      el.oninput = () => {
        state[id] = el.value
        update()
      }
  }
}
export function tracker(n) {
  return (
    '<div class="track" aria-label="Step ' +
    n +
    ' of 4">' +
    [1, 2, 3, 4].map((i) => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') +
    ' ' +
    ['Goal', 'Category', 'Product', 'Customize'][n - 1] +
    '</div>'
  )
}
export function explorer(parts, rows) {
  const [, goal, cat, parent] = parts
  const better = goal === 'better',
    key = parts.at(-1),
    path = parts.join('/')
  choices.set(parts.slice(0, -1).join('/'), key)
  function options(question, ids) {
    return (
      title(question) +
      grid(
        ids.map((id) => {
          const [name, desc, icon] = goals[id] || groups[id] || parents[id] || products[id]
          return tile(
            path + '/' + id,
            name,
            typeof desc === 'string' ? desc : '',
            icon || groups[cat]?.[2],
            choices.get(path) === id,
          )
        }),
      )
    )
  }
  if (!goal) return options('What are you working toward?', Object.keys(goals))
  if (!cat)
    return options('What type of financing do you need?', [
      ...Object.keys(groups),
      ...(better ? ['combine'] : []),
    ])
  if (!Object.hasOwn(products, key)) {
    const branches = {
      vehicles: better ? ['refi', 'rvRefi'] : ['auto', 'rec'],
      auto: ['new', 'used'],
      rec: ['rv', 'boat', 'bike'],
      bike: ['motorcycle', 'atv'],
      property: better ? ['mortRefi'] : ['purchase', 'homeEq'],
      homeEq: ['equity', 'heloc'],
      credit: better ? ['transfer'] : ['personal', 'card', 'line'],
    }
    const ids = branches[key]
    if (!ids) return title('Unknown path') + button('loans', 'Start again')
    return options(groups[key]?.[0] || parents[key][0], ids)
  }
  const [label, terms = [36, 48, 60, 72, 84, 96]] = products[key]
  const amount = cat === 'property' ? 250000 : cat === 'vehicles' ? 25000 : 10000
  scenario = memory.get(path) || {
    path,
    key,
    better,
    amount,
    term: terms.includes(60) ? 60 : terms.at(-1),
    type: types[0],
    county: 'All counties',
    city: '',
    sort: 'Name',
    pins: [],
  }
  memory.set(path, scenario)
  const s = scenario
  s.label = label
  return (
    title(s.label) +
    `<form class="panel" id="scenario">
 ${
   terms.length
     ? field('amount', 'Loan amount ($)', s.amount, 0.01, 100000000) +
       '<input type="range" id="amount" aria-label="Adjust loan amount" min="500" max="' +
       amount * 4 +
       '" step="500" value="' +
       s.amount +
       '"><p>Repayment term · months</p><div class="row">' +
       terms
         .map(
           (t) =>
             '<button type="button" data-term="' +
             t +
             '" aria-pressed="' +
             (t === s.term) +
             '">' +
             t +
             '</button>',
         )
         .join('') +
       '</div>'
     : ''
 }
 ${filters(rows, s)}<hr><button class="primary">See My Options →</button></form>`
  )
}
export function bindScenario() {
  const form = $('#scenario')
  if (!form) return
  const s = scenario
  const reset = () => {
    s.pins = []
  }
  bindFilters(s, reset)
  if (s.term) {
    const number = $('input[name=amount]'),
      range = $('#amount')
    number.oninput = () => {
      if (number.validity.valid) {
        s.amount = +number.value
        range.value = s.amount
        reset()
      }
    }
    range.oninput = () => {
      number.value = range.value
      number.oninput()
    }
    form.querySelectorAll('[data-term]').forEach(
      (b) =>
        (b.onclick = () => {
          s.term = +b.dataset.term
          form.querySelectorAll('[data-term]').forEach((x) => x.setAttribute('aria-pressed', x === b))
          reset()
        }),
    )
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    history.pushState({ internal: true }, '', '#' + s.path + '/results')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
}
