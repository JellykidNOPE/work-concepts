import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { loan, payoff } from '../math.js'
import { products } from '../catalog.js'
const close = (a, b) => assert(Math.abs(a - b) < 0.005, [a, b])
close(loan(25000, 5.49, 60).payment, 477.41)
close(loan(12000, 0, 12).total, 12000)
close(loan(1000, 12, 1).interest, 10)
const existing = loan(20000, 8, 36),
  replacement = loan(20000, 6, 60)
assert(replacement.payment < existing.payment && replacement.total + 300 > existing.total)
const debt = (balance, rate, min, name) => ({ balance, rate, min, name })
for (const method of ['Snowball', 'Avalanche']) {
  const result = payoff([debt(100, 12, 51)], 0, method)
  close(result.interest, 1.5)
  close(result.total, 101.5)
  assert.equal(result.month, 2)
  assert.equal(payoff([debt(1000, 12, 10)], 0, method), null)
  assert.equal(payoff([debt(100, 0, 25), debt(400, 0, 25)], 50, method).month, 5)
}
const debts = [debt(100, 0, 5, 'small'), debt(250, 18, 10, 'high')]
const a = payoff(debts, 40, 'Snowball'),
  b = payoff(debts, 40, 'Avalanche')
assert.equal(a.order[0][0], 'small')
assert.equal(b.order[0][0], 'high')
assert(a.total > b.total)
const data = JSON.parse(await readFile(new URL('../institutions.json', import.meta.url)))
const ids = new Set(),
  coverage = new Set()
for (const row of data) {
  assert(!ids.has(row.id))
  ids.add(row.id)
  assert(URL.canParse(row.website))
  for (const b of row.branches)
    assert(
      /^84\d{3}$/.test(b.zip) &&
        b.city &&
        b.county &&
        b.address &&
        URL.canParse(b.source || row.branchSource),
    )
  for (const p of row.products) {
    assert(URL.canParse(p.source) && Number.isFinite(Date.parse(p.verified)))
    assert(!p.effective || p.effective <= p.verified)
    for (const id of p.ids) {
      assert(products[id], id)
      coverage.add(id)
    }
    assert.equal(new Set(p.terms.map((t) => t.months)).size, p.terms.length)
    for (const t of p.terms)
      assert(Number.isFinite(t.apr) && t.apr >= 0 && (!t.months || Number.isInteger(t.months)))
  }
}
assert.deepEqual([...coverage].sort(), Object.keys(products).sort())
console.log(
  'Financial and data checks passed',
  ids.size,
  'institutions',
  coverage.size,
  'products',
  data.flatMap((r) => r.branches).length,
  'locations',
)
