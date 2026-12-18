import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../app/lib/planner.js';

const D = '2026-12-18';
const tasks = (days, k = D) => days[k].tasks.map((t) => t.text);

test('tasks are added, ticked, edited, ordered and removed', () => {
  let days = P.addTask({}, D, '  Call   the bank ');
  days = P.addTask(days, D, 'Buy milk');
  days = P.addTask(days, D, '   ');
  assert.deepEqual(tasks(days), ['Call the bank', 'Buy milk']);
  const [a, b] = days[D].tasks;
  days = P.toggleTask(days, D, a.id);
  assert.ok(days[D].tasks[0].done);
  days = P.updateTask(days, D, b.id, { text: 'Buy oat milk' });
  days = P.moveTask(days, D, b.id, -1);
  assert.deepEqual(tasks(days), ['Buy oat milk', 'Call the bank']);
  days = P.removeTask(days, D, a.id);
  assert.deepEqual(tasks(days), ['Buy oat milk']);
});

test('no more than three top priorities', () => {
  let days = {};
  for (const t of ['a', 'b', 'c', 'd']) days = P.addTask(days, D, t, true);
  assert.equal(P.topCount(days[D]), 3);
  assert.equal(days[D].tasks[3].top, false);
  days = P.updateTask(days, D, days[D].tasks[3].id, { top: true });
  assert.equal(days[D].tasks[3].top, false);
});

test('unfinished tasks carry over to today and leave a note behind', () => {
  let days = P.addTask({}, '2026-12-16', 'Old open');
  days = P.addTask(days, '2026-12-16', 'Old done');
  days = P.toggleTask(days, '2026-12-16', days['2026-12-16'].tasks[1].id);
  days = P.addTask(days, '2026-12-17', 'Yesterday', true);
  days = P.addTask(days, '2026-11-01', 'Too old');
  const { days: next, moved } = P.carryOver(days, D);
  assert.equal(moved, 2);
  assert.deepEqual(tasks(next), ['Old open', 'Yesterday']);
  assert.equal(next[D].tasks[0].from, '2026-12-16');
  assert.equal(next[D].tasks[0].carried, 1);
  assert.equal(next[D].tasks[1].top, true);
  assert.equal(next['2026-12-16'].tasks[0].moved, D);
  assert.equal(next['2026-11-01'].tasks[0].moved, undefined);
  // Running it again moves nothing.
  assert.equal(P.carryOver(next, D).moved, 0);
  // Carrying again the next day counts up.
  const again = P.carryOver(next, '2026-12-19').days;
  assert.equal(again['2026-12-19'].tasks[0].carried, 2);
});

test('time blocks from typed times, with clashes and free time', () => {
  let r = P.addBlock({}, D, '9', '10:30', 'Deep work');
  assert.equal(r.error, null);
  r = P.addBlock(r.days, D, '10am', '11', 'Standup');
  r = P.addBlock(r.days, D, '2pm', '3pm', 'Dentist');
  const blocks = r.days[D].blocks;
  assert.deepEqual(blocks.map((b) => [b.start, b.end]), [[540, 630], [600, 660], [840, 900]]);
  assert.equal(P.clashes(blocks).length, 1);
  assert.deepEqual(P.freeTime(blocks, 480, 1020, 60), [{ start: 480, end: 540 }, { start: 660, end: 840 }, { start: 900, end: 1020 }]);
  assert.equal(P.plannedMinutes(blocks), 180);
  assert.match(P.addBlock({}, D, 'x', '10', 'a').error, /start time/);
  assert.match(P.addBlock({}, D, '11', '10', 'a').error, /after the start/);
  assert.match(P.addBlock({}, D, '9', '10', ' ').error, /what the time is for/);
});

test('notes, gratitude, reflection and habits', () => {
  const h = P.newHabit('Stretch');
  let days = P.setField({}, D, 'notes', 'Ring Sam');
  days = P.setGratitude(days, D, 1, 'Sunshine');
  days = P.toggleHabit(days, D, h.id);
  assert.equal(days[D].notes, 'Ring Sam');
  assert.deepEqual(days[D].gratitude, ['', 'Sunshine', '']);
  assert.ok(days[D].habits[h.id]);
  assert.ok(!P.toggleHabit(days, D, h.id)[D].habits[h.id]);
  assert.equal(P.newHabit('  '), null);
  assert.ok(P.isBlank(P.emptyDay()));
  assert.ok(!P.isBlank(days[D]));
});

test('the review adds up the week and spots stuck tasks', () => {
  const h = P.newHabit('Walk');
  let days = P.addTask({}, '2026-12-14', 'Done thing', true);
  days = P.toggleTask(days, '2026-12-14', days['2026-12-14'].tasks[0].id);
  days = P.addTask(days, '2026-12-15', 'Open thing');
  days = { ...days, '2026-12-16': { ...P.emptyDay(), tasks: [{ id: 'x', text: 'Taxes', done: false, top: false, carried: 4 }], reflection: 'Good day', habits: { [h.id]: true } } };
  const r = P.review(days, '2026-12-14', '2026-12-20', [h]);
  assert.equal(r.done, 1);
  assert.equal(r.open, 2);
  assert.equal(r.topDone, 1);
  assert.deepEqual(r.stuck.map((s) => s.text), ['Taxes']);
  assert.deepEqual(r.reflections, [{ day: '2026-12-16', text: 'Good day' }]);
  assert.equal(r.habitDays[h.id], 1);
  assert.equal(r.message, 'Every top priority done. That’s the week that counts.');
});
