import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Coins,
  Lightbulb,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOARD_SIZE,
  CANDY_LABELS,
  areAdjacent,
  createInitialBoard,
  findHintMove,
  resolveBoardSwap,
  shuffleBoard,
} from '../game/candyLogic.ts';
import type { CandyCell, GridPos, LevelConfig } from '../game/types.ts';
import { coinsToNpr } from '../game/walletLogic.ts';
import { soundFX } from '../utils/sound.ts';
import { CandyPiece } from './CandyPiece.tsx';

interface GameBoardProps {
  levelConfig: LevelConfig;
  coins: number;
  isPaused: boolean;
  isAdOpen: boolean;
  isFailedOpen: boolean;
  onTogglePause: () => void;
  onLevelComplete: (finalScore: number) => void;
  onLevelFailed: (finalScore: number) => void;
  onRetryLevel: () => void;
  onOpenWithdraw: () => void;
  onExitToMenu: () => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  levelConfig,
  coins,
  isPaused,
  isAdOpen,
  isFailedOpen,
  onTogglePause,
  onLevelComplete,
  onLevelFailed,
  onRetryLevel,
  onOpenWithdraw,
  onExitToMenu,
}) => {
  const [board, setBoard] = useState<CandyCell[][]>(() => createInitialBoard());
  const [selected, setSelected] = useState<GridPos | null>(null);
  const [hintPair, setHintPair] = useState<[GridPos, GridPos] | null>(null);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(levelConfig.maxMoves);
  const [lastComboText, setLastComboText] = useState<string>('');
  const [muted, setMuted] = useState(soundFX.isMuted());
  const [roundDone, setRoundDone] = useState(false);

  const dragStartRef = useRef<{ pos: GridPos; x: number; y: number } | null>(
    null
  );

  const modalBlocking = isPaused || isAdOpen || isFailedOpen;

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    soundFX.setMuted(next);
    setMuted(next);
  }, [muted]);

  const handleHint = useCallback(() => {
    if (modalBlocking || roundDone) return;
    const hint = findHintMove(board);
    setHintPair(hint);
    if (hint) soundFX.select();
  }, [board, modalBlocking, roundDone]);

  const handleShuffle = useCallback(() => {
    if (modalBlocking || roundDone) return;
    setBoard((prev) => shuffleBoard(prev));
    setSelected(null);
    setHintPair(null);
    soundFX.swap();
  }, [modalBlocking, roundDone]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isAdOpen || isFailedOpen) return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onTogglePause();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleHint();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleShuffle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleHint,
    handleShuffle,
    handleToggleMute,
    isAdOpen,
    isFailedOpen,
    onTogglePause,
  ]);

  const attemptSwap = useCallback(
    (posA: GridPos, posB: GridPos) => {
      if (modalBlocking || roundDone || movesLeft <= 0) return;
      const resolution = resolveBoardSwap(board, posA, posB);

      if (!resolution.valid) {
        soundFX.invalid();
        setSelected(null);
        return;
      }

      soundFX.match(resolution.cascades);
      const nextScore = score + resolution.scoreDelta;
      const nextMoves = movesLeft - 1;

      setBoard(resolution.board);
      setScore(nextScore);
      setMovesLeft(nextMoves);
      setSelected(null);
      setHintPair(null);

      if (resolution.cascades >= 2) {
        setLastComboText(
          `${resolution.cascades}x Cascade +${resolution.scoreDelta}`
        );
      } else {
        setLastComboText(`+${resolution.scoreDelta} pts`);
      }

      if (nextScore >= levelConfig.targetScore) {
        setRoundDone(true);
        soundFX.victory();
        onLevelComplete(nextScore);
      } else if (nextMoves <= 0) {
        setRoundDone(true);
        onLevelFailed(nextScore);
      }
    },
    [
      board,
      levelConfig.targetScore,
      modalBlocking,
      movesLeft,
      onLevelComplete,
      onLevelFailed,
      roundDone,
      score,
    ]
  );

  const handleCellClick = (pos: GridPos) => {
    if (modalBlocking || roundDone || movesLeft <= 0) return;
    if (!selected) {
      soundFX.select();
      setSelected(pos);
      return;
    }
    if (selected.row === pos.row && selected.col === pos.col) {
      setSelected(null);
      return;
    }
    if (areAdjacent(selected, pos)) {
      attemptSwap(selected, pos);
    } else {
      soundFX.select();
      setSelected(pos);
    }
  };

  const handlePointerDown = (
    pos: GridPos,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (modalBlocking || roundDone || movesLeft <= 0) return;
    dragStartRef.current = { pos, x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 22) return;

    let target: GridPos;
    if (Math.abs(dx) > Math.abs(dy)) {
      target = {
        row: start.pos.row,
        col: start.pos.col + (dx > 0 ? 1 : -1),
      };
    } else {
      target = {
        row: start.pos.row + (dy > 0 ? 1 : -1),
        col: start.pos.col,
      };
    }

    if (
      target.row >= 0 &&
      target.row < BOARD_SIZE &&
      target.col >= 0 &&
      target.col < BOARD_SIZE
    ) {
      attemptSwap(start.pos, target);
    }
  };

  const progressPct = Math.min(
    100,
    Math.round((score / levelConfig.targetScore) * 100)
  );

  const isHintCell = (r: number, c: number) =>
    hintPair !== null &&
    ((hintPair[0].row === r && hintPair[0].col === c) ||
      (hintPair[1].row === r && hintPair[1].col === c));

  return (
    <div className="min-h-screen w-full bg-[#140e1a] text-[#f7f3ee] flex flex-col items-center justify-center px-3 py-4 sm:px-6 sm:py-6">
      {/* Compact Perimeter HUD Dock */}
      <div className="w-full max-w-[540px] mb-3 rounded-2xl bg-[#1e1628] border border-[#322542] px-4 py-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-display font-bold text-sm text-amber-400 whitespace-nowrap">
              Level {levelConfig.level}
            </span>
            <span className="truncate font-medium text-[#cfc6d8]">
              {levelConfig.title}
            </span>
            <span className="tabular-nums text-emerald-400 font-semibold whitespace-nowrap">
              +1 Coin Goal
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Hint"
              title="Hint (H)"
              onClick={(e) => {
                e.currentTarget.blur();
                handleHint();
              }}
              className="w-9 h-9 rounded-lg bg-[#281d36] hover:bg-[#352747] flex items-center justify-center text-amber-300 transition-colors cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Shuffle Board"
              title="Shuffle (R)"
              onClick={(e) => {
                e.currentTarget.blur();
                handleShuffle();
              }}
              className="w-9 h-9 rounded-lg bg-[#281d36] hover:bg-[#352747] flex items-center justify-center text-[#cfc6d8] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              title="Toggle Sound (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              className="w-9 h-9 rounded-lg bg-[#281d36] hover:bg-[#352747] flex items-center justify-center text-[#cfc6d8] transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game"
              title="Pause (P / Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="w-9 h-9 rounded-lg bg-[#281d36] hover:bg-[#352747] flex items-center justify-center text-[#f7f3ee] transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero numeric readouts */}
        <div className="grid grid-cols-3 gap-3 items-end">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#9d91aa]">
              Score Target
            </div>
            <div className="font-mono font-bold text-lg sm:text-xl tabular-nums text-[#f7f3ee]">
              {score}{' '}
              <span className="text-xs font-normal text-[#9d91aa]">
                / {levelConfig.targetScore}
              </span>
            </div>
          </div>

          <div className="text-center">
            <div className="text-[11px] uppercase tracking-wider text-[#9d91aa]">
              Moves Left
            </div>
            <div
              className={`font-mono font-bold text-xl sm:text-2xl tabular-nums ${
                movesLeft <= 4 ? 'text-rose-400' : 'text-amber-400'
              }`}
            >
              {movesLeft}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-[#9d91aa]">
              Online Wallet
            </div>
            <div
              data-testid="hud-coins"
              className="font-mono font-bold text-lg tabular-nums text-amber-400 inline-flex items-center justify-end gap-1"
            >
              <Coins className="w-4 h-4" />
              <span>{coins}</span>
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-[#140e1a] overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#9d91aa] tabular-nums">
            <span>
              {lastComboText ||
                `Reach ${levelConfig.targetScore} to watch ad & earn +1 Coin`}
            </span>
            <span>{progressPct}%</span>
          </div>
        </div>
      </div>

      {/* 8x8 Match-3 Board */}
      <div
        data-testid="candy-board"
        className="w-full max-w-[540px] aspect-square p-2 sm:p-3 rounded-2xl bg-[#1e1628] border border-[#322542] shadow-2xl touch-none"
      >
        <div className="grid grid-cols-8 grid-rows-8 gap-1 sm:gap-1.5 w-full h-full">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isSelected =
                selected?.row === r && selected?.col === c;
              const hinted = isHintCell(r, c);
              return (
                <button
                  key={cell.id}
                  type="button"
                  data-testid={`cell-${r}-${c}`}
                  aria-label={`${CANDY_LABELS[cell.kind]} row ${r + 1} col ${c + 1}`}
                  onPointerDown={(e) => handlePointerDown({ row: r, col: c }, e)}
                  onPointerUp={handlePointerUp}
                  onClick={() => handleCellClick({ row: r, col: c })}
                  className={`relative w-full h-full min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] rounded-lg sm:rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isSelected
                      ? 'bg-[#3d2b54] ring-2 ring-amber-400 z-10'
                      : hinted
                        ? 'bg-[#332447] ring-2 ring-emerald-400'
                        : 'bg-[#261c33] hover:bg-[#2f233f]'
                  }`}
                >
                  <div
                    className={`pointer-events-none flex items-center justify-center ${
                      hinted ? 'animate-candy-hint' : 'animate-candy-pop'
                    }`}
                  >
                    <CandyPiece
                      kind={cell.kind}
                      special={cell.special}
                      sizeClass="w-7 h-7 sm:w-10 sm:h-10"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Pause Modal */}
      {isPaused && !isAdOpen && !isFailedOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#1e1628] border border-[#3a2b4d] p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#f7f3ee]">
                Level {levelConfig.level} Paused
              </h2>
              <p className="text-sm text-[#b7adc2] mt-1">
                {levelConfig.title} ({movesLeft} moves left)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[#140e1a] p-3">
                <div className="text-xs text-[#9d91aa]">Current Score</div>
                <div className="font-mono font-bold text-lg tabular-nums text-amber-400">
                  {score} / {levelConfig.targetScore}
                </div>
              </div>
              <div className="rounded-xl bg-[#140e1a] p-3">
                <div className="text-xs text-[#9d91aa]">Wallet Coins</div>
                <div className="font-mono font-bold text-base tabular-nums text-[#f7f3ee]">
                  {coins} Coins (NPR {coinsToNpr(coins)})
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#140e1a] font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Resume Level
              </button>

              <button
                type="button"
                onClick={onOpenWithdraw}
                className="w-full py-2.5 px-4 rounded-xl bg-[#261c33] hover:bg-[#342646] border border-[#3a2b4d] text-[#f7f3ee] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowDownToLine className="w-4 h-4 text-amber-400" />
                Withdraw Coins (eSewa)
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full py-2.5 px-4 rounded-xl border border-[#3a2b4d] hover:bg-[#281d36] text-[#cfc6d8] font-medium cursor-pointer"
              >
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Out of Moves Retry Modal */}
      {isFailedOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Out of Moves"
          className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#1e1628] border border-[#3a2b4d] p-6 space-y-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Out of Moves
              </div>
              <h2 className="font-display text-2xl font-bold text-[#f7f3ee] mt-1">
                Level {levelConfig.level} Incomplete
              </h2>
              <p className="text-sm text-[#b7adc2] mt-1">
                Scored {score} of {levelConfig.targetScore} required points.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRetryLevel}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#140e1a] font-bold cursor-pointer"
              >
                Retry Level {levelConfig.level}
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full py-2.5 px-4 rounded-xl border border-[#3a2b4d] hover:bg-[#281d36] text-[#cfc6d8] font-medium cursor-pointer"
              >
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
