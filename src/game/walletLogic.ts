import type {
  ActiveWithdrawal,
  TransactionRecord,
  WalletState,
} from './types.ts';

export const WITHDRAW_SUPPORT_EMAIL = 'chandrangrej28@gmail.com';
export const COINS_PER_RATE_BUNDLE = 100;
export const NPR_PER_RATE_BUNDLE = 20;
export const MIN_WITHDRAW_COINS = 100;
export const STARTER_COINS = 0;

export function coinsToNpr(coins: number): number {
  if (!Number.isFinite(coins) || coins <= 0) return 0;
  return Math.floor((coins * NPR_PER_RATE_BUNDLE) / COINS_PER_RATE_BUNDLE);
}

export function createInitialWalletState(): WalletState {
  return {
    coins: STARTER_COINS,
    currentLevel: 1,
    levelsCompleted: 0,
    bestScore: 0,
    lastWithdrawalAt: null,
    activeWithdrawal: null,
    transactions: [],
  };
}

export function canWithdrawNow(): boolean {
  return true;
}

export function isWithdrawalBackBlocked(state: WalletState): boolean {
  return (
    state.activeWithdrawal !== null && !state.activeWithdrawal.emailMessageSent
  );
}

export function canSendWithdrawalEmailNow(state: WalletState): boolean {
  return Boolean(
    state.activeWithdrawal && !state.activeWithdrawal.emailMessageSent
  );
}

export interface WithdrawInput {
  amount: number;
  esewaId: string;
  accountName: string;
}

export function validateWithdrawal(
  state: WalletState,
  input: WithdrawInput
): { ok: true; amount: number; esewaId: string; accountName: string } | { ok: false; error: string } {
  const cleanEsewaId = input.esewaId.replace(/\s+/g, '');
  if (!/^\d{10}$/.test(cleanEsewaId)) {
    return {
      ok: false,
      error: 'Enter a valid 10-digit eSewa mobile ID (eSewa only)',
    };
  }

  const cleanName = input.accountName.trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Enter the eSewa account holder name' };
  }

  const cleanAmount = Math.floor(Number(input.amount));
  if (!Number.isFinite(cleanAmount) || cleanAmount < MIN_WITHDRAW_COINS) {
    return {
      ok: false,
      error: `Minimum eSewa withdrawal is ${MIN_WITHDRAW_COINS} Coins (NPR ${NPR_PER_RATE_BUNDLE})`,
    };
  }
  if (cleanAmount > state.coins) {
    return {
      ok: false,
      error: `Insufficient coins. Available balance is ${state.coins} Coins (NPR ${coinsToNpr(state.coins)})`,
    };
  }

  return {
    ok: true,
    amount: cleanAmount,
    esewaId: cleanEsewaId,
    accountName: cleanName,
  };
}

export function submitWithdrawal(
  state: WalletState,
  input: WithdrawInput,
  nowMs: number = Date.now()
): WalletState {
  const validation = validateWithdrawal(state, input);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const withdrawalId = `WD-${nowMs.toString(36).toUpperCase()}`;
  const activeWithdrawal: ActiveWithdrawal = {
    id: withdrawalId,
    amount: validation.amount,
    esewaId: validation.esewaId,
    accountName: validation.accountName,
    requestedAt: nowMs,
    unlockAt: nowMs + 1000,
    emailTapped: false,
    emailMessageSent: false,
  };

  const nprAmount = coinsToNpr(validation.amount);
  const tx: TransactionRecord = {
    id: withdrawalId,
    type: 'WITHDRAW',
    amount: validation.amount,
    method: 'eSewa',
    detail: `eSewa ${validation.esewaId} (NPR ${nprAmount})`,
    timestamp: nowMs,
    status: 'PENDING_24H',
  };

  return {
    ...state,
    coins: state.coins - validation.amount,
    lastWithdrawalAt: nowMs,
    activeWithdrawal,
    transactions: [tx, ...state.transactions].slice(0, 30),
  };
}

export function markWithdrawalEmailTapped(state: WalletState): WalletState {
  if (!state.activeWithdrawal) return state;
  return {
    ...state,
    activeWithdrawal: {
      ...state.activeWithdrawal,
      emailTapped: true,
      emailMessageSent: true,
    },
  };
}

export function buildWithdrawEmailHref(withdrawal: ActiveWithdrawal): string {
  const nprAmount = coinsToNpr(withdrawal.amount);
  const subject = `Nepali Candy Withdrawal Request ${withdrawal.id} - NPR ${nprAmount} (${withdrawal.amount} Coins)`;
  const defaultBody = [
    `Hello Chand Rangrej,`,
    ``,
    `I have submitted a withdrawal request on Nepali Candy:`,
    `- Withdrawal ID: ${withdrawal.id}`,
    `- Method: eSewa Only`,
    `- eSewa ID: ${withdrawal.esewaId}`,
    `- Account Name: ${withdrawal.accountName}`,
    `- Amount: ${withdrawal.amount} Coins (NPR ${nprAmount})`,
    `- Rate: 100 Coins = NPR 20`,
  ].join('\n');

  return `mailto:${WITHDRAW_SUPPORT_EMAIL}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(defaultBody)}`;
}
