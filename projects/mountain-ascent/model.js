'use strict';

const AscentModel = (() => {
  // All balances and payments use integer cents. APR uses hundredths of a percent.
  const presets = [
    { name: 'Everyday Spending', current: 110000, statement: 100000, minimum: 3500, apr: 2099 },
    { name: 'Higher Balance', current: 525000, statement: 500000, minimum: 12500, apr: 2499 },
    { name: 'Low Balance', current: 35000, statement: 30000, minimum: 2500, apr: 1799 },
    { name: 'Debt Reduction', current: 1050000, statement: 1000000, minimum: 25000, apr: 2299 }
  ];
  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const money = cents => format.format(cents / 100);
  const parse = value => {
    const match = /^(?:(\d+)(?:\.(\d{0,2}))?|\.(\d{1,2}))$/.exec(value.trim());
    if (!match) return NaN;
    const cents = Number(match[1] || 0) * 100 + Number((match[2] || match[3] || '').padEnd(2, '0'));
    return Number.isSafeInteger(cents) ? cents : NaN;
  };
  const dateKey = (offset = 0) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(part => String(part).padStart(2, '0')).join('-');
  };
  const interest = (account, payment) =>
    Math.round(Math.max(0, account.statement - payment) * account.apr * 30 / 3650000);

  function impact(account, payment) {
    const statement = Math.max(0, account.statement - payment);
    const estimate = interest(account, payment);
    return {
      statement,
      remaining: account.current - payment,
      estimate,
      covered: account.current ? payment * 100 / account.current : 0,
      savings: interest(account, account.minimum) - estimate
    };
  }

  function guidance(account, payment, statement) {
    if (!account.current) return ['No balance due', 'This fictional account has no outstanding card balance.'];
    if (payment < account.minimum) return ['Below minimum payment', 'This amount is below the minimum payment due. Add ' + money(account.minimum - payment) + ' to reach the minimum.'];
    if (payment === account.current) return ['⚑ Summit · Full balance', 'This payment covers your current outstanding balance. Paying the statement on time can avoid purchase interest when an applicable grace period is maintained.'];
    if (payment >= account.statement) return ['✓ Ridgeline · Statement covered', 'Paying the statement balance in full and on time can avoid purchase interest when an applicable grace period is maintained.'];
    if (payment && payment === account.minimum) return ['Base Camp · Minimum payment', 'This covers the required amount due. The remaining balance may accrue interest.'];
    return ['On the trail · Partial payment', 'Paying more reduces your balance and estimated interest. Add ' + money(statement) + ' to cover the statement.'];
  }

  function validate(account) {
    const { current, statement, minimum, apr, due } = account;
    if (![current, statement, minimum].every(value => Number.isSafeInteger(value) && value >= 0 && value <= 100000000)) return 'Enter balances from $0 to $1,000,000 with up to two decimal places.';
    if (statement > current) return 'The statement balance must be at or below the current balance in this model.';
    if (minimum > statement) return 'The minimum payment must be at or below the statement balance.';
    if (!Number.isSafeInteger(apr) || apr < 0 || apr > 10000) return 'Enter an APR from 0% to 100% with up to two decimal places.';
    const date = new Date(due + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== due || due < dateKey()) return 'Choose a valid payment due date today or later.';
    return '';
  }

  // Piecewise mapping gives each distinct payment milestone its own trail segment.
  const stops = account => [[0, 0], [.15, account.minimum], [.64, account.statement], [1, account.current]];
  function interpolate(points, value) {
    const next = points.findIndex(point => point[0] >= value);
    if (next < 0) return points.at(-1)[1];
    if (next === 0) return points[0][1];
    const [x1, y1] = points[next - 1];
    const [x2, y2] = points[next];
    return y1 + (value - x1) * (y2 - y1) / (x2 - x1);
  }
  const toTrail = (account, amount) => interpolate(stops(account).reverse().map(([position, cents]) => [cents, position]).reverse()
    .filter(([cents], index, points) => points[index + 1]?.[0] !== cents), amount);
  const fromTrail = (account, position) => Math.round(interpolate(stops(account), position));

  return { presets, money, parse, dateKey, impact, guidance, validate, toTrail, fromTrail };
})();

if (typeof module !== 'undefined') module.exports = AscentModel;
