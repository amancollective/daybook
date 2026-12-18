// Local calendar days, weeks and times of day.
// Day maths is done on the key, not on timestamps, so clock changes and
// late-night ticks never shift a day.

const pad = (n) => String(n).padStart(2, '0');

export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const today = () => dayKey(new Date());

export function isDayKey(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

const toUTC = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromUTC = (ms) => { const t = new Date(ms); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };

export const addDays = (key, n) => fromUTC(toUTC(key) + n * 86400000);
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);

// 0 is Monday, 6 is Sunday.
export const weekday = (key) => (new Date(toUTC(key)).getUTCDay() + 6) % 7;

// The first day of the week holding `key`. weekStart: 0 Monday, 6 Sunday.
export function startOfWeek(key, weekStart = 0) {
  return addDays(key, -((weekday(key) - weekStart + 7) % 7));
}

export function range(from, to) {
  const out = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// "Today", "Yesterday", or a short date in the person's language.
export function label(key, now = today(), locale = undefined) {
  const diff = daysBetween(key, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
}

export function shortDate(key, locale = undefined) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

// ---------- Times of day, kept as minutes after midnight ----------

// Reads "9", "9:30", "0930", "930", "9.30", "9am", "2:15 pm", "14h", "noon".
export function parseTime(text) {
  const s = String(text ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return null;
  if (s === 'noon' || s === 'midday') return 720;
  if (s === 'midnight') return 0;
  const m = s.match(/^(\d{1,2})(?:[:.h]?(\d{2}))?h?(am|pm|a|p)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (min > 59) return null;
  const ap = m[3]?.[0];
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (h === 12) h = 0;
    if (ap === 'p') h += 12;
  }
  if (h > 23) return null;
  return h * 60 + min;
}

// 570 -> "09:30", or "9:30 am" with twelve = true.
export function formatTime(mins, twelve = false) {
  const h = Math.floor(mins / 60) % 24, m = mins % 60;
  if (!twelve) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const hh = h % 12 || 12;
  return `${hh}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}

export const nowMinutes = (date = new Date()) => date.getHours() * 60 + date.getMinutes();

// "1 h 30 min", "45 min".
export function duration(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ') || '0 min';
}
