import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, slaState } from './format.js';

test('formats minutes, hours and days', () => {
  assert.equal(formatDuration(null), '—');
  assert.equal(formatDuration(0), '0m');
  assert.equal(formatDuration(90), '1h 30m');
  assert.equal(formatDuration(1500), '1d 1h');
});

test('labels each SLA state', () => {
  const later = new Date(Date.now() + 30 * 60000).toISOString();
  assert.equal(slaState({ completedAt: later, breached: false }).text, 'Met');
  assert.equal(slaState({ completedAt: later, breached: true }).text, 'Missed');
  assert.equal(slaState({ completedAt: null, breached: true }).text, 'Breached');
  assert.equal(slaState({ completedAt: null, breached: false, dueAt: later }).text, '30m left');
});
