// Your page design: which blocks, in what order, in one or two columns.
//
// A layout is { columns: 1 | 2, left: [blockId], right: [blockId] }.
// With one column, everything is in `left`.

export const BLOCKS = {
  top3: { name: 'Top three', about: 'The three things that matter most today.' },
  tasks: { name: 'Tasks', about: 'Everything else to do, with unfinished tasks carried to today.' },
  schedule: { name: 'Schedule', about: 'Time blocks for the day, with free time shown between them.' },
  notes: { name: 'Notes', about: 'Space for anything: ideas, calls, a shopping list.' },
  habits: { name: 'Habits', about: 'Small daily habits to tick off.' },
  gratitude: { name: 'Three good things', about: 'Three things you’re glad about today.' },
  reflection: { name: 'End of day', about: 'A line on how the day went.' },
};

export const PRESETS = {
  balanced: { name: 'Balanced', layout: { columns: 2, left: ['top3', 'tasks', 'habits'], right: ['schedule', 'notes'] } },
  simple: { name: 'Simple list', layout: { columns: 1, left: ['top3', 'tasks', 'notes'], right: [] } },
  timeblock: { name: 'Time blocker', layout: { columns: 2, left: ['schedule'], right: ['top3', 'tasks', 'notes'] } },
  reflective: { name: 'Reflective', layout: { columns: 2, left: ['top3', 'tasks', 'habits'], right: ['gratitude', 'notes', 'reflection'] } },
};

export const DEFAULT = PRESETS.balanced.layout;

const copy = (l) => ({ columns: l.columns, left: [...l.left], right: [...l.right] });

// Cleans a stored layout: known blocks only, each once, never empty.
export function validLayout(l) {
  if (!l || typeof l !== 'object') return copy(DEFAULT);
  const seen = new Set();
  const keep = (list) => (Array.isArray(list) ? list : []).filter((b) => BLOCKS[b] && !seen.has(b) && seen.add(b));
  const columns = l.columns === 1 ? 1 : 2;
  let left = keep(l.left), right = keep(l.right);
  if (columns === 1) { left = [...left, ...right]; right = []; }
  if (!left.length && !right.length) return copy(DEFAULT);
  return { columns, left, right };
}

export const used = (l) => [...l.left, ...l.right];
export const unused = (l) => Object.keys(BLOCKS).filter((b) => !used(l).includes(b));
export const where = (l, block) => (l.left.includes(block) ? 'left' : l.right.includes(block) ? 'right' : null);

export function addBlock(l, block, side = 'left') {
  if (!BLOCKS[block] || used(l).includes(block)) return l;
  const s = l.columns === 1 ? 'left' : side;
  return { ...l, [s]: [...l[s], block] };
}

export function removeBlock(l, block) {
  const next = { ...l, left: l.left.filter((b) => b !== block), right: l.right.filter((b) => b !== block) };
  return used(next).length ? next : l; // keep at least one block
}

// Moves a block up (-1) or down (+1) within its column.
export function moveBlock(l, block, dir) {
  const side = where(l, block);
  if (!side) return l;
  const list = [...l[side]];
  const i = list.indexOf(block), j = i + dir;
  if (j < 0 || j >= list.length) return l;
  [list[i], list[j]] = [list[j], list[i]];
  return { ...l, [side]: list };
}

// Sends a block to the other column, at the bottom.
export function switchSide(l, block) {
  const side = where(l, block);
  if (!side || l.columns === 1) return l;
  const other = side === 'left' ? 'right' : 'left';
  return { ...l, [side]: l[side].filter((b) => b !== block), [other]: [...l[other], block] };
}

export function setColumns(l, columns) {
  if (columns === 1) return { columns: 1, left: used(l), right: [] };
  if (l.columns === 2) return l;
  // Split roughly in half, schedule and notes on the right where they fit best.
  const all = used(l);
  const right = all.filter((b) => ['schedule', 'notes', 'gratitude', 'reflection'].includes(b));
  const left = all.filter((b) => !right.includes(b));
  return left.length && right.length ? { columns: 2, left, right } : { columns: 2, left: all.slice(0, Math.ceil(all.length / 2)), right: all.slice(Math.ceil(all.length / 2)) };
}
