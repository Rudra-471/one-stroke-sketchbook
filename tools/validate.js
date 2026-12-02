#!/usr/bin/env node
/* Checks every puzzle: connected, one-stroke solvable, valid start, and (for word
 * puzzles) that the listed edge order is a real trail spelling the word.
 * Usage: node tools/validate.js */
'use strict';
const path = require('path');
const js = (f) => path.join(__dirname, '..', 'js', f);
['geometry.js', 'model.js', 'solver.js', 'puzzles-word.js', 'puzzles-free.js'].forEach((f) => require(js(f)));
const OS = globalThis.OneStroke;

let failures = 0;
const fail = (id, msg) => { failures++; console.log(`  ✗ ${id}: ${msg}`); };

function check(def, kind) {
  let p;
  try { p = OS.compile(def); } catch (e) { fail(def.id, e.message); return; }
  const odd = p.ids.filter((id) => p.adj[id].length % 2);
  const isolated = p.ids.filter((id) => p.adj[id].length === 0);
  if (isolated.length) fail(p.id, `dots with no lines: ${isolated.join(', ')}`);
  if (odd.length > 2) fail(p.id, `${odd.length} odd dots (${odd.join(', ')}) - no one-stroke route exists`);
  if (p.start && odd.length === 2 && !odd.includes(p.start)) fail(p.id, `start ${p.start} is not an odd dot`);

  const letters = p.edges.filter((e) => e.l).map((e) => e.l).sort().join('');
  if (kind === 'word') {
    if (letters !== p.word.split('').sort().join('')) fail(p.id, `letters "${letters}" do not match word ${p.word}`);
    // the edge list is the answer-key order: it must chain and spell the word
    let head = p.start, spelled = '';
    for (const e of p.edges) {
      if (e.a !== head && e.b !== head) { fail(p.id, `answer order breaks at ${e.a}-${e.b} (pencil at ${head})`); break; }
      head = e.a === head ? e.b : e.a;
      if (e.l) spelled += e.l;
    }
    if (spelled !== p.word) fail(p.id, `answer order spells ${spelled}, expected ${p.word}`);
  } else if (letters) fail(p.id, 'free puzzle should have no letters');

  const t0 = Date.now();
  const starts = OS.solver.startCandidates(p);
  const sol = starts.map((s) => OS.solver.solve(p, new Uint8Array(p.edges.length), s, 0)).find(Boolean);
  const ms = Date.now() - t0;
  if (!sol) fail(p.id, 'solver found no route');
  if (sol && sol.length !== p.edges.length) fail(p.id, 'solver route incomplete');
  console.log(`  ${sol ? '✓' : ' '} ${p.difficulty.padEnd(6)} ${p.id.padEnd(10)} ${String(p.edges.length).padStart(2)} lines, ${String(p.ids.length).padStart(2)} dots, odd: ${odd.length}, minGap ${p.minDist.toFixed(1)}, solve ${ms}ms`);
}

console.log('Word Sketchbook');
OS.wordPuzzles.forEach((d) => check(d, 'word'));
console.log('Free Draw');
OS.freePuzzles.forEach((d) => check(d, 'free'));
const ids = [...OS.wordPuzzles, ...OS.freePuzzles].map((d) => d.id);
if (new Set(ids).size !== ids.length) fail('all', 'duplicate puzzle ids');
console.log(failures ? `\n${failures} problem(s) found` : '\nAll puzzles valid.');
process.exit(failures ? 1 : 0);
