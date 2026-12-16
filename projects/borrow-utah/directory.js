import { $, saved, title, link, button, stats, fold, money, bar, select, esc } from './shared.js'
import { groups, products, filters, geo, types, bindFilters, scenario as s } from './catalog.js'
import { loan } from './math.js'
const unknown = 'Not yet verified.'
const pct = (n) => (n == null ? unknown : n + '%')
const directory = {
  type: types.includes(saved('type')) ? saved('type') : types[0],
  county: 'All counties',
  city: '',
  query: '',
}
const heading = (r) =>
  `<div class="row"><span class="badge" aria-hidden="true">${r.name
    .split(' ')
    .slice(0, 2)
    .map((x) => x[0])
    .join(
      '',
    )}</span><div><a href="#institutions/${r.id}"><strong>${r.name}</strong></a><br><small>${r.type}</small></div></div>`
const membership = (r) =>
  (r.membership || (r.type === 'Bank' ? unknown : 'Membership required. Eligibility · ' + unknown)) +
  (r.membershipSource ? ' ' + link(r.membershipSource, 'Eligibility') : '')
const details = (p) =>
  stats(
    {
      'Listed terms': p.unpublished
        ? 'Rate not published.'
        : p.terms
            .map(
              (t) =>
                (t.months ? t.months + ' mo · ' : '') +
                pct(t.apr) +
                ' APR' +
                (t.min ? ' · minimum ' + money(t.min) : ''),
            )
            .join('<br>') || unknown,
      Conditions: p.conditions,
      Discount: p.discount,
      Fees: p.fees,
      Effective: p.effective,
      Source: link(p.source) + ' · checked ' + p.verified,
    },
    '',
  )
function branches(r) {
  const matches = r.branches.filter((b) =>
    geo({ ...r, branches: [b] }, types[0], directory.county, directory.city),
  )
  return [...matches, ...r.branches.filter((b) => !matches.includes(b))]
}
export function institutions(rows, id) {
  if (!id)
    return title('Institutions') + filters(rows, directory, true) + '<section id="list"></section>'
  const r = rows.find((x) => x.id === id)
  if (!r) return title('Institution not found')
  const nearby = branches(r)
  const locations = nearby
    .map((b) => esc(b.address + ', ' + b.city + ', UT ' + b.zip) + ' · ' + b.county + ' County')
    .join('<br>')
  return (
    title(r.name) +
    `<section class="panel">${r.type} · ${link(r.website, 'Official website')}${stats({ Membership: membership(r), 'Source review': r.verified }, '')}</section>` +
    fold(
      'Utah locations · ' + nearby.length,
      locations + '<hr>' + link(r.branchSource || r.branches[0].source, 'Branch source'),
    ) +
    Object.values(groups)
      .map(([name, ids]) => {
        const items = ids.flatMap((id) =>
          r.products
            .filter((p) => p.ids.includes(id))
            .map((p) => '<h3>' + products[id][0] + '</h3>' + details(p)),
        )
        return items.length ? fold(name, items.join('<hr>')) : ''
      })
      .join('') +
    button('loans', 'Explore Loans')
  )
}
export function bindDirectory(rows) {
  const render = () => {
    saved('type', directory.type)
    const matches = rows.filter(
      (r) =>
        geo(r, directory.type, directory.county, directory.city) &&
        [r.name, ...r.aliases].some((n) =>
          n.toLowerCase().includes((directory.query || '').trim().toLowerCase()),
        ),
    )
    $('#list').innerHTML =
      matches
        .map(
          (r) =>
            '<article class="panel spread">' +
            heading(r) +
            '<small>' +
            (directory.city || directory.county !== 'All counties'
              ? esc(branches(r)[0].address + ', ' + branches(r)[0].city)
              : r.branches.length + ' listed locations') +
            '</small></article>',
        )
        .join('') || '<p>No matching institutions. Try another location or name.</p>'
  }
  bindFilters(directory, render)
  render()
}
const estimates =
  'Advertised APRs can be minimums. Your offer may differ. Estimates use equal monthly payments at the published interest rate, or APR as a proxy when unavailable. Fees, taxes and insurance excluded.'
function offers(rows) {
  return rows.flatMap((r) => {
    const p = r.products.find((p) => p.ids.includes(s.key) && p.mode !== (s.better ? 'new' : 'better'))
    if (!p) return []
    const t = p.terms.find((x) => !s.term || x.months === s.term)
    if (
      (!t && p.terms.some((x) => x.months)) ||
      t?.min > s.amount ||
      (s.term && t?.max != null && t.max < s.amount)
    )
      return []
    const calc = s.term && t?.apr != null ? loan(s.amount, t.interest ?? t.apr, s.term) : {}
    return [{ r, p, t, calc }]
  })
}
const apr = ({ t, p }) => (p.unpublished ? 'Rate not published.' : pct(t?.apr))
function compare(rows) {
  const selected = offers(rows).filter((o) => s.pins.includes(o.r.id))
  const max = Math.max(...selected.map((o) => o.calc.payment || 0))
  return (
    title('Side by side') +
    '<p>' +
    s.label +
    ' · ' +
    (s.term ? money(s.amount) + ' · ' : '') +
    estimates +
    '</p><div class="compare">' +
    selected
      .map((o) => {
        const { r, p, t, calc } = o
        return (
          '<article class="panel"><h2>' +
          r.name +
          '</h2>' +
          stats({
            'Published APR': apr(o),
            'Interest rate': pct(t?.interest),
            'Est. monthly': money(calc.payment),
            'Scenario term': s.term
              ? s.term + ' months'
              : t?.months
                ? t.months + ' months'
                : 'Revolving',
          }) +
          (calc.payment ? bar(calc.payment / max) : '') +
          stats(
            {
              'Est. interest': money(calc.interest),
              'Est. repayment': money(calc.total),
              Fees: p.fees,
              Membership: membership(r),
              Conditions: p.conditions,
              Discount: p.discount,
            },
            '',
          ) +
          link(p.source) +
          ' · ' +
          p.verified +
          '</article>'
        )
      })
      .join('') +
    '</div>' +
    (selected.length ? '' : '<p>Pin institutions in results to compare.</p>') +
    button(s.path + '/results', 'Edit pins')
  )
}
export function results(rows, side) {
  if (side) return compare(rows)
  return (
    title(s.label) +
    `<div class="spread"><b>${s.term ? money(s.amount) + ' · ' + s.term + ' months' : 'Revolving credit'}</b>${button(s.path, 'Edit scenario')}</div>
 <section class="panel">${select('sort', 'Sort by', ['Name', 'APR', 'Estimated payment'], s.sort)}${filters(rows, s)}</section><p>${estimates}</p>
 <section id="offers"></section><div id="dock"></div><hr><div class="row">${button(s.term ? 'tools/loan' : 'tools/util', s.term ? 'Loan Calculator' : 'Credit utilization')}${s.better && s.term ? button('tools/refi', 'Refinance Calculator') : ''}</div>`
  )
}
export function bindResults(rows) {
  const list = offers(rows)
  const drawPins = () => {
    document.querySelectorAll('[data-pin]').forEach((b) => {
      const pinned = s.pins.includes(b.dataset.pin)
      b.textContent = pinned ? '✓ Pinned' : 'Pin to Compare'
      b.setAttribute('aria-pressed', pinned)
      b.disabled = !pinned && s.pins.length >= 4
    })
    $('#dock').className = s.pins.length ? 'dock spread' : ''
    $('#dock').innerHTML = s.pins.length
      ? s.pins.length + ' of 4 pinned ' + button(s.path + '/results/compare', 'Compare', true)
      : ''
  }
  function render() {
    const matches = list.filter(({ r }) => geo(r, s.type, s.county, s.city))
    const sort = (o) =>
      (s.sort === 'APR' ? o.t?.apr : s.sort === 'Estimated payment' ? o.calc.payment : 0) ?? Infinity
    matches.sort((a, b) => sort(a) - sort(b))
    $('#offers').innerHTML =
      matches
        .map((o) => {
          const { r, p, t, calc } = o
          return `<article class="panel">${heading(r)}<hr>${stats({ 'Advertised APR': apr(o), ...(s.term ? { 'Est. monthly': money(calc.payment), 'Requested term': s.term + ' months' } : t?.months ? { Term: t.months + ' months' } : {}) })}
 ${p.conditions ? '<p>' + p.conditions + '</p>' : ''}${p.discount ? '<p>' + p.discount + '</p>' : ''}
 ${fold('View Details', stats({ Membership: membership(r), 'Interest rate': pct(t?.interest) }, '') + details(p) + button('institutions/' + r.id, 'Open profile'))}
 <button data-pin="${r.id}"></button></article>`
        })
        .join('') ||
      '<p>No verified matches for these settings. Try another term or clear the location filters.</p>'
    drawPins()
  }
  $('#offers').onclick = (e) => {
    const id = e.target.dataset.pin
    if (!id) return
    if (s.pins.includes(id)) s.pins.splice(s.pins.indexOf(id), 1)
    else if (s.pins.length < 4) s.pins.push(id)
    drawPins()
  }
  bindFilters(s, render)
  render()
}
