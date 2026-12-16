import { $, esc, money, field, stats, grid, tile, title, bar } from './shared.js'
import { loan, payoff } from './math.js'
export const names = {
  loan: 'Loan Calculator',
  refi: 'Refinance Calculator',
  util: 'Credit Utilization Simulator',
  debt: 'Debt Payoff Planner',
}
const term = (id, label, val) => field(id, label + ' (months)', val, 1, 600, 1)
const rate = (id, label, val) => field(id, label + ' (%)', val, 0, 100, 0.001)
const sample = [
  ['Card A', 800, 10, 40],
  ['Card B', 3200, 23, 95],
  ['Loan', 1800, 8, 80],
]
function debtRow([name, balance, r, min]) {
  return `<fieldset class="fields"><label>Debt name<input name="name" maxlength="36" required pattern=".*\\S.*" value="${name}"></label>${field('balance', 'Balance ($)', balance, 0.01)}${rate('rate', 'Annual rate', r)}${field('min', 'Minimum ($)', min, 0.01)}<button type="button" data-remove>Remove</button></fieldset>`
}
export function calculator(id, scenario = {}) {
  if (!names[id] && id !== 'card')
    return (
      title('Tools') +
      grid(
        Object.entries(names).map(([k, v], i) =>
          tile('tools/' + k, v, '', ['chart', 'swap', 'card', 'trail'][i]),
        ),
      )
    )
  const forms = {
    loan:
      field('amount', 'Loan amount ($)', scenario.amount || 25000, 0.01) +
      rate('rate', 'Annual interest', 6) +
      term('term', 'Term', scenario.term || 60),
    refi:
      field('amount', 'Balance ($)', 20000, 0.01) +
      rate('rate', 'Existing rate', 8) +
      term('term', 'Remaining term', 36) +
      rate('proposed', 'Proposed rate', 6) +
      term('newTerm', 'New term', 60) +
      field('fees', 'Upfront fees ($)', 300),
    util:
      field('limit', 'Credit limit ($)', 2000, 0.01) +
      field('balance', 'Reported balance ($)', 650) +
      field('paid', 'Payment ($)', 250),
    card:
      field('limit', 'Credit limit ($)', 1000, 0.01) +
      field('statement', 'May 31 statement ($)', 120) +
      field('purchase', 'June 5 purchases ($)', 80) +
      field('paid', 'June 15 payment ($)', 120),
    debt: field('extra', 'Extra each month ($)', 100),
  }
  return (
    (id === 'card' ? '<h2>Try a billing cycle</h2>' : title(names[id])) +
    `<form id="calc" data-tool="${id}" class="panel"><small>Editable example · estimates only</small>
 ${id === 'debt' ? '<div id="debts">' + sample.map(debtRow).join('') + '</div><button type="button" id="add">+ Add debt</button>' : ''}
 <div class="fields">${forms[id]}</div><div id="answers" aria-live="polite"></div></form>`
  )
}
function planner(form, extra) {
  const items = [...form.querySelectorAll('fieldset')].map((row) => {
    const [name, balance, rate, min] = [...row.querySelectorAll('input')].map((e) => e.value)
    return { name: esc(name), balance: +balance, rate: +rate, min: +min }
  })
  const methods = ['Snowball', 'Avalanche']
  const results = methods.map((m) => payoff(items, extra, m))
  const [a, b] = results
  const max = Math.max(...results.map((r) => r?.month || 0))
  const cards = grid(
    results.map(
      (r, i) =>
        `<section class="panel"><h2>${methods[i]}</h2><p>${i ? 'Highest rate' : 'Smallest balance'} first</p>${r ? stats({ Payoff: r.month + ' months', Interest: money(r.interest), Repaid: money(r.total) }) + '<ol>' + r.order.map(([name, m]) => '<li>' + name + ' · month ' + m + '</li>').join('') + '</ol><div id="frame' + i + '"></div>' : 'Budget insufficient for payoff within 100 years. Increase payments.'}</section>`,
    ),
  )
  const diff =
    a && b
      ? stats({
          'Snowball minus avalanche': a.month - b.month + ' months',
          'Interest difference': money(a.interest - b.interest),
          'Repayment difference': money(a.total - b.total),
        })
      : ''
  $('#answers').innerHTML =
    stats({ 'Monthly budget': money(items.reduce((s, d) => s + d.min, extra)) }) +
    diff +
    (max
      ? `<label>Month <output id="month">0</output><input id="time" type="range" min="0" max="${max}" value="0"></label>`
      : '') +
    cards +
    '<p>Pay every minimum, then put the rest toward the target. Roll freed payments forward. Fixed rates and minimums, monthly interest before payments, no fees or new charges. Unpaid interest compounds.</p>'
  if (!max) return
  function draw() {
    const m = +$('#time').value
    $('#month').value = m
    results.forEach((r, i) => {
      if (!r) return
      const frame = r.frames[Math.min(m, r.month)],
        box = $('#frame' + i)
      if (!box.children.length)
        box.innerHTML = items.map((d) => d.name + ' · <strong></strong>' + bar(1)).join('')
      frame.forEach((v, j) => {
        box.querySelectorAll('strong')[j].textContent = money(v)
        box.querySelectorAll('i')[j].style.width = Math.min(100, (100 * v) / items[j].balance) + '%'
      })
    })
  }
  $('#time').oninput = draw
  draw()
}
export function bindTools() {
  const form = $('#calc')
  if (!form) return
  const id = form.dataset.tool
  form.onsubmit = (e) => e.preventDefault()
  function update() {
    const out = $('#answers')
    if (!form.checkValidity()) {
      out.textContent = 'Check the highlighted fields and enter valid amounts.'
      return
    }
    const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, +x]))
    if (id === 'debt') return planner(form, v.extra)
    if (id === 'util' || id === 'card') {
      const card = id === 'card',
        start = card ? v.statement + v.purchase : v.balance
      if (v.paid > start) {
        out.textContent = 'Payment exceeds the balance.'
        return
      }
      const end = start - v.paid
      out.innerHTML =
        stats({
          ...(card
            ? {
                'Statement balance': money(v.statement),
                'Due June 25': money(Math.max(0, v.statement - v.paid)) + ' to clear statement',
                'Current balance': money(end),
                'Available credit': money(Math.max(0, v.limit - end)),
              }
            : { 'After payment': money(end) }),
          Utilization:
            ((100 * start) / v.limit).toFixed(1) + '% → ' + ((100 * end) / v.limit).toFixed(1) + '%',
        }) +
        bar(end / v.limit) +
        (start > v.limit
          ? '<p>Starting balance exceeds the limit. Purchases may be declined.</p>'
          : '') +
        '<p>Assumes posted payments, no fees or interest. Reported balances can lag. No score change is guaranteed.</p>'
      return
    }
    const a = loan(v.amount, v.rate, v.term)
    let html = stats({
      'Monthly payment': money(a.payment),
      'Total interest': money(a.interest),
      'Total repayment': money(a.total),
    })
    if (id === 'refi') {
      const b = loan(v.amount, v.proposed, v.newTerm),
        drop = a.payment - b.payment,
        cost = b.total + v.fees - a.total
      const months = drop > 0 ? Math.ceil(v.fees / drop) : Infinity
      html = stats({
        'Existing monthly': money(a.payment),
        'New monthly': money(b.payment),
        'Monthly change': money(-drop),
        'Existing total': money(a.total),
        'New total with fees': money(b.total + v.fees),
        'Cost change': money(cost),
        'Fees recovered from lower payments':
          months <= Math.min(v.term, v.newTerm)
            ? months + ' months'
            : 'No simple break-even during shared term',
      })
      if (drop > 0 && cost > 0) html += '<p><em>Lower monthly payment, higher total cost.</em></p>'
    }
    out.innerHTML =
      html +
      '<p>Fixed rates, equal monthly payments, no taxes, insurance or unlisted fees. Totals use unrounded payments.</p>'
  }
  form.oninput = (e) => {
    if (e.target.id !== 'time') update()
  }
  if (id === 'debt') {
    function changed() {
      const buttons = form.querySelectorAll('[data-remove]')
      buttons.forEach((b) => (b.disabled = buttons.length === 1))
      update()
    }
    $('#add').onclick = () => {
      $('#debts').insertAdjacentHTML('beforeend', debtRow(['', '', '', '']))
      $('#debts').lastElementChild.querySelector('input').focus()
      changed()
    }
    form.onclick = (e) => {
      if (e.target.hasAttribute('data-remove')) {
        e.target.closest('fieldset').remove()
        changed()
      }
    }
    changed()
  } else update()
}
