import React, { useEffect, useState } from 'react';
import { Coins, Sparkles, Tv } from 'lucide-react';
import {
  COINS_PER_LEVEL,
  LEVEL_AD_DURATION_SECONDS,
  canClaimLevelCoin,
  getAdForLevel,
} from '../game/levelLogic.ts';
import type { LevelConfig } from '../game/types.ts';

interface LevelAdModalProps {
  levelConfig: LevelConfig;
  finalScore: number;
  saving: boolean;
  onClaimAndAdvance: () => void;
}

export const LevelAdModal: React.FC<LevelAdModalProps> = ({
  levelConfig,
  finalScore,
  saving,
  onClaimAndAdvance,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(LEVEL_AD_DURATION_SECONDS);
  const ad = getAdForLevel(levelConfig.level);

  useEffect(() => {
    setSecondsLeft(LEVEL_AD_DURATION_SECONDS);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [levelConfig.level]);

  const readyToClaim = canClaimLevelCoin(
    finalScore,
    levelConfig.targetScore,
    secondsLeft
  );
  const adProgressPct = Math.round(
    ((LEVEL_AD_DURATION_SECONDS - secondsLeft) / LEVEL_AD_DURATION_SECONDS) *
      100
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Level ${levelConfig.level} Complete Ad`}
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#1e1628] border border-[#3a2b4d] p-5 sm:p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              Level {levelConfig.level} Cleared
            </div>
            <h2 className="font-display text-2xl font-bold text-[#f7f3ee] mt-1">
              Score {finalScore} / {levelConfig.targetScore}
            </h2>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center gap-1.5 text-amber-300 font-mono font-bold text-sm shrink-0">
            <Coins className="w-4 h-4" />
            <span>+{COINS_PER_LEVEL} Coin</span>
          </div>
        </div>

        {/* Sponsored Ad Card */}
        <div className="rounded-2xl bg-[#140e1a] border border-[#322542] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#261c33] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#cfc6d8]">
              <Tv className="w-3.5 h-3.5 text-amber-400" />
              Sponsored Ad
            </span>
            <span
              data-testid="ad-countdown"
              className="font-mono font-bold tabular-nums text-amber-400"
            >
              {secondsLeft > 0 ? `${secondsLeft}s remaining` : 'Ad Complete'}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <div
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: ad.accentHex }}
            >
              {ad.sponsor}
            </div>
            <div className="font-display text-lg font-bold text-[#f7f3ee]">
              {ad.headline}
            </div>
            <p className="text-xs sm:text-sm text-[#b7adc2] leading-relaxed">
              {ad.tagline}
            </p>
            <div className="pt-1">
              <div className="h-1.5 w-full rounded-full bg-[#261c33] overflow-hidden">
                <div
                  className="h-full transition-transform duration-300 origin-left"
                  style={{
                    backgroundColor: ad.accentHex,
                    transform: `scaleX(${adProgressPct / 100})`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="claim-level-coin"
          disabled={!readyToClaim || saving}
          onClick={onClaimAndAdvance}
          className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
            readyToClaim && !saving
              ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#140e1a] cursor-pointer'
              : 'bg-[#2a1f38] text-[#9d91aa] cursor-not-allowed'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>
            {saving
              ? 'Saving Coin Online...'
              : readyToClaim
                ? `Claim +1 Coin & Play Level ${levelConfig.level + 1}`
                : `Watch Ad (${secondsLeft}s) to Claim +1 Coin`}
          </span>
        </button>
      </div>
    </div>
  );
};
