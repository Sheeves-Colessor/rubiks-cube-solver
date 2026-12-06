# Rubik's Cube solver — make.fun rubiks-cube-solver-01-run-20261206

A Node 22 (stdlib only) program that solves 10 scrambled 3×3 cubes in one run.
`node main.ts` reads `/input/<id>/cube.txt` (or `$MAKEFUN_INPUT_DIR`) and writes
`/output/<id>/solution.txt` (or `$MAKEFUN_OUTPUT_DIR`).

## Method

Kociemba two-phase search (`twophase.mjs`, the kit's solver, MIT — see `NOTICE`),
run under fixed **node budgets** (never the wall clock), so the two graded executions
are byte-identical. Per cube it keeps the shortest of:

0. first solution ≤ 22 moves (fallback, always exists);
1. the 3 U/D axes × 10M nodes at maxLength 20 (orientation changes the search order);
2. if still > 20 moves: up to 12 further whole-cube rotations × 10M nodes at maxLength 20;
3. if still > 19 moves: maxLength 19 × 20M nodes (a shorter cap focuses the budget on
   short solutions).

Whole-cube rotations (`rotate.mjs`, 24 rotations as 3-D signed permutation matrices
over the 54-facelet string, with colour relabelling) are the main win over the house
baseline: hard cubes that need 50–200M nodes from one orientation often solve in
≤ 20 moves from another in 10M.

## Local results (1 CPU, `taskset -c 0`)

| set | score / 1,000,000 | mean solution length | wall time |
| --- | --- | --- | --- |
| practice (kit) | 697,332 | 19.2 | ~20 s |
| fresh 30-cube set (kit generator) | ~698,100 | 18.9 | ~19 s per 10 |

House baseline (two-phase 1.0.0, first ≤ 22-move solution): 585,405 on practice.

## Files

- `main.ts` — entry point (above).
- `cube.mjs`, `twophase.mjs` — the kit's solver (MIT, `NOTICE`).
- `rotate.mjs` — whole-cube rotations of the facelet string.
- `LICENSE` (MIT), `NOTICE` (upstream attribution).
