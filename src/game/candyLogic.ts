import type { CandyCell, CandyKind, CandySpecial, GridPos } from './types';

export const BOARD_SIZE = 8;

export const CANDY_KINDS: readonly CandyKind[] = [
  'ladoo',
  'jalebi',
  'barfi',
  'peda',
  'rasgulla',
  'choc_mithai',
] as const;

export const CANDY_LABELS: Record<CandyKind, string> = {
  ladoo: 'Motichoor Ladoo',
  jalebi: 'Saffron Jalebi',
  barfi: 'Pista Barfi',
  peda: 'Kesar Peda',
  rasgulla: 'Rose Rasgulla',
  choc_mithai: 'Cacao Mithai',
};

let nextCellId = 1;

export function makeCell(
  kind: CandyKind,
  special: CandySpecial = 'none'
): CandyCell {
  return { id: nextCellId++, kind, special };
}

export function cloneBoard(board: CandyCell[][]): CandyCell[][] {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

export function areAdjacent(a: GridPos, b: GridPos): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

function randomKind(rng: () => number): CandyKind {
  return CANDY_KINDS[Math.floor(rng() * CANDY_KINDS.length)];
}

export interface MatchRun {
  cells: GridPos[];
  kind: CandyKind;
  orientation: 'h' | 'v';
}

export function findRawRuns(board: CandyCell[][]): MatchRun[] {
  const runs: MatchRun[] = [];

  // Horizontal
  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const kind = board[r][c].kind;
      let end = c + 1;
      while (end < BOARD_SIZE && board[r][end].kind === kind) {
        end++;
      }
      if (end - c >= 3) {
        const cells: GridPos[] = [];
        for (let k = c; k < end; k++) {
          cells.push({ row: r, col: k });
        }
        runs.push({ cells, kind, orientation: 'h' });
      }
      c = end;
    }
  }

  // Vertical
  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const kind = board[r][c].kind;
      let end = r + 1;
      while (end < BOARD_SIZE && board[end][c].kind === kind) {
        end++;
      }
      if (end - r >= 3) {
        const cells: GridPos[] = [];
        for (let k = r; k < end; k++) {
          cells.push({ row: k, col: c });
        }
        runs.push({ cells, kind, orientation: 'v' });
      }
      r = end;
    }
  }

  return runs;
}

export interface MatchGroup {
  cells: GridPos[];
  kind: CandyKind;
  spawnSpecial: CandySpecial;
  spawnPos: GridPos;
}

export function findMatchGroups(
  board: CandyCell[][],
  preferredAnchor?: GridPos
): MatchGroup[] {
  const runs = findRawRuns(board);
  if (runs.length === 0) return [];

  const visited = new Array<boolean>(runs.length).fill(false);
  const groups: MatchGroup[] = [];

  const keyOf = (p: GridPos) => `${p.row},${p.col}`;

  for (let i = 0; i < runs.length; i++) {
    if (visited[i]) continue;
    visited[i] = true;
    const queue = [runs[i]];
    const mergedKeys = new Set<string>();
    const mergedCells: GridPos[] = [];
    let maxRunLen = runs[i].cells.length;
    let hasH = runs[i].orientation === 'h';
    let hasV = runs[i].orientation === 'v';
    const kind = runs[i].kind;

    for (const p of runs[i].cells) {
      const k = keyOf(p);
      if (!mergedKeys.has(k)) {
        mergedKeys.add(k);
        mergedCells.push(p);
      }
    }

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (let j = 0; j < runs.length; j++) {
        if (visited[j] || runs[j].kind !== kind) continue;
        const overlaps = runs[j].cells.some((p) => mergedKeys.has(keyOf(p)));
        if (overlaps) {
          visited[j] = true;
          queue.push(runs[j]);
          maxRunLen = Math.max(maxRunLen, runs[j].cells.length);
          if (runs[j].orientation === 'h') hasH = true;
          if (runs[j].orientation === 'v') hasV = true;
          for (const p of runs[j].cells) {
            const k = keyOf(p);
            if (!mergedKeys.has(k)) {
              mergedKeys.add(k);
              mergedCells.push(p);
            }
          }
        }
      }
    }

    let spawnSpecial: CandySpecial = 'none';
    if (maxRunLen >= 5 || (hasH && hasV)) {
      spawnSpecial = 'bomb';
    } else if (maxRunLen === 4) {
      spawnSpecial = hasH ? 'striped_v' : 'striped_h';
    }

    let spawnPos = mergedCells[Math.floor(mergedCells.length / 2)];
    if (
      preferredAnchor &&
      mergedCells.some(
        (p) => p.row === preferredAnchor.row && p.col === preferredAnchor.col
      )
    ) {
      spawnPos = preferredAnchor;
    }

    groups.push({ cells: mergedCells, kind, spawnSpecial, spawnPos });
  }

  return groups;
}

export function findHintMove(
  board: CandyCell[][]
): [GridPos, GridPos] | null {
  const dirs: GridPos[] = [
    { row: 0, col: 1 },
    { row: 1, col: 0 },
  ];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      for (const d of dirs) {
        const nr = r + d.row;
        const nc = c + d.col;
        if (nr >= BOARD_SIZE || nc >= BOARD_SIZE) continue;

        const a = board[r][c];
        const b = board[nr][nc];
        if (a.special === 'bomb' || b.special === 'bomb') {
          return [
            { row: r, col: c },
            { row: nr, col: nc },
          ];
        }
        if (a.kind === b.kind) continue;

        const test = cloneBoard(board);
        test[r][c] = b;
        test[nr][nc] = a;
        if (findRawRuns(test).length > 0) {
          return [
            { row: r, col: c },
            { row: nr, col: nc },
          ];
        }
      }
    }
  }

  return null;
}

export function createInitialBoard(rng: () => number = Math.random): CandyCell[][] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const board: CandyCell[][] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const row: CandyCell[] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        let kind = randomKind(rng);
        for (let tries = 0; tries < 12; tries++) {
          const leftMatch =
            c >= 2 && row[c - 1].kind === kind && row[c - 2].kind === kind;
          const upMatch =
            r >= 2 &&
            board[r - 1][c].kind === kind &&
            board[r - 2][c].kind === kind;
          if (!leftMatch && !upMatch) break;
          kind = randomKind(rng);
        }
        row.push(makeCell(kind));
      }
      board.push(row);
    }

    if (findHintMove(board) !== null) {
      return board;
    }
  }

  // Deterministic fallback guaranteed valid move
  const fallback: CandyCell[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: CandyCell[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      const kind = CANDY_KINDS[(r * 2 + c) % CANDY_KINDS.length];
      row.push(makeCell(kind));
    }
    fallback.push(row);
  }
  fallback[0][0] = makeCell('ladoo');
  fallback[0][1] = makeCell('ladoo');
  fallback[0][2] = makeCell('jalebi');
  fallback[0][3] = makeCell('ladoo');
  return fallback;
}

export function shuffleBoard(
  board: CandyCell[][],
  rng: () => number = Math.random
): CandyCell[][] {
  for (let attempt = 0; attempt < 30; attempt++) {
    const flat = board.flat().map((c) => ({ ...c }));
    for (let i = flat.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [flat[i], flat[j]] = [flat[j], flat[i]];
    }
    const next: CandyCell[][] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      next.push(flat.slice(r * BOARD_SIZE, (r + 1) * BOARD_SIZE));
    }
    if (findRawRuns(next).length === 0 && findHintMove(next) !== null) {
      return next;
    }
  }
  return createInitialBoard(rng);
}

function expandSpecialTriggers(
  board: CandyCell[][],
  initialClear: Set<string>
): Set<string> {
  const toClear = new Set<string>(initialClear);
  const queue = Array.from(initialClear);
  const processedSpecials = new Set<string>();

  const add = (r: number, c: number) => {
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
    const key = `${r},${c}`;
    if (!toClear.has(key)) {
      toClear.add(key);
      queue.push(key);
    }
  };

  while (queue.length > 0) {
    const key = queue.shift()!;
    if (processedSpecials.has(key)) continue;
    processedSpecials.add(key);

    const [rStr, cStr] = key.split(',');
    const r = Number(rStr);
    const c = Number(cStr);
    const cell = board[r][c];

    if (cell.special === 'striped_h') {
      for (let col = 0; col < BOARD_SIZE; col++) add(r, col);
    } else if (cell.special === 'striped_v') {
      for (let row = 0; row < BOARD_SIZE; row++) add(row, c);
    } else if (cell.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          add(r + dr, c + dc);
        }
      }
    }
  }

  return toClear;
}

export interface SwapResolution {
  valid: boolean;
  board: CandyCell[][];
  scoreDelta: number;
  cascades: number;
  clearedCount: number;
  shuffled: boolean;
}

export function resolveBoardSwap(
  board: CandyCell[][],
  posA: GridPos,
  posB: GridPos,
  rng: () => number = Math.random
): SwapResolution {
  if (!areAdjacent(posA, posB)) {
    return {
      valid: false,
      board,
      scoreDelta: 0,
      cascades: 0,
      clearedCount: 0,
      shuffled: false,
    };
  }

  const working = cloneBoard(board);
  const cellA = working[posA.row][posA.col];
  const cellB = working[posB.row][posB.col];
  working[posA.row][posA.col] = cellB;
  working[posB.row][posB.col] = cellA;

  const isBombSwap = cellA.special === 'bomb' || cellB.special === 'bomb';
  let groups = findMatchGroups(working, posB);

  if (!isBombSwap && groups.length === 0) {
    return {
      valid: false,
      board,
      scoreDelta: 0,
      cascades: 0,
      clearedCount: 0,
      shuffled: false,
    };
  }

  let totalScore = 0;
  let cascades = 0;
  let totalCleared = 0;

  // Handle direct bomb swap first if no standard match formed
  if (isBombSwap && groups.length === 0) {
    cascades = 1;
    const targetKind =
      cellA.special === 'bomb' ? cellB.kind : cellA.kind;
    const initialSet = new Set<string>([
      `${posA.row},${posA.col}`,
      `${posB.row},${posB.col}`,
    ]);
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (working[r][c].kind === targetKind) {
          initialSet.add(`${r},${c}`);
        }
      }
    }
    const expanded = expandSpecialTriggers(working, initialSet);
    totalCleared += expanded.size;
    totalScore += expanded.size * 25;
    applyGravityAndRefill(working, expanded, new Map(), rng);
    groups = findMatchGroups(working);
  }

  while (groups.length > 0) {
    cascades++;
    const initialSet = new Set<string>();
    const spawns = new Map<string, CandyCell>();

    for (const group of groups) {
      for (const p of group.cells) {
        initialSet.add(`${p.row},${p.col}`);
      }
      if (group.spawnSpecial !== 'none') {
        spawns.set(
          `${group.spawnPos.row},${group.spawnPos.col}`,
          makeCell(group.kind, group.spawnSpecial)
        );
      }
    }

    const expanded = expandSpecialTriggers(working, initialSet);
    for (const spawnKey of spawns.keys()) {
      expanded.delete(spawnKey);
    }

    const clearedThisStep = expanded.size + spawns.size;
    totalCleared += clearedThisStep;
    totalScore += clearedThisStep * 15 * cascades;

    applyGravityAndRefill(working, expanded, spawns, rng);
    groups = findMatchGroups(working);
  }

  let shuffled = false;
  let finalBoard = working;
  if (findHintMove(finalBoard) === null) {
    finalBoard = shuffleBoard(finalBoard, rng);
    shuffled = true;
  }

  return {
    valid: true,
    board: finalBoard,
    scoreDelta: totalScore,
    cascades,
    clearedCount: totalCleared,
    shuffled,
  };
}

function applyGravityAndRefill(
  board: CandyCell[][],
  clearedKeys: Set<string>,
  spawns: Map<string, CandyCell>,
  rng: () => number
): void {
  for (let c = 0; c < BOARD_SIZE; c++) {
    const survivors: CandyCell[] = [];
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const key = `${r},${c}`;
      const spawned = spawns.get(key);
      if (spawned) {
        survivors.push(spawned);
      } else if (!clearedKeys.has(key)) {
        survivors.push(board[r][c]);
      }
    }

    let writeRow = BOARD_SIZE - 1;
    for (const cell of survivors) {
      board[writeRow][c] = cell;
      writeRow--;
    }
    while (writeRow >= 0) {
      board[writeRow][c] = makeCell(randomKind(rng));
      writeRow--;
    }
  }
}
