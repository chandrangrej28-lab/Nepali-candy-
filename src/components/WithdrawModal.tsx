import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Mail, X } from 'lucide-react';
import type { ActiveWithdrawal, WalletState } from '../game/types.ts';
import {
  MIN_WITHDRAW_COINS,
  WITHDRAW_SUPPORT_EMAIL,
  buildWithdrawEmailHref,
  canSendWithdrawalEmailNow,
  coinsToNpr,
  isWithdrawalBackBlocked,
  validateWithdrawal,
} from '../game/walletLogic.ts';
import type { WithdrawInput } from '../game/walletLogic.ts';

interface WithdrawModalProps {
  wallet: WalletState;
  onClose: () => void;
  onSubmitWithdrawal: (input: WithdrawInput) => Promise<void>;
  onEmailTapped: () => Promise<void>;
}

const WITHDRAW_PRESETS = [100, 250, 500, 1000] as const;

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  wallet,
  onClose,
  onSubmitWithdrawal,
  onEmailTapped,
}) => {
  const [esewaId, setEsewaId] = useState('');
  const [accountName, setAccountName] = useState('');
  const [amountInput, setAmountInput] = useState('100');
  const [emailJustSent, setEmailJustSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const backBlocked = isWithdrawalBackBlocked(wallet);
  const activeWithdrawal: ActiveWithdrawal | null = wallet.activeWithdrawal;
  const emailAvailableNow = canSendWithdrawalEmailNow(wallet);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (backBlocked) {
          e.stopPropagation();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [backBlocked, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: WithdrawInput = {
      amount: Number(amountInput),
      esewaId,
      accountName,
    };
    const check = validateWithdrawal(wallet, input);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      setEmailJustSent(false);
      await onSubmitWithdrawal(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit withdrawal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailTap = () => {
    setEmailJustSent(true);
    void onEmailTapped();
  };

  const numericAmount = Math.max(0, Math.floor(Number(amountInput) || 0));
  const payoutNpr = coinsToNpr(numericAmount);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Withdraw Coins via eSewa"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#1e1628] border border-[#3a2b4d] p-5 sm:p-6 my-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="text-xs font-semibold text-emerald-400">
              eSewa Only | 100 Coins = NPR 20
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f7f3ee] mt-0.5">
              {backBlocked
                ? 'Send Withdrawal Email'
                : 'Withdraw Coins (eSewa)'}
            </h2>
          </div>

          {!backBlocked && (
            <button
              type="button"
              aria-label="Back to Game"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-[#281d36] hover:bg-[#362749] flex items-center justify-center text-[#cfc6d8] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* STATE 1: Back is locked until user taps Email chandrangrej28@gmail.com once */}
        {backBlocked && activeWithdrawal && emailAvailableNow ? (
          <div className="space-y-4">
            <a
              href={buildWithdrawEmailHref(activeWithdrawal)}
              onClick={handleEmailTap}
              data-testid="tap-withdraw-email"
              className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#140e1a] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer text-center"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Tap to Email {WITHDRAW_SUPPORT_EMAIL}
              </span>
            </a>

            <div className="rounded-xl bg-[#140e1a] border border-[#2f233f] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#b7adc2]">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Back option is locked. Tap{' '}
                <strong className="text-[#f7f3ee]">
                  {WITHDRAW_SUPPORT_EMAIL}
                </strong>{' '}
                once to send email and unlock Back.
              </span>
            </div>
          </div>
        ) : emailJustSent ? (
          /* STATE 2: Email tapped -> unlocked Back immediately, no 24h wait */
          <div className="space-y-4">
            <div className="rounded-xl bg-[#140e1a] p-3.5 text-xs flex items-center justify-between text-emerald-400">
              <span className="text-[#9d91aa]">Email Status</span>
              <span className="flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Sent to {WITHDRAW_SUPPORT_EMAIL}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#140e1a] font-bold text-sm cursor-pointer"
            >
              Back to Game
            </button>
          </div>
        ) : (
          /* STATE 3: Ready to submit eSewa-only withdrawal */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-xl bg-[#140e1a] px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#9d91aa]">Available Balance</span>
              <span className="font-mono font-bold text-sm sm:text-base tabular-nums text-amber-400">
                {wallet.coins} Coins (NPR {coinsToNpr(wallet.coins)})
              </span>
            </div>

            <div>
              <div className="text-xs font-medium text-[#cfc6d8] mb-2">
                Select Coins Package (100 Coins = NPR 20)
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {WITHDRAW_PRESETS.map((coinAmt) => {
                  const active = numericAmount === coinAmt;
                  return (
                    <button
                      key={coinAmt}
                      type="button"
                      onClick={() => {
                        setAmountInput(String(coinAmt));
                        setError(null);
                      }}
                      className={`py-2 px-1 rounded-lg text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-[#140e1a]'
                          : 'bg-[#281d36] hover:bg-[#342646] text-[#cfc6d8]'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold tabular-nums">
                        {coinAmt}
                      </div>
                      <div className="text-[10px] font-semibold opacity-85 tabular-nums">
                        NPR {coinsToNpr(coinAmt)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="withdraw-esewa-id"
                className="block text-xs font-medium text-[#cfc6d8] mb-1"
              >
                Your eSewa Mobile Number (eSewa Only)
              </label>
              <input
                id="withdraw-esewa-id"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={esewaId}
                onChange={(e) => setEsewaId(e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full rounded-xl bg-[#140e1a] border border-[#3a2b4d] focus:border-amber-400 focus:outline-none px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#f7f3ee]"
              />
            </div>

            <div>
              <label
                htmlFor="withdraw-name"
                className="block text-xs font-medium text-[#cfc6d8] mb-1"
              >
                eSewa Account Holder Name
              </label>
              <input
                id="withdraw-name"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Full name on eSewa"
                className="w-full rounded-xl bg-[#140e1a] border border-[#3a2b4d] focus:border-amber-400 focus:outline-none px-3.5 py-2.5 text-sm text-[#f7f3ee]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="withdraw-amount"
                  className="text-xs font-medium text-[#cfc6d8]"
                >
                  Withdraw Coins (Min {MIN_WITHDRAW_COINS})
                </label>
                <span className="text-xs font-mono font-semibold text-emerald-400 tabular-nums">
                  Payout NPR {payoutNpr}
                </span>
              </div>
              <input
                id="withdraw-amount"
                type="number"
                min={MIN_WITHDRAW_COINS}
                max={Math.max(MIN_WITHDRAW_COINS, wallet.coins)}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full rounded-xl bg-[#140e1a] border border-[#3a2b4d] focus:border-amber-400 focus:outline-none px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#f7f3ee]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            <p className="text-[11px] text-[#9d91aa] leading-relaxed">
              100 Coins = NPR 20. After submitting, tap{' '}
              <span className="text-[#f7f3ee]">{WITHDRAW_SUPPORT_EMAIL}</span>{' '}
              once to unlock Back.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] disabled:opacity-60 text-[#140e1a] font-bold text-sm transition-colors cursor-pointer"
            >
              {submitting
                ? 'Submitting...'
                : `Withdraw ${numericAmount} Coins (NPR ${payoutNpr})`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
