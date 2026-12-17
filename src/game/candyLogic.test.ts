import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_SIZE,
  areAdjacent,
  createInitialBoard,
  findHintMove,
  findMatchGroups,
  findRawRuns,
  makeCell,
  resolveBoardSwap,
} from './candyLogic';
import type { CandyCell, CandyKind } from './types';

function boardFromPattern(rows: string[]): CandyCell[][] {
  const map: Record<string, CandyKind> = {
    L: 'ladoo',
    J: 'jalebi',
    B: 'barfi',
    P: 'peda',
    R: 'rasgulla',
    C: 'choc_mithai',
  };
  return rows.map((line) =>
    line.split('').map((ch) => makeCell(map[ch] ?? 'ladoo'))
  );
}

test('createInitialBoard produces an 8x8 board with zero initial matches and at least one valid move', () => {
  const board = createInitialBoard();
  assert.equal(board.length, BOARD_SIZE);
  for (const row of board) {
    assert.equal(row.length, BOARD_SIZE);
  }
  assert.equal(findRawRuns(board).length, 0);
  assert.notEqual(findHintMove(board), null);
});

test('areAdjacent checks Manhattan distance of 1', () => {
  assert.equal(areAdjacent({ row: 0, col: 0 }, { row: 0, col: 1 }), true);
  assert.equal(areAdjacent({ row: 2, col: 3 }, { row: 3, col: 3 }), true);
  assert.equal(areAdjacent({ row: 0, col: 0 }, { row: 1, col: 1 }), false);
  assert.equal(areAdjacent({ row: 0, col: 0 }, { row: 0, col: 0 }), false);
});

test('resolveBoardSwap rejects non-matching swap and accepts valid match-3 swap', () => {
  const board = boardFromPattern([
    'LJLJLJLJ',
    'BPRCBPRC',
    'LLJPRBCP',
    'PRCBPRCB',
    'JBLPRCBJ',
    'PRCBPRCB',
    'BPRCBPRC',
    'JLBPRCBJ',
  ]);

  const invalid = resolveBoardSwap(
    board,
    { row: 0, col: 0 },
    { row: 0, col: 1 }
  );
  assert.equal(invalid.valid, false);
  assert.equal(invalid.scoreDelta, 0);

  // Swap (2,2) 'J' with (3,2)? Wait: row 2 is L L J ... and row 1 col 2 is R.
  // Let's place 'L' at (3,2) so swapping (2,2) and (3,2) makes L L L on row 2
  board[3][2] = makeCell('ladoo');
  const valid = resolveBoardSwap(
    board,
    { row: 2, col: 2 },
    { row: 3, col: 2 }
  );
  assert.equal(valid.valid, true);
  assert.ok(valid.scoreDelta >= 45);
  assert.ok(valid.clearedCount >= 3);
  assert.ok(valid.cascades >= 1);
  assert.equal(findRawRuns(valid.board).length, 0);
});

test('4-in-a-row match spawns a striped special candy', () => {
  const board = boardFromPattern([
    'LLJLPRCB',
    'BPRCBPRC',
    'JPRCBPRC',
    'PRCBPRCB',
    'BPRCBPRC',
    'JPRCBPRC',
    'PRCBPRCB',
    'BPRCBPRC',
  ]);
  // Put L at (0,3) -> wait row 0 is L L J L -> swapping (0,2) with (1,2) puts L at (0,2) making L L L L
  board[1][2] = makeCell('ladoo');
  const swapped = board.map((r) => r.map((c) => ({ ...c })));
  const tmp = swapped[0][2];
  swapped[0][2] = swapped[1][2];
  swapped[1][2] = tmp;

  const groups = findMatchGroups(swapped, { row: 0, col: 2 });
  assert.equal(groups.length, 1);
  assert.equal(groups[0].cells.length, 4);
  assert.equal(groups[0].spawnSpecial, 'striped_v');
});
