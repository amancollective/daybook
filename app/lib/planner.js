// Tasks, priorities, time blocks, notes and habits for each day, and moving
// unfinished tasks to today.
//
// A day looks like:
//   {
//     tasks:   [{ id, text, done, top, carried, from, moved }],
//     blocks:  [{ id, start, end, text }],          // minutes after midnight
//     notes:   '', gratitude: ['', '', ''], reflection: '',
//     habits:  { habitId: true },
//   }
// Every function returns new objects and leaves its input alone.

import { addDays } from './dates.js';
import { parseTime } from './dates.js';

export const TOP_LIMIT = 3;
const id = () => (globalThis.crypto?.randomUUID?.() ?? `t${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
export const clean = (s, max = 200) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export const emptyDay = () => ({ tasks: [], blocks: [], notes: '', gratitude: ['', '', ''], reflection: '', habits: {} });

// True when nothing has been written on the day.
export function isBlank(day) {
  if (!day) return true;
  return !day.tasks?.length && !day.blocks?.length && !clean(day.notes) && !clean(day.reflection)
    && !(day.gratitude || []).some((g) => clean(g)) && !Object.keys(day.habits || {}).length;
}

const withDay = (days, key, fn) => ({ ...days, [key]: fn({ ...emptyDay(), ...(days[key] || {}) }) });

// ---------- Tasks ----------

export const topCount = (day) => (day?.tasks || []).filter((t) => t.top && !t.moved).length;

export function addTask(days, key, text, top = false) {
  const t = clean(text);
  if (!t) return days;
  return withDay(days, key, (d) => ({ ...d, tasks: [...d.tasks, { id: id(), text: t, done: false, top: top && topCount(d) < TOP_LIMIT, carried: 0 }] }));
}

export function updateTask(days, key, taskId, changes) {
  return withDay(days, key, (d) => ({
    ...d,
    tasks: d.tasks.map((t) => {
      if (t.id !== taskId) return t;
      const next = { ...t, ...changes };
      if ('text' in changes) next.text = clean(changes.text) || t.text;
      if (changes.top && !t.top && topCount(d) >= TOP_LIMIT) next.top = false;
      return next;
    }),
  }));
}

export const toggleTask = (days, key, taskId) => {
  const t = days[key]?.tasks.find((x) => x.id === taskId);
  return t ? updateTask(days, key, taskId, { done: !t.done }) : days;
};

export const removeTask = (days, key, taskId) => withDay(days, key, (d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== taskId) }));

export function moveTask(days, key, taskId, dir) {
  return withDay(days, key, (d) => {
    const tasks = [...d.tasks];
    const i = tasks.findIndex((t) => t.id === taskId), j = i + dir;
    if (i < 0 || j < 0 || j >= tasks.length) return d;
    [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
    return { ...d, tasks };
  });
}

// Sends one task to another day, leaving a note behind on the old one.
export function sendTask(days, from, to, taskId) {
  const t = days[from]?.tasks.find((x) => x.id === taskId);
  if (!t || from === to) return days;
  let next = withDay(days, from, (d) => ({ ...d, tasks: d.tasks.map((x) => (x.id === taskId ? { ...x, moved: to } : x)) }));
  next = withDay(next, to, (d) => ({ ...d, tasks: [...d.tasks, { id: id(), text: t.text, done: false, top: t.top && topCount(d) < TOP_LIMIT, carried: (t.carried || 0) + 1, from }] }));
  return next;
}

// Moves every unfinished task from the past `lookBack` days to `today`.
// Returns { days, moved } so the app can say how many came across.
export function carryOver(days, today, lookBack = 14) {
  let next = days, moved = 0;
  for (let k = addDays(today, -lookBack); k < today; k = addDays(k, 1)) {
    for (const t of next[k]?.tasks || []) {
      if (t.done || t.moved) continue;
      next = sendTask(next, k, today, t.id);
      moved++;
    }
  }
  return { days: next, moved };
}

// ---------- Time blocks ----------

// Adds a block from text like "9", "10:30" or "2pm". Returns { days, error }.
export function addBlock(days, key, startText, endText, text) {
  const start = parseTime(startText), end = parseTime(endText), t = clean(text, 120);
  if (start == null) return { days, error: 'Add a start time, like 9:00 or 2pm.' };
  if (end == null) return { days, error: 'Add an end time, like 10:30 or 3pm.' };
  if (end <= start) return { days, error: 'The end time needs to be after the start.' };
  if (!t) return { days, error: 'Say what the time is for.' };
  return {
    days: withDay(days, key, (d) => ({ ...d, blocks: sortBlocks([...d.blocks, { id: id(), start, end, text: t }]) })),
    error: null,
  };
}

export const removeBlock = (days, key, blockId) => withDay(days, key, (d) => ({ ...d, blocks: d.blocks.filter((b) => b.id !== blockId) }));
export const sortBlocks = (blocks) => [...blocks].sort((a, b) => a.start - b.start || a.end - b.end);

// Pairs of blocks that share time, so the app can point them out.
export function clashes(blocks) {
  const out = [];
  const s = sortBlocks(blocks);
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length && s[j].start < s[i].end; j++) out.push([s[i].id, s[j].id]);
  return out;
}

// Free stretches of at least `min` minutes between `from` and `to`.
export function freeTime(blocks, from, to, min = 30) {
  const out = [];
  let at = from;
  for (const b of sortBlocks(blocks)) {
    if (b.start - at >= min) out.push({ start: at, end: Math.min(b.start, to) });
    at = Math.max(at, b.end);
    if (at >= to) break;
  }
  if (to - at >= min) out.push({ start: at, end: to });
  return out.filter((f) => f.end - f.start >= min);
}

export const plannedMinutes = (blocks) => sortBlocks(blocks).reduce((acc, b) => {
  const start = Math.max(b.start, acc.end);
  return { total: acc.total + Math.max(0, b.end - start), end: Math.max(acc.end, b.end) };
}, { total: 0, end: 0 }).total;

// ---------- Notes, gratitude, reflection, habits ----------

export const setField = (days, key, field, value) => withDay(days, key, (d) => ({ ...d, [field]: String(value ?? '').slice(0, 5000) }));

export function setGratitude(days, key, i, value) {
  return withDay(days, key, (d) => {
    const g = [...(d.gratitude || ['', '', ''])];
    g[i] = String(value ?? '').slice(0, 300);
    return { ...d, gratitude: g };
  });
}

export function toggleHabit(days, key, habitId) {
  return withDay(days, key, (d) => {
    const h = { ...d.habits };
    if (h[habitId]) delete h[habitId]; else h[habitId] = true;
    return { ...d, habits: h };
  });
}

export function newHabit(name) {
  const n = clean(name, 60);
  return n ? { id: id(), name: n } : null;
}

// ---------- Looking back ----------

// A summary of the days from `from` to `to` for the weekly review.
export function review(days, from, to, habits = []) {
  let done = 0, open = 0, top = 0, topDone = 0, planned = 0;
  const stuck = [], reflections = [];
  const habitDays = Object.fromEntries(habits.map((h) => [h.id, 0]));
  for (let k = from; k <= to; k = addDays(k, 1)) {
    const d = days[k];
    if (!d) continue;
    for (const t of d.tasks || []) {
      if (t.moved) continue;
      if (t.done) done++; else open++;
      if (t.top) { top++; if (t.done) topDone++; }
      if ((t.carried || 0) >= 3 && !t.done) stuck.push({ day: k, text: t.text, carried: t.carried });
    }
    planned += plannedMinutes(d.blocks || []);
    for (const h of Object.keys(d.habits || {})) if (h in habitDays) habitDays[h]++;
    if (clean(d.reflection)) reflections.push({ day: k, text: d.reflection.trim() });
  }
  return { done, open, top, topDone, planned, stuck, reflections, habitDays, message: reviewMessage(done, open, topDone, top) };
}

export function reviewMessage(done, open, topDone, top) {
  if (!done && !open) return 'A quiet week on paper. Plan one day at a time and it fills up.';
  if (top && topDone === top) return 'Every top priority done. That’s the week that counts.';
  if (done >= open * 2) return 'You got through most of what you planned. Nicely done.';
  if (done) return 'Some done, some still open. Pick the three that matter for next week.';
  return 'Nothing ticked yet. Start tomorrow with one small task.';
}
