const { test } = require('node:test');
const assert = require('node:assert/strict');
const model = require('../model.js');
const [account] = model.presets;

test('default, zero, minimum, statement and full payments', () => {
  assert.deepEqual(model.impact(account, 50000), {
    statement: 50000, remaining: 60000, estimate: 863,
    covered: 50000 * 100 / 110000, savings: 802
  });
  assert.equal(model.impact(account, 0).estimate, 1725);
  assert.equal(model.impact(account, 3500).estimate, 1665);
  assert.equal(model.impact(account, 100000).remaining, 10000);
  assert.equal(model.impact(account, 100000).estimate, 0);
  assert.equal(model.impact(account, 110000).remaining, 0);
  assert.equal(model.impact(account, 110000).estimate, 0);
});

test('decimal parsing and two-way trail interpolation', () => {
  assert.equal(model.parse('525.12'), 52512);
  assert.equal(model.parse('.01'), 1);
  assert.ok(Number.isNaN(model.parse('1.003')));
  assert.ok(Number.isNaN(model.parse('-1')));
  for (const preset of model.presets) {
    for (const amount of [0, 1, preset.minimum, 5251, preset.statement, preset.current]) {
      assert.equal(model.fromTrail(preset, model.toTrail(preset, amount)), amount);
    }
    assert.equal(model.toTrail(preset, preset.statement), .64);
  }
});

test('equal milestones and zero balance', () => {
  const equal = { ...account, current: account.statement };
  assert.equal(model.fromTrail(equal, .64), equal.current);
  assert.equal(model.toTrail(equal, equal.current), 1);
  assert.equal(model.impact({ current: 0, statement: 0, minimum: 0, apr: 0 }, 0).covered, 0);
});

test('scenario validation', () => {
  const scenario = { ...account, due: model.dateKey(21) };
  assert.equal(model.validate(scenario), '');
  assert.match(model.validate({ ...scenario, statement: account.current + 1 }), /statement balance/);
  assert.match(model.validate({ ...scenario, minimum: account.statement + 1 }), /minimum payment/);
  assert.match(model.validate({ ...scenario, apr: 10001 }), /APR/);
  assert.match(model.validate({ ...scenario, due: '2099-02-31' }), /date/);
  assert.match(model.validate({ ...scenario, due: model.dateKey(-1) }), /date/);
});
