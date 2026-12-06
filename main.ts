// makefun-rubiks-solver-20261206: a Rubik's Cube solver for make.fun's
// rubiks-cube-solver-01-run-20261206 ("Build the best Rubik's Cube solver,
// 6 December 2026").
//
// The solver is Herbert Kociemba's two-phase algorithm as the kit's own MIT
// baseline implements it (cube.mjs / twophase.mjs, see NOTICE). The baseline
// stops at its FIRST solution of at most 22 moves; this entry does not: it
// keeps searching for shorter solutions until a fixed NODE budget is spent
// per cube, and returns the shortest one it found. A node budget, never the
// wall clock, is the only limit, so two executions on the same set write
// identical bytes (the competition requires determinism).
//
// The budget is deliberately small: the 29 November instance of this bounty
// rejected an entry like this one in the final phase for timeout, even though
// its 60,000,000-node budget ran in ~29 s on this machine — the grader's CPU
// is evidently slower. 20,000,000 nodes per cube finds the same best
// solutions on the practice set (score 667,388, the same as at 60M) in ~10 s
// locally, leaving a wide margin under the 60-second wall.
//
// Local practice-set score with this budget: 667,388 (house baseline
// two-phase 1.0.0: 585,405).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

/** Search nodes spent per cube: a deterministic budget, not time. */
const NODES_PER_CUBE = 20_000_000;
/** The longest solution the search may return (the baseline's cap). */
const MAX_LENGTH = 22;

/** The shortest solution the search finds for one cube, as a move string. */
function solveCube(facelets: string): string {
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error('cube.txt names no cube');
  const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_CUBE, first: false });
  return (moves ?? []).map(moveName).join(' ') + '\n';
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), solveCube(facelets));
}
