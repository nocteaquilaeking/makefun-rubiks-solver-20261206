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
// It searches on all THREE phase-1 axes (orient.mjs): the kit's solve() fixes
// U/D as the phase-1 axis, but a cube's shortest two-phase solution depends
// on the axis, so each cube is solved with U/D, F/B and R/L as the phase-1
// axis (a whole-cube rotation of the facelet string, solved, moves mapped
// back) and the shortest of the three is kept. On the practice set this beats
// the single-axis search by ~10,000 points at the same time, and by ~15,000–
// 38,000 on self-made random sets.
//
// The budget is deliberately small: the 29 November instance of this bounty
// rejected an entry like this one in the final phase for timeout, even though
// its 60,000,000-node budget ran in ~29 s on this machine — the grader's CPU
// is evidently slower. 6,000,000 nodes per axis (18,000,000 per cube) finds
// the same best solutions on the practice set as 10,000,000 per axis, in
// ~9.5 s locally for the whole set, leaving a wide margin under the
// 60-second wall.
//
// Local practice-set score with this budget: 677,154 (house baseline
// two-phase 1.0.0: 585,405; single-axis at the same wall: 667,388).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { AXES, reorient, mapMovesBack } from './orient.mjs';

/** Search nodes spent per cube per axis: a deterministic budget, not time. */
const NODES_PER_AXIS = 6_000_000;
/** The longest solution the search may return (the baseline's cap). */
const MAX_LENGTH = 22;

/** The shortest solution the search finds for one cube, as a move string. */
function solveCube(facelets: string): string {
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error('cube.txt names no cube');
  let best = null;
  for (const axis of AXES) {
    const rc = Cube.fromFacelets(reorient(facelets, axis));
    if (rc === null) continue;
    const { moves } = solve(rc, { maxLength: MAX_LENGTH, nodes: NODES_PER_AXIS, first: false });
    if (moves && (best === null || moves.length < best.length)) best = mapMovesBack(moves, axis);
  }
  if (best === null || !cube.clone().apply(best).isSolved()) {
    // Fallback (never triggered in testing): the baseline's first solution
    // on the unrotated cube, so the cube is still answered.
    const { moves } = solve(cube, { maxLength: MAX_LENGTH, first: true });
    if (moves) best = moves;
  }
  return (best ?? []).map(moveName).join(' ') + '\n';
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), solveCube(facelets));
}
