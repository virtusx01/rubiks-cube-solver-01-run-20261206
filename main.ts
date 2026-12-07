import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SEARCH_NODES_PER_CUBE = 50_000_000;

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

function inverseCube(cube) {
  const inverse = cube.clone();
  for (let i = 0; i < 8; i++) {
    const piece = cube.cp[i];
    inverse.cp[piece] = i;
    inverse.co[piece] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const piece = cube.ep[i];
    inverse.ep[piece] = i;
    inverse.eo[piece] = cube.eo[i];
  }
  return inverse;
}

function inverseMoves(moves) {
  return moves.slice().reverse().map((move) => Math.floor(move / 3) * 3 + 2 - move % 3);
}

initTables();

for (const id of readdirSync(INPUT).sort()) {
  const facelets = readFileSync(join(INPUT, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  const initial = solve(cube, { maxLength: 22, first: true });
  if (initial.moves === null) throw new Error(`${id}: no solution within 22 moves`);

  let best = initial.moves;
  if (best.length > 0) {
    for (const [state, reversed] of [[cube, false], [inverseCube(cube), true]]) {
      const improved = solve(state, {
        maxLength: best.length - 1,
        nodes: SEARCH_NODES_PER_CUBE / 2,
      });
      if (improved.moves !== null) {
        const candidate = reversed ? inverseMoves(improved.moves) : improved.moves;
        if (candidate.length < best.length) best = candidate;
      }
    }
  }
  const moves = simplify(best);
  if (!cube.clone().apply(moves).isSolved()) throw new Error(`${id}: solution failed verification`);

  const directory = join(OUTPUT, id);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'solution.txt'), `${moves.map(moveName).join(' ')}\n`);
}
