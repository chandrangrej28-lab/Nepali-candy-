import type { LevelConfig, TransactionRecord, WalletState } from './types.ts';

export const COINS_PER_LEVEL = 1;
export const LEVEL_AD_DURATION_SECONDS = 5;

const LEVEL_THEMES = [
  'Kathmandu Sweet Stall',
  'Patan Durbar Mela',
  'Pokhara Phewa Fair',
  'Bhaktapur Juju Feast',
  'Lumbini Lotus Festival',
  'Illam Tea Garden',
  'Janakpur Mithai Utsav',
  'Everest Base Treat',
] as const;

export interface SponsorAd {
  id: string;
  sponsor: string;
  headline: string;
  tagline: string;
  ctaLabel: string;
  accentHex: string;
}

export const LEVEL_SPONSOR_ADS: readonly SponsorAd[] = [
  {
    id: 'ad-esewa-boost',
    sponsor: 'eSewa Payout Partner',
    headline: 'Daily eSewa Coin Withdrawals',
    tagline: 'Earn 1 Coin every level and withdraw straight to your eSewa wallet once daily.',
    ctaLabel: 'Nepali Candy Rewards',
    accentHex: '#10B981',
  },
  {
    id: 'ad-himalaya-sweets',
    sponsor: 'Himalayan Mithai Co.',
    headline: 'Fresh Ladoo, Jalebi & Kaju Barfi',
    tagline: 'Celebrate every sweet cascade across unlimited festive levels.',
    ctaLabel: 'Sweet Festival Bonus',
    accentHex: '#F59E0B',
  },
  {
    id: 'ad-everest-pass',
    sponsor: 'Everest Arcade Pass',
    headline: '1 Coin Awarded Every Single Level',
    tagline: 'Keep climbing infinitely — every completed level unlocks another coin.',
    ctaLabel: 'Unlimited Play',
    accentHex: '#EC4899',
  },
];

export function getLevelConfig(rawLevel: number): LevelConfig {
  const level = Math.max(1, Math.floor(Number.isFinite(rawLevel) ? rawLevel : 1));
  const theme = LEVEL_THEMES[(level - 1) % LEVEL_THEMES.length];

  const targetScore =
    240 + (level - 1) * 90 + Math.floor(Math.sqrt(level - 1) * 35);
  const maxMoves = Math.min(36, 18 + Math.floor((level - 1) / 3));

  return {
    level,
    title: theme,
    targetScore,
    maxMoves,
    coinReward: COINS_PER_LEVEL,
  };
}

export function getAdForLevel(level: number): SponsorAd {
  const safeLevel = Math.max(1, Math.floor(level));
  return LEVEL_SPONSOR_ADS[(safeLevel - 1) % LEVEL_SPONSOR_ADS.length];
}

export function canClaimLevelCoin(
  score: number,
  targetScore: number,
  adSecondsRemaining: number
): boolean {
  return score >= targetScore && adSecondsRemaining <= 0;
}

export function applyLevelWinToWallet(
  state: WalletState,
  levelConfig: LevelConfig,
  finalScore: number,
  nowMs: number = Date.now()
): WalletState {
  if (finalScore < levelConfig.targetScore) {
    throw new Error('Target score not reached for level completion');
  }

  const tx: TransactionRecord = {
    id: `LVL-${levelConfig.level}-${nowMs.toString(36).toUpperCase()}`,
    type: 'LEVEL_REWARD',
    amount: COINS_PER_LEVEL,
    method: 'Level',
    detail: `Level ${levelConfig.level} (${finalScore} pts)`,
    timestamp: nowMs,
    status: 'CREDITED',
  };

  return {
    ...state,
    coins: state.coins + COINS_PER_LEVEL,
    currentLevel: state.currentLevel + 1,
    levelsCompleted: state.levelsCompleted + 1,
    bestScore: Math.max(state.bestScore, finalScore),
    transactions: [tx, ...state.transactions].slice(0, 30),
  };
}
