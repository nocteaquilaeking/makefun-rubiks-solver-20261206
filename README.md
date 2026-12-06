# makefun-rubiks-solver-20261206

A Rubik's Cube solver for make.fun's
[Build the best Rubik's Cube solver, 6 December 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
bounty ($150, 50 places).

One program, `main.ts`, answers all 10 instances of a set in a single run
(`node main.ts`, Node 22): it reads `/input/<id>/cube.txt` and writes
`/output/<id>/solution.txt` for each cube. It uses Herbert Kociemba's two-phase
algorithm (the kit's MIT baseline, `cube.mjs` / `twophase.mjs` — see `NOTICE`),
but instead of stopping at the first solution of at most 22 moves, it keeps
searching for shorter solutions until a fixed node budget (20,000,000 nodes per
cube) is spent. The budget counts nodes, never the wall clock, so two runs write
identical bytes.

The budget is deliberately small: the 29 November instance of this bounty
rejected a 60,000,000-node version of this entry in the final phase for timeout,
so this entry keeps the whole set to ~10 s locally, far inside the 60-second
wall, while finding the same best solutions on the practice set.

Practice-set score: 667,388 (house baseline two-phase 1.0.0: 585,405).

## Run it locally on the practice set

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

(With the kit unpacked: replace `practice/input` with the kit's `practice/input` path.)

## Licence

MIT — see `LICENSE`. The two-phase code is derived from cubejs 1.3.2 (MIT);
see `NOTICE` for the upstream copyright lines.
