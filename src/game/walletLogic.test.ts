import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_WITHDRAW_COINS,
  WITHDRAW_SUPPORT_EMAIL,
  buildWithdrawEmailHref,
  canSendWithdrawalEmailNow,
  canWithdrawNow,
  coinsToNpr,
  createInitialWalletState,
  isWithdrawalBackBlocked,
  markWithdrawalEmailTapped,
  submitWithdrawal,
  validateWithdrawal,
} from './walletLogic.ts';

test('coinsToNpr converts 100 coins to NPR 20 accurately', () => {
  assert.equal(MIN_WITHDRAW_COINS, 100);
  assert.equal(coinsToNpr(0), 0);
  assert.equal(coinsToNpr(100), 20);
  assert.equal(coinsToNpr(250), 50);
  assert.equal(coinsToNpr(500), 100);
  assert.equal(coinsToNpr(1000), 200);
});

test('withdrawal enforces 100 coin (NPR 20) minimum, back lock until email tap, and no 24-hour limit', () => {
  let state = {
    ...createInitialWalletState(),
    coins: 500,
  };
  assert.equal(state.coins, 500);

  const belowMin = validateWithdrawal(state, {
    amount: 90,
    esewaId: '9841234567',
    accountName: 'Ram',
  });
  assert.equal(belowMin.ok, false);

  const badId = validateWithdrawal(state, {
    amount: 100,
    esewaId: '12345',
    accountName: 'Ram',
  });
  assert.equal(badId.ok, false);

  const tooMuch = validateWithdrawal(state, {
    amount: 900,
    esewaId: '9841234567',
    accountName: 'Ram',
  });
  assert.equal(tooMuch.ok, false);

  const t0 = 2_000_000;
  state = submitWithdrawal(
    state,
    { amount: 100, esewaId: '9841234567', accountName: 'Ram Thapa' },
    t0
  );
  assert.equal(state.coins, 400);
  assert.ok(state.activeWithdrawal !== null);
  assert.equal(isWithdrawalBackBlocked(state), true);
  assert.equal(canSendWithdrawalEmailNow(state), true);
  assert.equal(canWithdrawNow(), true);

  const href = buildWithdrawEmailHref(state.activeWithdrawal!);
  assert.ok(href.startsWith(`mailto:${WITHDRAW_SUPPORT_EMAIL}?`));
  assert.ok(href.includes('9841234567'));
  assert.ok(decodeURIComponent(href).includes('NPR 20'));
  assert.equal(decodeURIComponent(href).includes('24 Hour'), false);

  state = markWithdrawalEmailTapped(state);
  assert.equal(isWithdrawalBackBlocked(state), false);
  assert.equal(canSendWithdrawalEmailNow(state), false);
  assert.equal(canWithdrawNow(), true);

  const second = validateWithdrawal(state, {
    amount: 100,
    esewaId: '9841234567',
    accountName: 'Ram Thapa',
  });
  assert.equal(second.ok, true);
});
