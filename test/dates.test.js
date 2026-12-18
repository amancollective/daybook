import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, isDayKey, addDays, daysBetween, weekday, startOfWeek, range, label } from '../app/lib/dates.js';

test('dayKey uses the local calendar day', () => {
  assert.equal(dayKey(new Date(2026, 11, 18, 23, 30)), '2026-12-18');
  assert.equal(dayKey(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
});

test('isDayKey accepts real dates only', () => {
  assert.ok(isDayKey('2024-02-29'));
  assert.ok(!isDayKey('2023-02-29'));
  assert.ok(!isDayKey('2026-13-01'));
  assert.ok(!isDayKey('yesterday'));
  assert.ok(!isDayKey(null));
});

test('addDays crosses months, years and clock changes', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30'); // Europe clocks go forward on the 29th
  assert.equal(addDays('2026-11-01', 1), '2026-11-02'); // US clocks go back
  assert.equal(daysBetween('2026-12-01', '2026-12-18'), 17);
});

test('weekday and startOfWeek', () => {
  assert.equal(weekday('2026-12-14'), 0); // Monday
  assert.equal(weekday('2026-12-20'), 6); // Sunday
  assert.equal(startOfWeek('2026-12-18'), '2026-12-14');
  assert.equal(startOfWeek('2026-12-18', 6), '2026-12-13');
  assert.equal(startOfWeek('2026-12-13', 6), '2026-12-13');
});

test('range and label', () => {
  assert.deepEqual(range('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.equal(label('2026-12-18', '2026-12-18'), 'Today');
  assert.equal(label('2026-12-17', '2026-12-18'), 'Yesterday');
});

import { parseTime, formatTime, duration } from '../app/lib/dates.js';

test('parseTime reads the ways people write times', () => {
  const cases = { '9': 540, '9:30': 570, '0930': 570, '930': 570, '9.30': 570, '9am': 540, '9 AM': 540, '12am': 0, '12pm': 720,
    '2:15 pm': 855, '14h': 840, '14:05': 845, noon: 720, midnight: 0, '23:59': 1439 };
  for (const [s, v] of Object.entries(cases)) assert.equal(parseTime(s), v, s);
  for (const s of ['', '25', '9:75', '13pm', 'soon', '0pm']) assert.equal(parseTime(s), null, s);
});

test('formatTime and duration', () => {
  assert.equal(formatTime(570), '09:30');
  assert.equal(formatTime(570, true), '9:30 am');
  assert.equal(formatTime(720, true), '12 pm');
  assert.equal(formatTime(0, true), '12 am');
  assert.equal(duration(90), '1 h 30 min');
  assert.equal(duration(45), '45 min');
  assert.equal(duration(120), '2 h');
});
