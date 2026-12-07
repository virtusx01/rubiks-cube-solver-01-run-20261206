import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SEARCH_NODES_PER_CUBE = 10_000_000;

function simplify(moves) {
  let sequence = moves;
  for (;;) {
    let reordered = false;
    for (let i = 0; i < sequence.length - 1; i++) {
      const a = Math.floor(sequence[i] / 3);
      const b = Math.floor(sequence[i + 1] / 3);
      if (a !== b && a % 3 === b % 3 && a > b) {
        [sequence[i], sequence[i + 1]] = [sequence[i + 1], sequence[i]];
        reordered = true;
      }
    }

    const reduced = [];
    for (const move of sequence) {
      const previous = reduced[reduced.length - 1];
      if (previous === undefined || Math.floor(previous / 3) !== Math.floor(move / 3)) {
        reduced.push(move);
        continue;
      }
      const turns = (previous % 3 + 1 + move % 3 + 1) % 4;
      reduced.pop();
      if (turns !== 0) reduced.push(Math.floor(move / 3) * 3 + turns - 1);
    }
    if (!reordered && reduced.length === sequence.length) return reduced;
    sequence = reduced;
  }
}

initTables();

for (const id of readdirSync(INPUT).sort()) {
  const facelets = readFileSync(join(INPUT, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  const initial = solve(cube, { maxLength: 22, first: true });
  if (initial.moves === null) throw new Error(`${id}: no solution within 22 moves`);

  const improved = initial.moves.length > 0
    ? solve(cube, { maxLength: initial.moves.length - 1, nodes: SEARCH_NODES_PER_CUBE })
    : initial;
  const moves = simplify(improved.moves ?? initial.moves);
  if (!cube.clone().apply(moves).isSolved()) throw new Error(`${id}: solution failed verification`);

  const directory = join(OUTPUT, id);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'solution.txt'), `${moves.map(moveName).join(' ')}\n`);
}
