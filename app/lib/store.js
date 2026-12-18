// Keeps your planner in this browser, with backup and restore.

import { isDayKey } from './dates.js';
import { clean, emptyDay, isBlank, TOP_LIMIT } from './planner.js';
import { validLayout, DEFAULT } from './layout.js';

export const VERSION = 1;
export const KEY = 'daybook';

export const DEFAULT_SETTINGS = { weekStart: 0, dayStart: 7, dayEnd: 21, clock: '24', carry: true };

export const emptyState = () => ({
  version: VERSION, days: {}, habits: [], layout: validLayout(DEFAULT), settings: { ...DEFAULT_SETTINGS }, carriedOn: null,
});

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const mins = (v) => (Number.isInteger(v) && v >= 0 && v <= 1440 ? v : null);
const hour = (v, d) => (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 24 ? Number(v) : d);

function validDay(d, habitIds) {
  if (!d || typeof d !== 'object') return null;
  const day = emptyDay();
  let top = 0;
  for (const t of Array.isArray(d.tasks) ? d.tasks.slice(0, 300) : []) {
    const text = clean(t?.text);
    if (!text || typeof t.id !== 'string') continue;
    const isTop = !!t.top && !t.moved && top < TOP_LIMIT;
    if (isTop) top++;
    day.tasks.push({
      id: t.id.slice(0, 80), text, done: !!t.done, top: isTop || (!!t.top && !!t.moved),
      carried: Number.isInteger(t.carried) && t.carried > 0 ? Math.min(t.carried, 999) : 0,
      ...(isDayKey(t.from) ? { from: t.from } : {}), ...(isDayKey(t.moved) ? { moved: t.moved } : {}),
    });
  }
  for (const b of Array.isArray(d.blocks) ? d.blocks.slice(0, 100) : []) {
    const start = mins(b?.start), end = mins(b?.end), text = clean(b?.text, 120);
    if (start == null || end == null || end <= start || !text || typeof b.id !== 'string') continue;
    day.blocks.push({ id: b.id.slice(0, 80), start, end, text });
  }
  day.blocks.sort((a, b) => a.start - b.start);
  day.notes = str(d.notes, 5000);
  day.reflection = str(d.reflection, 5000);
  day.gratitude = [0, 1, 2].map((i) => str(d.gratitude?.[i], 300));
  for (const h of Object.keys(d.habits || {})) if (habitIds.has(h) && d.habits[h] === true) day.habits[h] = true;
  return isBlank(day) ? null : day;
}

export function validate(data) {
  if (!data || typeof data !== 'object' || typeof data.days !== 'object' || data.days === null) throw new Error('This isn’t a Daybook backup.');
  if (data.version > VERSION) throw new Error('This backup is from a newer Daybook. Update and try again.');
  const habits = [];
  const ids = new Set();
  for (const h of Array.isArray(data.habits) ? data.habits.slice(0, 30) : []) {
    const name = clean(h?.name, 60);
    if (!name || typeof h.id !== 'string' || ids.has(h.id)) continue;
    habits.push({ id: h.id.slice(0, 80), name });
    ids.add(h.id.slice(0, 80));
  }
  const days = {};
  for (const [k, d] of Object.entries(data.days)) {
    if (!isDayKey(k)) continue;
    const v = validDay(d, ids);
    if (v) days[k] = v;
  }
  const s = data.settings || {};
  let dayStart = hour(s.dayStart, DEFAULT_SETTINGS.dayStart), dayEnd = hour(s.dayEnd, DEFAULT_SETTINGS.dayEnd);
  if (dayEnd <= dayStart) { dayStart = DEFAULT_SETTINGS.dayStart; dayEnd = DEFAULT_SETTINGS.dayEnd; }
  return {
    version: VERSION, days, habits, layout: validLayout(data.layout),
    settings: { weekStart: Number(s.weekStart) === 6 ? 6 : 0, dayStart, dayEnd, clock: s.clock === '12' ? '12' : '24', carry: s.carry !== false },
    carriedOn: isDayKey(data.carriedOn) ? data.carriedOn : null,
  };
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    return raw ? validate(JSON.parse(raw)) : emptyState();
  } catch { return emptyState(); }
}

export function save(state, storage = globalThis.localStorage) {
  const days = Object.fromEntries(Object.entries(state.days).filter(([, d]) => !isBlank(d)));
  storage?.setItem(KEY, JSON.stringify({ ...state, days }));
}

export const toBackup = (state) => JSON.stringify({ app: 'daybook', ...state }, null, 1);

export function fromBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This isn’t a Daybook backup.'); }
  return validate(data);
}
