export type GameScreenState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_AD'
  | 'LEVEL_FAILED';

export type CandyKind =
  | 'ladoo'
  | 'jalebi'
  | 'barfi'
  | 'peda'
  | 'rasgulla'
  | 'choc_mithai';

export type CandySpecial = 'none' | 'striped_h' | 'striped_v' | 'bomb';

export interface CandyCell {
  id: number;
  kind: CandyKind;
  special: CandySpecial;
}

export interface GridPos {
  row: number;
  col: number;
}

export interface LevelConfig {
  level: number;
  title: string;
  targetScore: number;
  maxMoves: number;
  coinReward: number;
}

export interface TransactionRecord {
  id: string;
  type: 'LEVEL_REWARD' | 'WITHDRAW';
  amount: number;
  method: 'Level' | 'eSewa';
  detail: string;
  timestamp: number;
  status: 'CREDITED' | 'PENDING_24H';
}

export interface ActiveWithdrawal {
  id: string;
  amount: number;
  esewaId: string;
  accountName: string;
  requestedAt: number;
  unlockAt: number;
  emailTapped: boolean;
  emailMessageSent: boolean;
}

export interface WalletState {
  coins: number;
  currentLevel: number;
  levelsCompleted: number;
  bestScore: number;
  lastWithdrawalAt: number | null;
  activeWithdrawal: ActiveWithdrawal | null;
  transactions: TransactionRecord[];
}
