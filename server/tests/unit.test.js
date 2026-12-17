const { test } = require('node:test');
const assert = require('node:assert/strict');
const { applyTransition } = require('../src/utils/workflow');
const { computeSla } = require('../src/utils/sla');
const { buildStats } = require('../src/utils/stats');
const { validate, escapeRegex } = require('../src/utils/validate');

const at = (minutes) => new Date(Date.UTC(2026, 0, 1, 0, minutes));
const incident = (overrides = {}) => ({
  status: 'open',
  severity: 'critical',
  createdAt: at(0),
  acknowledgedAt: null,
  resolvedAt: null,
  ...overrides,
});

test('resolving an open incident records both timestamps', () => {
  const item = incident();
  applyTransition(item, 'resolved', at(10));
  assert.equal(item.acknowledgedAt.getTime(), at(10).getTime());
  assert.equal(item.resolvedAt.getTime(), at(10).getTime());
});

test('reopening clears resolvedAt but keeps the first acknowledgement', () => {
  const item = incident({ status: 'resolved', acknowledgedAt: at(5), resolvedAt: at(9) });
  applyTransition(item, 'acknowledged', at(20));
  assert.equal(item.resolvedAt, null);
  assert.equal(item.acknowledgedAt.getTime(), at(5).getTime());
});

test('invalid transitions are rejected with 409', () => {
  assert.throws(() => applyTransition(incident({ status: 'resolved' }), 'open'), { status: 409 });
  assert.throws(() => applyTransition(incident(), 'open'), { status: 409 });
});

test('SLA breaches only after the target passes', () => {
  assert.equal(computeSla(incident(), at(15)).acknowledge.breached, false);
  assert.equal(computeSla(incident(), at(16)).acknowledge.breached, true);
  assert.equal(computeSla(incident({ acknowledgedAt: at(10) }), at(999)).acknowledge.breached, false);
});

test('stats count active breaches and averages', () => {
  const stats = buildStats(
    [incident(), incident({ status: 'resolved', acknowledgedAt: at(10), resolvedAt: at(30) })],
    at(60),
  );
  assert.equal(stats.total, 2);
  assert.equal(stats.activeBreaches, 1);
  assert.equal(stats.meanMinutesToAcknowledge, 10);
  assert.equal(stats.meanMinutesToResolve, 30);
});

test('stats handle an empty database', () => {
  assert.equal(buildStats([]).meanMinutesToResolve, null);
});

test('validation trims input and drops unknown fields', () => {
  const clean = validate({ name: '  Asha ', admin: 'yes' }, { name: { required: true } });
  assert.deepEqual(clean, { name: 'Asha' });
});

test('validation rejects operator injection and blank values', () => {
  assert.throws(() => validate({ email: { $ne: null } }, { email: { required: true } }), { status: 400 });
  assert.throws(() => validate({ email: '   ' }, { email: { required: true } }), { status: 400 });
});

test('search text is treated literally', () => {
  assert.ok(new RegExp(escapeRegex('a.(b)')).test('a.(b)'));
  assert.ok(!new RegExp(escapeRegex('a.b')).test('axb'));
});
