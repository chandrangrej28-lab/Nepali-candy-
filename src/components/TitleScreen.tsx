import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, Coins, LogOut, Trophy } from 'lucide-react';
import { CANDY_KINDS } from '../game/candyLogic.ts';
import type { CandyKind, WalletState } from '../game/types.ts';
import { coinsToNpr } from '../game/walletLogic.ts';
import { CandyPiece } from './CandyPiece.tsx';

interface TitleScreenProps {
  authReady: boolean;
  isSignedIn: boolean;
  authBusy: boolean;
  authError: string | null;
  displayName: string;
  photoURL: string;
  wallet: WalletState;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onStartPlay: () => void;
  onOpenWithdraw: () => void;
}

const SHOWCASE_GRID: CandyKind[][] = [
  ['ladoo', 'barfi', 'jalebi', 'rasgulla', 'peda'],
  ['choc_mithai', 'ladoo', 'peda', 'barfi', 'jalebi'],
  ['rasgulla', 'jalebi', 'choc_mithai', 'ladoo', 'barfi'],
  ['peda', 'rasgulla', 'barfi', 'jalebi', 'choc_mithai'],
  ['barfi', 'choc_mithai', 'ladoo', 'peda', 'rasgulla'],
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  authReady,
  isSignedIn,
  authBusy,
  authError,
  displayName,
  photoURL,
  wallet,
  onGoogleSignIn,
  onGoogleSignOut,
  onStartPlay,
  onOpenWithdraw,
}) => {
  const [activeTile, setActiveTile] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isSignedIn) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSignedIn, onStartPlay]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#140e1a] text-[#f7f3ee] flex flex-col justify-between px-6 py-8 md:px-14 md:py-10">
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-64 opacity-25"
        aria-hidden="true"
      >
        <path
          d="M0 420 L0 290 L190 190 L340 270 L530 130 L740 265 L950 155 L1160 250 L1320 175 L1440 245 L1440 420 Z"
          fill="#261b33"
        />
        <path
          d="M0 420 L0 335 L250 250 L440 315 L690 210 L880 305 L1110 225 L1440 310 L1440 420 Z"
          fill="#1c1426"
        />
      </svg>

      {isSignedIn && (
        <header className="relative z-10 mx-auto w-full max-w-6xl flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex items-center gap-3">
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full border border-amber-400/50 object-cover"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#2a1f38] border border-amber-400/50 flex items-center justify-center font-bold text-amber-400 text-sm">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#f7f3ee] truncate max-w-[180px]">
                {displayName}
              </div>
              <div className="text-xs text-[#9d91aa] tabular-nums">
                Level {wallet.currentLevel} | {wallet.levelsCompleted} Cleared
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-[#1e1628] border border-[#322542] flex items-center gap-1.5 text-sm font-mono font-bold tabular-nums text-amber-400">
              <Coins className="w-4 h-4" />
              <span>
                {wallet.coins} Coins (NPR {coinsToNpr(wallet.coins)})
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenWithdraw}
              className="px-3 py-1.5 rounded-xl bg-[#261c33] hover:bg-[#342646] border border-[#3d2d52] text-[#f7f3ee] text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowDownToLine className="w-4 h-4 text-amber-400" />
              Withdraw
            </button>
            <button
              type="button"
              onClick={onGoogleSignOut}
              aria-label="Sign Out"
              title="Sign Out"
              className="px-2.5 py-1.5 rounded-xl bg-[#1e1628] hover:bg-[#2c203b] border border-[#322542] text-[#cfc6d8] text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>
      )}

      <div className="relative z-10 mx-auto my-auto w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col items-start">
          <svg
            viewBox="0 0 420 130"
            className="w-full max-w-[390px] h-auto mb-5"
            role="img"
            aria-label="Nepali Candy"
          >
            <g>
              <polygon
                points="34,14 58,52 10,52"
                fill="#E11D48"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <polygon
                points="34,36 62,76 6,76"
                fill="#9F1239"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="34" cy="56" r="10" fill="#F59E0B" />
              <circle cx="34" cy="56" r="4.5" fill="#FEF3C7" />
            </g>
            <text
              x="82"
              y="56"
              fill="#F7F3EE"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="-1"
            >
              Nepali Candy
            </text>
            <text
              x="84"
              y="88"
              fill="#F59E0B"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="16"
              letterSpacing="1.5"
            >
              UNLIMITED MITHAI LEVELS
            </text>
            <line
              x1="84"
              y1="104"
              x2="264"
              y2="104"
              stroke="#3F2E52"
              strokeWidth="2"
            />
          </svg>

          <p className="max-w-md text-base leading-relaxed text-[#cfc6d8] mb-7">
            Sign up with Google and match Himalayan sweets across unlimited levels.
            Complete each level, watch the level-end ad, earn 1 Coin per level,
            and withdraw directly to your eSewa wallet.
          </p>

          {!authReady ? (
            <div className="px-6 py-3.5 rounded-xl bg-[#1e1628] border border-[#322542] text-sm text-[#cfc6d8]">
              Connecting to Nepali Candy Online...
            </div>
          ) : isSignedIn ? (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-start="true"
                onClick={onStartPlay}
                className="px-7 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] active:scale-[0.98] text-[#140e1a] font-bold text-base tracking-tight transition-transform duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Play Level {wallet.currentLevel}
              </button>

              <div className="flex items-center gap-2 text-sm text-[#b7adc2] tabular-nums">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Best Score {wallet.bestScore}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 w-full max-w-sm">
              <button
                type="button"
                data-google-signin="true"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-[#f5f3ef] active:scale-[0.98] disabled:opacity-60 text-[#140e1a] font-bold text-base tracking-tight flex items-center justify-center gap-3 transition-transform duration-150 cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.49 14.97 0 12 0 7.39 0 3.39 2.66 1.42 6.55l3.66 2.84C5.95 6.82 8.73 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.93 3.72-8.69z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.08 14.61c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L1.42 7.59C.52 9.39 0 11.41 0 13.52s.52 4.13 1.42 5.93l3.66-2.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.27 0-6.05-2.2-7.04-5.17l-3.66 2.84C3.39 21.34 7.39 24 12 24z"
                  />
                </svg>
                <span>{authBusy ? 'Signing In...' : 'Sign Up / Sign In with Google'}</span>
              </button>

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  {authError}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#1e1628] border border-[#322542] shadow-2xl">
            <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
              {SHOWCASE_GRID.map((row, r) =>
                row.map((kind, c) => {
                  const key = `${r}-${c}`;
                  const isActive = activeTile === key;
                  const special =
                    r === 2 && c === 2
                      ? 'bomb'
                      : r === 1 && c === 1
                        ? 'striped_h'
                        : 'none';
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`Showcase ${CANDY_KINDS[(r + c) % CANDY_KINDS.length]}`}
                      onMouseEnter={() => setActiveTile(key)}
                      onMouseLeave={() => setActiveTile(null)}
                      onClick={() => setActiveTile(isActive ? null : key)}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center transition-transform duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-[#362749] scale-110 ring-2 ring-amber-400/80'
                          : 'bg-[#261c33] hover:bg-[#312442]'
                      }`}
                    >
                      <CandyPiece
                        kind={kind}
                        special={special}
                        sizeClass="w-9 h-9 sm:w-11 sm:h-11"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 mx-auto w-full max-w-6xl pt-4 flex items-center justify-between text-xs sm:text-sm text-[#9d91aa]">
        <span>Google Online Save | +1 Coin Per Level</span>
        <span className="hidden sm:inline tabular-nums">100 Coins = NPR 20 (eSewa Withdraw)</span>
      </footer>
    </main>
  );
};
