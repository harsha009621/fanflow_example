import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  sanitizeChatInput,
  getQuickResponse,
  computeGateStatus,
  statusColor,
  formatWaitTime,
  normalizeSeverity,
  nextCyclicIndex,
  RECOMMENDATIONS,
  VOLUNTEER_BRIEFINGS,
} from './logic.js';

test('escapeHtml neutralizes script tags (XSS prevention)', () => {
  const dirty = '<script>alert(1)</script>';
  const clean = escapeHtml(dirty);
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean, '&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('escapeHtml handles quotes and ampersands', () => {
  assert.equal(escapeHtml(`Tom & "Jerry"`), 'Tom &amp; &quot;Jerry&quot;');
});

test('escapeHtml returns empty string for non-string input', () => {
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(42), '');
});

test('sanitizeChatInput trims whitespace', () => {
  assert.equal(sanitizeChatInput('  hello  '), 'hello');
});

test('sanitizeChatInput caps length to prevent unbounded input', () => {
  const longInput = 'a'.repeat(500);
  const result = sanitizeChatInput(longInput, 300);
  assert.equal(result.length, 300);
});

test('sanitizeChatInput escapes embedded HTML', () => {
  const result = sanitizeChatInput('<img src=x onerror=alert(1)>');
  assert.equal(result.includes('<img'), false);
});

test('getQuickResponse returns a known action', () => {
  const entry = getQuickResponse('nav');
  assert.ok(entry);
  assert.equal(typeof entry.label, 'string');
  assert.equal(typeof entry.response, 'string');
});

test('getQuickResponse returns null for unknown keys', () => {
  assert.equal(getQuickResponse('does-not-exist'), null);
  assert.equal(getQuickResponse(''), null);
});

test('computeGateStatus classifies clear/building/congested correctly', () => {
  assert.equal(computeGateStatus(0), 'clear');
  assert.equal(computeGateStatus(9), 'clear');
  assert.equal(computeGateStatus(10), 'building');
  assert.equal(computeGateStatus(16), 'building');
  assert.equal(computeGateStatus(17), 'congested');
  assert.equal(computeGateStatus(60), 'congested');
});

test('computeGateStatus handles invalid input safely', () => {
  assert.equal(computeGateStatus(-5), 'unknown');
  assert.equal(computeGateStatus(NaN), 'unknown');
  assert.equal(computeGateStatus('18' /* wrong type */), 'unknown');
});

test('statusColor returns a color for every known status', () => {
  ['clear', 'building', 'congested', 'unknown'].forEach((status) => {
    assert.match(statusColor(status), /^#[0-9A-Fa-f]{6}$/);
  });
});

test('formatWaitTime rounds and labels minutes', () => {
  assert.equal(formatWaitTime(4.6), '5 min');
  assert.equal(formatWaitTime(0), '0 min');
});

test('formatWaitTime guards against invalid input', () => {
  assert.equal(formatWaitTime(-1), 'unknown');
  assert.equal(formatWaitTime(NaN), 'unknown');
});

test('normalizeSeverity maps synonyms and falls back to low', () => {
  assert.equal(normalizeSeverity('HIGH'), 'high');
  assert.equal(normalizeSeverity('med'), 'medium');
  assert.equal(normalizeSeverity('medium'), 'medium');
  assert.equal(normalizeSeverity('nonsense'), 'low');
  assert.equal(normalizeSeverity(undefined), 'low');
});

test('nextCyclicIndex wraps around array bounds', () => {
  assert.equal(nextCyclicIndex(0, 3), 0);
  assert.equal(nextCyclicIndex(2, 3), 2);
  assert.equal(nextCyclicIndex(3, 3), 0);
  assert.equal(nextCyclicIndex(4, 3), 1);
});

test('nextCyclicIndex handles bad input without throwing', () => {
  assert.equal(nextCyclicIndex(-1, 3), 2);
  assert.equal(nextCyclicIndex(0, 0), 0);
});

test('RECOMMENDATIONS and VOLUNTEER_BRIEFINGS are well-formed data', () => {
  [...RECOMMENDATIONS, ...VOLUNTEER_BRIEFINGS].forEach((entry) => {
    assert.equal(typeof entry.tag, 'string');
    assert.equal(typeof entry.body, 'string');
    assert.ok(entry.tag.length > 0);
    assert.ok(entry.body.length > 0);
  });
});
