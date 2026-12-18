import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../app/lib/layout.js';

test('validLayout keeps known blocks once and never leaves the page empty', () => {
  assert.deepEqual(L.validLayout(null), L.DEFAULT);
  assert.deepEqual(L.validLayout({ columns: 2, left: ['tasks', 'nope', 'tasks'], right: ['notes', 'tasks'] }), { columns: 2, left: ['tasks'], right: ['notes'] });
  assert.deepEqual(L.validLayout({ columns: 1, left: ['tasks'], right: ['notes'] }), { columns: 1, left: ['tasks', 'notes'], right: [] });
  assert.deepEqual(L.validLayout({ columns: 2, left: [], right: [] }), L.DEFAULT);
});

test('blocks can be added, moved, switched and removed', () => {
  let l = L.validLayout(L.DEFAULT);
  assert.ok(L.unused(l).includes('gratitude'));
  l = L.addBlock(l, 'gratitude', 'right');
  assert.deepEqual(l.right, ['schedule', 'notes', 'gratitude']);
  l = L.moveBlock(l, 'gratitude', -1);
  assert.deepEqual(l.right, ['schedule', 'gratitude', 'notes']);
  assert.deepEqual(L.moveBlock(l, 'schedule', -1), l);
  l = L.switchSide(l, 'notes');
  assert.deepEqual(l.left.at(-1), 'notes');
  l = L.removeBlock(l, 'notes');
  assert.ok(!L.used(l).includes('notes'));
  assert.equal(L.addBlock(l, 'tasks'), l);
});

test('the last block cannot be removed', () => {
  const l = { columns: 1, left: ['tasks'], right: [] };
  assert.deepEqual(L.removeBlock(l, 'tasks'), l);
});

test('switching between one and two columns keeps every block', () => {
  const one = L.setColumns(L.validLayout(L.PRESETS.reflective.layout), 1);
  assert.equal(one.columns, 1);
  assert.equal(one.left.length, 6);
  const two = L.setColumns(one, 2);
  assert.equal(two.columns, 2);
  assert.deepEqual([...two.left, ...two.right].sort(), [...one.left].sort());
  assert.ok(two.right.includes('gratitude'));
  for (const p of Object.values(L.PRESETS)) assert.deepEqual(L.validLayout(p.layout), p.layout);
});
