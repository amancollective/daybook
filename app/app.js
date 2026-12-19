// The screens: the day page, the week, the weekly review and the page designer.

import { today, addDays, label, shortDate, startOfWeek, weekday, DAY_NAMES, DAY_SHORT, isDayKey, formatTime, nowMinutes, duration } from './lib/dates.js';
import * as P from './lib/planner.js';
import * as L from './lib/layout.js';
import { load, save, emptyState, toBackup, fromBackup } from './lib/store.js';

// Like replaceChildren, but skips null and false, which replaceChildren would show as text.
const fillIn = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));

const $ = (id) => document.getElementById(id);
const HOUR_PX = 52;

let state = load();
let view = 'today';
let day = today();
let lastNow = day;
let weekOffset = 0;
let reviewOffset = 0;
let carryMsg = '';

// ---------- Helpers ----------

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'value') n.value = v;
    else if (k === 'checked') n.checked = !!v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k);
  return n;
}

const fmt = (m) => formatTime(m, state.settings.clock === '12');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ws = () => state.settings.weekStart;
const dayOf = (k) => state.days[k] || P.emptyDay();

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try { save(state); } catch { carryMsg = 'Your browser wouldn’t let Daybook save. Check it isn’t in private mode.'; }
}
// For typing: keep state current, save shortly after, don't redraw.
function persistSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 400);
}
function commit() { persist(); render(); }
const setDays = (days) => { state = { ...state, days }; };

// ---------- Carry over ----------

function carry() {
  const now = today();
  if (!state.settings.carry || state.carriedOn === now) return;
  const { days, moved } = P.carryOver(state.days, now);
  state = { ...state, days, carriedOn: now };
  if (moved) carryMsg = `${plural(moved, 'unfinished task')} moved to today from earlier days.`;
  persist();
}

// ---------- The day page ----------

function renderToday() {
  const now = today();
  const title = label(day, now);
  $('day-title').textContent = title;
  $('day-date').textContent = title === 'Today' || title === 'Yesterday' ? fullDate(day) : '';
  $('go-today').hidden = day === now;
  $('pick-day').value = day;
  const note = $('carry-note');
  note.hidden = !carryMsg || day !== now;
  note.textContent = carryMsg;
  drawPage($('page'), day, false);
}

const fullDate = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

function drawPage(box, key, preview) {
  const l = state.layout;
  box.classList.toggle('two', l.columns === 2);
  const col = (ids) => el('div', { class: 'col' }, ids.map((b) => drawBlock(b, key, preview)));
  fillIn(box, col(l.left), l.columns === 2 ? col(l.right) : null);
  if (preview) box.setAttribute('inert', '');
}

function drawBlock(id, key, preview) {
  const meta = L.BLOCKS[id];
  const body = { top3: topBlock, tasks: tasksBlock, schedule: scheduleBlock, notes: notesBlock, habits: habitsBlock, gratitude: gratitudeBlock, reflection: reflectionBlock }[id](key, preview);
  return el('section', { class: `block block-${id}`, 'aria-label': meta.name }, el('h2', { text: meta.name }), body);
}

function taskRow(key, t) {
  const d = dayOf(key);
  if (t.moved) {
    return el('li', { class: 'task moved' },
      el('span', { class: 'moved-mark', 'aria-hidden': 'true', text: '→' }),
      el('span', { class: 'task-text', text: t.text }),
      el('span', { class: 'tag', text: `Moved to ${label(t.moved).toLowerCase() === 'today' ? 'today' : shortDate(t.moved)}` }));
  }
  const tags = [];
  if (t.carried >= 3) tags.push(el('span', { class: 'tag warm', text: `Moved ${t.carried} times`, title: 'Maybe break it into a smaller step, or let it go.' }));
  else if (t.from) tags.push(el('span', { class: 'tag', text: `From ${DAY_SHORT[weekday(t.from)]}` }));
  const canStar = t.top || P.topCount(d) < P.TOP_LIMIT;
  return el('li', { class: 'task' + (t.done ? ' done' : '') },
    el('input', { type: 'checkbox', checked: t.done, 'aria-label': `Done: ${t.text}`, onchange: () => { setDays(P.toggleTask(state.days, key, t.id)); commit(); } }),
    el('input', { class: 'task-text', value: t.text, 'aria-label': 'Task', maxlength: '200',
      onchange: (e) => { setDays(P.updateTask(state.days, key, t.id, { text: e.target.value })); commit(); },
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } }),
    tags,
    el('span', { class: 'task-actions' },
      el('button', { type: 'button', class: 'mini' + (t.top ? ' on' : ''), text: t.top ? '★' : '☆', disabled: !canStar,
        'aria-label': t.top ? `Take ${t.text} out of the top three` : `Make ${t.text} a top priority`, 'aria-pressed': String(!!t.top),
        title: canStar ? 'Top priority' : 'You already have three top priorities',
        onclick: () => { setDays(P.updateTask(state.days, key, t.id, { top: !t.top })); commit(); } }),
      t.done ? null : el('button', { type: 'button', class: 'mini', text: '↷', 'aria-label': `Move ${t.text} to the next day`, title: 'Move to the next day',
        onclick: () => { setDays(P.sendTask(state.days, key, addDays(key, 1), t.id)); commit(); } }),
      el('button', { type: 'button', class: 'mini', text: '×', 'aria-label': `Delete ${t.text}`, title: 'Delete',
        onclick: () => { setDays(P.removeTask(state.days, key, t.id)); commit(); } })));
}

function addTaskForm(key, top, placeholder) {
  const input = el('input', { placeholder, maxlength: '200', 'aria-label': placeholder });
  return el('form', { class: 'add-task', autocomplete: 'off', onsubmit: (e) => {
    e.preventDefault();
    if (!P.clean(input.value)) return;
    setDays(P.addTask(state.days, key, input.value, top));
    commit();
    focusLater(`.block-${top ? 'top3' : 'tasks'} .add-task input`);
  } }, input, el('button', { type: 'submit', class: 'mini add', text: '+', 'aria-label': 'Add' }));
}

const focusLater = (sel) => setTimeout(() => document.querySelector(`#page ${sel}`)?.focus(), 0);

function topBlock(key) {
  const d = dayOf(key);
  const top = d.tasks.filter((t) => t.top && !t.moved);
  return el('div', {},
    top.length ? el('ol', { class: 'tasks top' }, top.map((t) => taskRow(key, t))) : el('p', { class: 'hint', text: 'What three things would make today a good day?' }),
    top.length < P.TOP_LIMIT ? addTaskForm(key, true, 'Add a top priority') : null);
}

function tasksBlock(key) {
  const d = dayOf(key);
  const showTopHere = !state.layout.left.includes('top3') && !state.layout.right.includes('top3');
  const rest = d.tasks.filter((t) => showTopHere || !t.top || t.moved);
  const open = rest.filter((t) => !t.done && !t.moved).length;
  return el('div', {},
    rest.length ? el('ul', { class: 'tasks' }, rest.map((t) => taskRow(key, t))) : el('p', { class: 'hint', text: 'Nothing else yet.' }),
    addTaskForm(key, false, 'Add a task'),
    rest.length ? el('p', { class: 'count', text: open ? `${open} still to do` : 'All done.' }) : null);
}

function scheduleBlock(key, preview) {
  const d = dayOf(key);
  const { dayStart, dayEnd } = state.settings;
  const from = dayStart * 60, to = dayEnd * 60;
  const clash = new Set(P.clashes(d.blocks).flat());
  const grid = el('div', { class: 'timeline', role: 'list' });
  grid.style.height = `${(dayEnd - dayStart) * HOUR_PX}px`;
  for (let h = dayStart; h < dayEnd; h++) {
    const row = el('div', { class: 'hour', 'aria-hidden': 'true' }, el('span', { text: fmt(h * 60) }));
    row.style.top = `${(h - dayStart) * HOUR_PX}px`;
    grid.append(row);
  }
  // Blocks outside the day's hours are clamped to its edges.
  for (const b of d.blocks) {
    const s = Math.max(b.start, from), e = Math.min(Math.max(b.end, s + 15), to);
    if (e <= from || s >= to) continue;
    const item = el('div', { class: 'tblock' + (clash.has(b.id) ? ' clash' : ''), role: 'listitem' },
      el('span', { class: 'ttime', text: `${fmt(b.start)}–${fmt(b.end)}` }),
      el('span', { class: 'ttext', text: b.text }),
      clash.has(b.id) ? el('span', { class: 'sr', text: '(overlaps another block)' }) : null,
      el('button', { type: 'button', class: 'mini', text: '×', 'aria-label': `Delete ${b.text} at ${fmt(b.start)}`, onclick: () => { setDays(P.removeBlock(state.days, key, b.id)); commit(); } }));
    item.style.top = `${((s - from) / 60) * HOUR_PX}px`;
    item.style.height = `${Math.max(((e - s) / 60) * HOUR_PX - 2, 22)}px`;
    grid.append(item);
  }
  if (key === today() && !preview) {
    const n = nowMinutes();
    if (n >= from && n <= to) {
      const line = el('div', { class: 'now', 'aria-hidden': 'true' });
      line.style.top = `${((n - from) / 60) * HOUR_PX}px`;
      grid.append(line);
    }
  }
  const outside = d.blocks.filter((b) => b.end <= from || b.start >= to);
  const free = P.freeTime(d.blocks, from, to, 60);
  const planned = P.plannedMinutes(d.blocks);
  const err = el('p', { class: 'err', role: 'alert' });
  const start = el('input', { placeholder: '9:00', 'aria-label': 'Start time', class: 't-in' });
  const end = el('input', { placeholder: '10:00', 'aria-label': 'End time', class: 't-in' });
  const what = el('input', { placeholder: 'What for?', 'aria-label': 'What the time is for', maxlength: '120' });
  return el('div', {},
    grid,
    outside.length ? el('p', { class: 'hint', text: `Outside these hours: ${outside.map((b) => `${fmt(b.start)} ${b.text}`).join(', ')}` }) : null,
    d.blocks.length ? el('p', { class: 'count', text: `${duration(planned)} planned${free.length ? `, free ${free.slice(0, 3).map((f) => `${fmt(f.start)}–${fmt(f.end)}`).join(', ')}` : ''}.` }) : el('p', { class: 'hint', text: 'Give your day a shape: add blocks of time below.' }),
    el('form', { class: 'add-block', autocomplete: 'off', onsubmit: (e) => {
      e.preventDefault();
      const r = P.addBlock(state.days, key, start.value, end.value, what.value);
      if (r.error) { err.textContent = r.error; return; }
      setDays(r.days);
      commit();
    } }, start, el('span', { 'aria-hidden': 'true', text: 'to' }), end, what, el('button', { type: 'submit', class: 'mini add', text: '+', 'aria-label': 'Add time block' })),
    err);
}

function textArea(key, field, placeholder, rows = 5) {
  return el('textarea', { rows: String(rows), placeholder, 'aria-label': placeholder, value: dayOf(key)[field] || '',
    oninput: (e) => { setDays(P.setField(state.days, key, field, e.target.value)); persistSoon(); } });
}

const notesBlock = (key) => textArea(key, 'notes', 'Notes, ideas, calls to make…', 6);
const reflectionBlock = (key) => textArea(key, 'reflection', 'How did today go? What would you do differently?', 3);

function gratitudeBlock(key) {
  const g = dayOf(key).gratitude || ['', '', ''];
  return el('ol', { class: 'gratitude' }, [0, 1, 2].map((i) => el('li', {},
    el('input', { value: g[i] || '', maxlength: '300', 'aria-label': `Good thing ${i + 1}`,
      oninput: (e) => { setDays(P.setGratitude(state.days, key, i, e.target.value)); persistSoon(); } }))));
}

function habitsBlock(key) {
  if (!state.habits.length) return el('p', { class: 'hint', text: 'Add a few small habits on the Design screen.' });
  const d = dayOf(key);
  return el('ul', { class: 'habits' }, state.habits.map((h) => el('li', {},
    el('label', { class: 'check-row' },
      el('input', { type: 'checkbox', checked: !!d.habits[h.id], onchange: () => { setDays(P.toggleHabit(state.days, key, h.id)); commit(); } }),
      h.name))));
}

// ---------- Week ----------

function renderWeek() {
  const now = today();
  const start = startOfWeek(addDays(now, 7 * weekOffset), ws());
  $('week-title').textContent = weekOffset === 0 ? 'This week' : weekOffset === 1 ? 'Next week' : weekOffset === -1 ? 'Last week' : `Week of ${shortDate(start)}`;
  $('week-date').textContent = `${shortDate(start)} to ${shortDate(addDays(start, 6))}`;
  fillIn($('week-grid'), ...Array.from({ length: 7 }, (_, i) => {
    const k = addDays(start, i);
    const d = dayOf(k);
    const tasks = d.tasks.filter((t) => !t.moved);
    const top = tasks.filter((t) => t.top);
    const done = tasks.filter((t) => t.done).length;
    return el('button', { type: 'button', class: 'wday' + (k === now ? ' is-today' : '') + (k < now ? ' past' : ''), onclick: () => { day = k; show('today'); } },
      el('span', { class: 'wname', text: DAY_NAMES[weekday(k)] }),
      el('span', { class: 'date', text: shortDate(k) }),
      top.length ? el('ul', { class: 'wtop' }, top.map((t) => el('li', { class: t.done ? 'done' : null, text: t.text }))) : null,
      el('span', { class: 'wmeta', text: [tasks.length ? `${done} of ${tasks.length} done` : 'No tasks', d.blocks.length ? plural(d.blocks.length, 'block') : null].filter(Boolean).join(' · ') }));
  }));
}

// ---------- Review ----------

function renderReview() {
  const now = today();
  const start = startOfWeek(addDays(now, -7 * reviewOffset), ws());
  const end = addDays(start, 6);
  $('review-title').textContent = reviewOffset === 0 ? 'This week so far' : reviewOffset === 1 ? 'Last week' : `Week of ${shortDate(start)}`;
  $('review-date').textContent = `${shortDate(start)} to ${shortDate(end)}`;
  $('review-next').disabled = reviewOffset === 0;
  const r = P.review(state.days, start, end < now ? end : now, state.habits);
  const stat = (n, what) => el('div', { class: 'stat' }, el('b', { text: String(n) }), el('span', { text: what }));
  fillIn($('review-body'), 
    el('p', { class: 'review-msg', text: r.message }),
    el('div', { class: 'stats' },
      stat(r.done, 'tasks done'),
      stat(r.open, 'still open'),
      stat(r.top ? `${r.topDone}/${r.top}` : '–', 'top priorities done'),
      stat(r.planned ? duration(r.planned) : '–', 'time planned')),
    r.stuck.length ? el('div', { class: 'card' },
      el('h2', { text: 'Tasks that keep moving' }),
      el('p', { class: 'sub', text: 'These have been moved three times or more. Break each into a smaller first step, or let it go.' }),
      el('ul', { class: 'plain' }, r.stuck.map((s) => el('li', {}, s.text, el('span', { class: 'tag warm', text: `Moved ${s.carried} times` }))))) : null,
    state.habits.length ? el('div', { class: 'card' },
      el('h2', { text: 'Habits' }),
      el('ul', { class: 'plain' }, state.habits.map((h) => el('li', {}, h.name, el('span', { class: 'tag', text: `${r.habitDays[h.id] || 0} of 7 days` }))))) : null,
    r.reflections.length ? el('div', { class: 'card' },
      el('h2', { text: 'What you wrote at the end of the day' }),
      el('ul', { class: 'plain reflections' }, r.reflections.map((x) => el('li', {}, el('b', { text: DAY_NAMES[weekday(x.day)] }), ' ', x.text)))) : null,
  );
}

// ---------- Design ----------

function renderDesign() {
  const l = state.layout;
  fillIn($('presets'), ...Object.entries(L.PRESETS).map(([id, p]) => el('button', { type: 'button', class: 'btn ghost small', text: p.name,
    'aria-pressed': String(JSON.stringify(L.validLayout(p.layout)) === JSON.stringify(l)),
    onclick: () => { state = { ...state, layout: L.validLayout(p.layout) }; commit(); } })));
  for (const b of document.querySelectorAll('.seg-btn')) b.setAttribute('aria-pressed', String(Number(b.dataset.cols) === l.columns));

  const setLayout = (next) => { state = { ...state, layout: next }; commit(); };
  const column = (side, title) => el('div', { class: 'col-edit' },
    el('h3', { text: title }),
    el('ol', { class: 'block-list' }, l[side].map((b, i) => el('li', {},
      el('span', { class: 'bname', text: L.BLOCKS[b].name }),
      el('span', { class: 'bactions' },
        el('button', { type: 'button', class: 'mini', text: '↑', 'aria-label': `Move ${L.BLOCKS[b].name} up`, disabled: i === 0, onclick: () => setLayout(L.moveBlock(l, b, -1)) }),
        el('button', { type: 'button', class: 'mini', text: '↓', 'aria-label': `Move ${L.BLOCKS[b].name} down`, disabled: i === l[side].length - 1, onclick: () => setLayout(L.moveBlock(l, b, 1)) }),
        l.columns === 2 ? el('button', { type: 'button', class: 'mini', text: side === 'left' ? '→' : '←', 'aria-label': `Move ${L.BLOCKS[b].name} to the ${side === 'left' ? 'right' : 'left'} column`, onclick: () => setLayout(L.switchSide(l, b)) }) : null,
        el('button', { type: 'button', class: 'mini', text: '×', 'aria-label': `Take ${L.BLOCKS[b].name} off the page`, disabled: L.used(l).length === 1, onclick: () => setLayout(L.removeBlock(l, b)) }))))));
  fillIn($('cols-edit'), column('left', l.columns === 2 ? 'Left' : 'Blocks'), l.columns === 2 ? column('right', 'Right') : null);
  const spare = L.unused(l);
  $('add-blocks-wrap').hidden = !spare.length;
  fillIn($('add-blocks'), ...spare.map((b) => el('button', { type: 'button', class: 'add-chip', title: L.BLOCKS[b].about,
    onclick: () => setLayout(L.addBlock(l, b, l.left.length <= l.right.length ? 'left' : 'right')) },
    el('b', { text: `+ ${L.BLOCKS[b].name}` }), el('span', { text: L.BLOCKS[b].about }))));

  fillIn($('habit-list'), ...state.habits.map((h, i) => el('li', {},
    el('span', { text: h.name }),
    el('span', { class: 'bactions' },
      el('button', { type: 'button', class: 'mini', text: '↑', 'aria-label': `Move ${h.name} up`, disabled: i === 0, onclick: () => moveHabit(i, -1) }),
      el('button', { type: 'button', class: 'mini', text: '×', 'aria-label': `Remove ${h.name}`, onclick: () => {
        state = { ...state, habits: state.habits.filter((x) => x.id !== h.id) };
        commit();
      } })))));

  const s = state.settings;
  $('day-start').value = String(s.dayStart);
  $('day-end').value = String(s.dayEnd);
  $('clock').value = s.clock;
  $('week-start').value = String(s.weekStart);
  $('carry').checked = s.carry;
  drawPage($('preview'), today(), true);
}

function moveHabit(i, dir) {
  const h = [...state.habits];
  [h[i], h[i + dir]] = [h[i + dir], h[i]];
  state = { ...state, habits: h };
  commit();
}

const setSetting = (k, v) => { state = { ...state, settings: { ...state.settings, [k]: v } }; commit(); };

// ---------- Backup ----------

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restoreFile(file) {
  const msg = $('data-msg');
  try {
    const next = fromBackup(await file.text());
    const n = Object.keys(next.days).length;
    if (Object.keys(state.days).length && !confirm(`Replace everything in this browser with the ${plural(n, 'day')} in this backup?`)) return;
    state = next;
    commit();
    msg.textContent = `Restored ${plural(n, 'day')} of plans.`;
  } catch (err) {
    msg.textContent = err.message;
  }
}

// ---------- Wiring ----------

function show(v) {
  view = v;
  for (const t of document.querySelectorAll('.tab')) {
    if (t.dataset.view === v) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  }
  for (const s of document.querySelectorAll('.view')) s.hidden = s.id !== `view-${v}`;
  render();
}

function render() {
  if (view === 'today') renderToday();
  else if (view === 'week') renderWeek();
  else if (view === 'review') renderReview();
  else renderDesign();
}

function wire() {
  for (const t of document.querySelectorAll('.tab')) t.addEventListener('click', () => show(t.dataset.view));
  const go = (k) => { persist(); day = k; render(); };
  $('day-prev').addEventListener('click', () => go(addDays(day, -1)));
  $('day-next').addEventListener('click', () => go(addDays(day, 1)));
  $('go-today').addEventListener('click', () => go(today()));
  $('pick-day').addEventListener('change', (e) => { if (isDayKey(e.target.value)) go(e.target.value); });
  $('print').addEventListener('click', () => { persist(); window.print(); });
  $('week-prev').addEventListener('click', () => { weekOffset--; render(); });
  $('week-next').addEventListener('click', () => { weekOffset++; render(); });
  $('review-prev').addEventListener('click', () => { reviewOffset++; render(); });
  $('review-next').addEventListener('click', () => { reviewOffset = Math.max(0, reviewOffset - 1); render(); });

  for (const b of document.querySelectorAll('.seg-btn')) b.addEventListener('click', () => { state = { ...state, layout: L.setColumns(state.layout, Number(b.dataset.cols)) }; commit(); });
  $('habit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const h = P.newHabit($('habit-name').value);
    if (!h) return;
    if (state.habits.length >= 30) { $('data-msg').textContent = 'That’s plenty of habits. Remove one to add another.'; return; }
    state = { ...state, habits: [...state.habits, h], layout: L.used(state.layout).includes('habits') ? state.layout : L.addBlock(state.layout, 'habits') };
    $('habit-name').value = '';
    commit();
    $('habit-name').focus();
  });
  const hours = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i).map((h) => el('option', { value: String(h), text: fmt(h * 60 % 1440).replace(/^00:00$/, h === 24 ? '24:00' : '00:00') }));
  $('day-start').append(...hours(0, 22));
  $('day-end').append(...hours(2, 24));
  $('day-start').addEventListener('change', (e) => { const v = Number(e.target.value); setSetting('dayStart', v); if (state.settings.dayEnd <= v) setSetting('dayEnd', Math.min(24, v + 2)); });
  $('day-end').addEventListener('change', (e) => { const v = Number(e.target.value); setSetting('dayEnd', v); if (state.settings.dayStart >= v) setSetting('dayStart', Math.max(0, v - 2)); });
  $('clock').addEventListener('change', (e) => setSetting('clock', e.target.value));
  $('week-start').addEventListener('change', (e) => setSetting('weekStart', Number(e.target.value)));
  $('carry').addEventListener('change', (e) => setSetting('carry', e.target.checked));

  $('backup').addEventListener('click', () => {
    persist();
    download(`daybook-backup-${today()}.json`, toBackup(state));
    $('data-msg').textContent = 'Backup saved to your downloads.';
  });
  $('restore').addEventListener('click', () => $('restore-file').click());
  $('restore-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restoreFile(f); });
  $('wipe').addEventListener('click', () => {
    if (!confirm('Delete every day, habit and setting from this browser? Save a backup first if you might want them back.')) return;
    state = emptyState();
    commit();
    $('data-msg').textContent = 'Everything is deleted.';
  });

  // Save before leaving, and pick up a new day if the app was left open overnight.
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { persist(); return; }
    const now = today();
    if (now !== lastNow) {
      if (day === lastNow) day = now;
      lastNow = now;
      state = load();
      carry();
      render();
    }
  });
  // Move the "now" line along.
  setInterval(() => { if (view === 'today' && day === today() && !document.activeElement?.matches('input, textarea')) renderToday(); }, 5 * 60 * 1000);

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  carry();
  render();
}

wire();
