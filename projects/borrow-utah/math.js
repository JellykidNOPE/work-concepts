export function loan(amount, annual, months) {
  const r = annual / 1200
  const payment = r ? (amount * r) / -Math.expm1(-months * Math.log1p(r)) : amount / months
  const total = payment * months
  return { payment, total, interest: Math.max(0, total - amount) }
}

// Fixed budget. Each month covers all minimums before allocating the remainder.
export function payoff(items, extra, method) {
  const debts = items.map((d) => ({ ...d }))
  const budget = extra + items.reduce((s, d) => s + d.min, 0)
  const frames = [debts.map((d) => d.balance)],
    order = []
  let interest = 0
  for (let month = 1; month <= 1200; month++) {
    let left = budget
    const open = debts.filter((d) => d.balance > 0)
    for (const d of open) {
      const charge = (d.balance * d.rate) / 1200
      interest += charge
      d.balance += charge
      const paid = Math.min(d.min, d.balance)
      d.balance -= paid
      left -= paid
    }
    open.sort((a, b) => (method === 'Snowball' ? a.balance - b.balance : b.rate - a.rate))
    for (const d of open) {
      const paid = Math.max(0, Math.min(left, d.balance))
      left -= paid
      d.balance -= paid
      if (d.balance < 1e-7) {
        d.balance = 0
        order.push([d.name, month])
      }
    }
    frames.push(debts.map((d) => d.balance))
    if (!debts.some((d) => d.balance))
      return {
        frames,
        order,
        month,
        interest,
        total: interest + items.reduce((s, d) => s + d.balance, 0),
      }
    if (debts.some((d) => d.balance > 1e14)) break
  }
  return null
}
