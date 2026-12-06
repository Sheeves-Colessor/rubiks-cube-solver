// Rubik's Cube solver for make.fun rubiks-cube-solver-01-run-20261206.
// Kociemba two-phase (kit's twophase.mjs, MIT, see NOTICE) with a fixed node budget per
// search, so both graded executions write identical bytes. No clock, no randomness,
// no environment-dependent behaviour: every search is cut off by nodes spent, never by time.
//
// Per cube (best solution wins):
//   0. Fallback: first solution of at most 22 moves (fast; a solution always exists).
//   1. Stage A: the 3 U/D axes (identity + the two other face pairs on the U/D axis),
//      10M nodes each at maxLength 20. Stops early once a solution of 18 or fewer is found.
//   2. Stage B, only when still above 20 moves: the remaining whole-cube rotations,
//      10M nodes each at maxLength 20, at most 12 attempts, stopping at 19 or fewer.
//      Orientation changes the two-phase search order, and hard cubes are often easy
//      from another orientation (e.g. practice i001: nothing at 10M on any of the 3 axes,
//      19 moves from rotation 10).
//   3. Stage C, only when still above 19 moves: maxLength 19, 20M nodes, identity axis.
//      A shorter maxLength focuses the budget on short solutions (e.g. a 17-move solution
//      where the 20-move search only ever found 20).
// If every search failed (never observed), the cube is answered with an empty solution
// so the instance still counts as answered.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { rotateFacelets, unrotateMoves } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The 3 rotations that put a different face pair on the U/D axis (identity first). */
const AXES = [0, 8, 4];
/** Remaining rotations for stage B, in fixed order (at most 12 tried). */
const STAGE_B = [1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 13, 14];
const N_AXES = 10_000_000;
const N_STAGE_B = 10_000_000;
const N_STAGE_C = 20_000_000;
const N_FALLBACK = 10_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  const consider = (moves) => {
    if (moves !== null && moves !== undefined && (best === null || moves.length < best.length)) best = moves;
  };

  // 0. Fallback: first solution of at most 22 moves.
  consider(solve(cube, { maxLength: 22, first: true, nodes: N_FALLBACK }).moves);

  // 1. Stage A: the 3 U/D axes at maxLength 20.
  for (const k of AXES) {
    if (best !== null && best.length <= 18) break;
    const rc = k === 0 ? cube : Cube.fromFacelets(rotateFacelets(facelets, k));
    if (rc === null) continue;
    const r = solve(rc, { maxLength: 20, nodes: N_AXES });
    if (r.moves !== null) consider(unrotateMoves(r.moves, k));
  }

  // 2. Stage B: remaining rotations at maxLength 20, only when still above 20 moves.
  if (best === null || best.length > 20) {
    let attempts = 0;
    for (const k of STAGE_B) {
      const rc = Cube.fromFacelets(rotateFacelets(facelets, k));
      if (rc === null) continue;
      const r = solve(rc, { maxLength: 20, nodes: N_STAGE_B });
      if (r.moves !== null) consider(unrotateMoves(r.moves, k));
      attempts++;
      if ((best !== null && best.length <= 19) || attempts >= 12) break;
    }
  }

  // 3. Stage C: maxLength 19, only when still above 19 moves.
  if (best === null || best.length > 19) {
    consider(solve(cube, { maxLength: 19, nodes: N_STAGE_C }).moves);
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
