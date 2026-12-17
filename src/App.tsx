import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { GameBoard } from './components/GameBoard.tsx';
import { LevelAdModal } from './components/LevelAdModal.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import { WithdrawModal } from './components/WithdrawModal.tsx';
import {
  auth,
  ensureUserProfile,
  recordLevelCompleteOnline,
  recordWithdrawalEmailTappedOnline,
  recordWithdrawalOnline,
  signInWithGooglePopup,
  signOutGoogle,
} from './firebase.ts';
import { getLevelConfig } from './game/levelLogic.ts';
import type { GameScreenState, WalletState } from './game/types.ts';
import {
  createInitialWalletState,
  isWithdrawalBackBlocked,
  type WithdrawInput,
} from './game/walletLogic.ts';
import { soundFX } from './utils/sound.ts';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [wallet, setWallet] = useState<WalletState>(() =>
    createInitialWalletState()
  );
  const [screen, setScreen] = useState<GameScreenState>('TITLE_MENU');
  const [boardSeed, setBoardSeed] = useState(0);
  const [pendingFinalScore, setPendingFinalScore] = useState(0);
  const [savingLevelWin, setSavingLevelWin] = useState(false);

  const [showWithdraw, setShowWithdraw] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setWallet(createInitialWalletState());
        setScreen('TITLE_MENU');
        setShowWithdraw(false);
        setAuthReady(true);
        return;
      }

      void ensureUserProfile(firebaseUser)
        .then((loaded) => {
          setWallet(loaded);
          if (isWithdrawalBackBlocked(loaded)) {
            setShowWithdraw(true);
          }
          if (
            typeof window !== 'undefined' &&
            new URLSearchParams(window.location.search).get('autostart') === '1'
          ) {
            setScreen('PLAYING');
          }
          setAuthReady(true);
        })
        .catch((err) => {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to load account'
          );
          setAuthReady(true);
        });
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (user && isWithdrawalBackBlocked(wallet)) {
      setShowWithdraw(true);
    }
  }, [user, wallet]);

  useEffect(() => {
    const map: Record<GameScreenState, string> = {
      TITLE_MENU: authReady ? 'title' : 'loading',
      PLAYING: 'playing',
      PAUSED: 'paused',
      LEVEL_AD: 'ad',
      LEVEL_FAILED: 'gameover',
    };
    document.body.dataset.state = map[screen];
  }, [authReady, screen]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGooglePopup();
      soundFX.coinCredit();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in cancelled or blocked'
      );
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    await signOutGoogle();
    setScreen('TITLE_MENU');
  }, []);

  const handleStartPlay = useCallback(() => {
    if (!user) return;
    soundFX.select();
    setBoardSeed((s) => s + 1);
    setScreen('PLAYING');
  }, [user]);

  const activeLevelConfig = getLevelConfig(wallet.currentLevel);

  const handleLevelComplete = useCallback((finalScore: number) => {
    setPendingFinalScore(finalScore);
    setScreen('LEVEL_AD');
  }, []);

  const handleLevelFailed = useCallback((finalScore: number) => {
    setPendingFinalScore(finalScore);
    soundFX.invalid();
    setScreen('LEVEL_FAILED');
  }, []);

  const handleClaimAndAdvance = useCallback(async () => {
    if (!user) return;
    setSavingLevelWin(true);
    try {
      const updated = await recordLevelCompleteOnline(
        user.uid,
        wallet,
        activeLevelConfig,
        pendingFinalScore
      );
      soundFX.coinCredit();
      setWallet(updated);
      setBoardSeed((s) => s + 1);
      setScreen('PLAYING');
    } finally {
      setSavingLevelWin(false);
    }
  }, [activeLevelConfig, pendingFinalScore, user, wallet]);

  const handleRetryLevel = useCallback(() => {
    soundFX.select();
    setBoardSeed((s) => s + 1);
    setScreen('PLAYING');
  }, []);

  const handleSubmitWithdrawal = useCallback(
    async (input: WithdrawInput) => {
      if (!user) return;
      const updated = await recordWithdrawalOnline(user.uid, wallet, input);
      soundFX.select();
      setWallet(updated);
    },
    [user, wallet]
  );

  const handleEmailTapped = useCallback(async () => {
    if (!user) return;
    const updated = await recordWithdrawalEmailTappedOnline(user.uid, wallet);
    soundFX.coinCredit();
    setWallet(updated);
  }, [user, wallet]);

  return (
    <>
      {screen === 'TITLE_MENU' && (
        <TitleScreen
          authReady={authReady}
          isSignedIn={Boolean(user)}
          authBusy={authBusy}
          authError={authError}
          displayName={user?.displayName || 'Nepali Candy Player'}
          photoURL={user?.photoURL || ''}
          wallet={wallet}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          onStartPlay={handleStartPlay}
          onOpenWithdraw={() => setShowWithdraw(true)}
        />
      )}

      {(screen === 'PLAYING' ||
        screen === 'PAUSED' ||
        screen === 'LEVEL_AD' ||
        screen === 'LEVEL_FAILED') &&
        user && (
          <GameBoard
            key={`${activeLevelConfig.level}-${boardSeed}`}
            levelConfig={activeLevelConfig}
            coins={wallet.coins}
            isPaused={screen === 'PAUSED'}
            isAdOpen={screen === 'LEVEL_AD'}
            isFailedOpen={screen === 'LEVEL_FAILED'}
            onTogglePause={() =>
              setScreen((s) => (s === 'PAUSED' ? 'PLAYING' : 'PAUSED'))
            }
            onLevelComplete={handleLevelComplete}
            onLevelFailed={handleLevelFailed}
            onRetryLevel={handleRetryLevel}
            onOpenWithdraw={() => setShowWithdraw(true)}
            onExitToMenu={() => setScreen('TITLE_MENU')}
          />
        )}

      {screen === 'LEVEL_AD' && user && (
        <LevelAdModal
          levelConfig={activeLevelConfig}
          finalScore={pendingFinalScore}
          saving={savingLevelWin}
          onClaimAndAdvance={handleClaimAndAdvance}
        />
      )}

      {showWithdraw && user && (
        <WithdrawModal
          wallet={wallet}
          onClose={() => {
            if (!isWithdrawalBackBlocked(wallet)) {
              setShowWithdraw(false);
            }
          }}
          onSubmitWithdrawal={handleSubmitWithdrawal}
          onEmailTapped={handleEmailTapped}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
