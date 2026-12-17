import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COINS_PER_LEVEL,
  LEVEL_AD_DURATION_SECONDS,
  applyLevelWinToWallet,
  canClaimLevelCoin,
  getAdForLevel,
  getLevelConfig,
} from './levelLogic.ts';
import { createInitialWalletState } from './walletLogic.ts';

test('getLevelConfig supports unlimited levels with smooth scaling and 1 coin reward', () => {
  const lvl1 = getLevelConfig(1);
  const lvl2 = getLevelConfig(2);
  const lvl50 = getLevelConfig(50);
  const lvl999 = getLevelConfig(999);

  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.coinReward, COINS_PER_LEVEL);
  assert.equal(lvl1.coinReward, 1);
  assert.ok(lvl2.targetScore > lvl1.targetScore);
  assert.ok(lvl50.targetScore > lvl2.targetScore);
  assert.ok(lvl999.targetScore > lvl50.targetScore);
  assert.equal(lvl999.coinReward, 1);
  assert.ok(lvl999.maxMoves <= 36);
});

test('every completed level grants +1 coin and advances to next level after ad finishes', () => {
  let state = createInitialWalletState();
  assert.equal(state.coins, 0);
  assert.equal(state.currentLevel, 1);

  const lvl1 = getLevelConfig(state.currentLevel);
  const ad = getAdForLevel(lvl1.level);
  assert.ok(ad.headline.length > 0);
  assert.equal(
    canClaimLevelCoin(lvl1.targetScore, lvl1.targetScore, LEVEL_AD_DURATION_SECONDS),
    false
  );
  assert.equal(canClaimLevelCoin(lvl1.targetScore, lvl1.targetScore, 0), true);

  state = applyLevelWinToWallet(state, lvl1, lvl1.targetScore + 40, 1_000_000);
  assert.equal(state.coins, 1);
  assert.equal(state.currentLevel, 2);
  assert.equal(state.levelsCompleted, 1);
  assert.equal(state.transactions[0].type, 'LEVEL_REWARD');
  assert.equal(state.transactions[0].amount, 1);

  const lvl2 = getLevelConfig(state.currentLevel);
  state = applyLevelWinToWallet(state, lvl2, lvl2.targetScore, 2_000_000);
  assert.equal(state.coins, 2);
  assert.equal(state.currentLevel, 3);
  assert.equal(state.levelsCompleted, 2);
});
