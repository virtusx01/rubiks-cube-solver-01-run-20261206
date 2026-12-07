# Rubik's Cube Solver

This Node 22 program reads each `cube.txt` under `/input/<instance>/` and writes
a solution to `/output/<instance>/solution.txt`. It uses a deterministic
two-phase search, then spends a fixed node budget looking for a shorter answer.

Run the practice set from the kit with:

```powershell
node cli/makefun.mjs grade-local --kit . --bot C:\path\to\rubiks-cube-solver-01-run-20261206 --driver process
```

`cube.mjs` and `twophase.mjs` are based on the bounty's MIT-licensed reference
solver; the required attribution is in `NOTICE`.
