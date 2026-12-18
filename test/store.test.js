import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, validate, toBackup, fromBackup, emptyState, KEY } from '../app/lib/store.js';
import * as P from '../app/lib/planner.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

function sample() {
  const h = P.newHabit('Walk');
  let days = P.addTask({}, '2026-12-17', 'Write report', true);
  days = P.addBlock(days, '2026-12-18', '9', '10', 'Gym').days;
  days = P.toggleHabit(days, '2026-12-18', h.id);
  days = P.setField(days, '2026-12-18', 'notes', 'Hello');
  return { ...emptyState(), days, habits: [h], settings: { weekStart: 6, dayStart: 6, dayEnd: 22, clock: '12', carry: false }, carriedOn: '2026-12-18' };
}

test('save and load round trip, without blank days', () => {
  const s = memory();
  const state = sample();
  save({ ...state, days: { ...state.days, '2026-12-01': P.emptyDay() } }, s);
  assert.deepEqual(load(s), state);
});

test('broken storage starts fresh', () => {
  const s = memory();
  s.setItem(KEY, 'nope');
  assert.deepEqual(load(s), emptyState());
});

test('validate repairs odd data', () => {
  const out = validate({
    days: {
      bad: { notes: 'x' },
      '2026-12-18': {
        tasks: [{ id: 'a', text: 'A', top: true }, { id: 'b', text: 'B', top: true }, { id: 'c', text: 'C', top: true }, { id: 'd', text: 'D', top: true }, { text: 'no id' }],
        blocks: [{ id: 'z', start: 600, end: 540, text: 'backwards' }, { id: 'y', start: 60, end: 120, text: 'Early' }],
        habits: { ghost: true },
      },
    },
    settings: { dayStart: 20, dayEnd: 8 },
    layout: { columns: 3, left: ['zzz'] },
  });
  assert.deepEqual(Object.keys(out.days), ['2026-12-18']);
  assert.deepEqual(out.days['2026-12-18'].tasks.map((t) => t.top), [true, true, true, false]);
  assert.equal(out.days['2026-12-18'].blocks.length, 1);
  assert.deepEqual(out.days['2026-12-18'].habits, {});
  assert.equal(out.settings.dayStart, 7);
  assert.equal(out.layout.columns, 2);
});

test('backups restore exactly and reject other files', () => {
  const state = sample();
  assert.deepEqual(fromBackup(toBackup(state)), state);
  assert.throws(() => fromBackup('{}'), /isn’t a Daybook backup/);
  assert.throws(() => fromBackup('<html>'), /isn’t a Daybook backup/);
  assert.throws(() => fromBackup('{"version":5,"days":{}}'), /newer Daybook/);
});
