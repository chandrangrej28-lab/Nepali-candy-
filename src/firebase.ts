import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { COINS_PER_LEVEL } from './game/levelLogic.ts';
import type {
  ActiveWithdrawal,
  LevelConfig,
  TransactionRecord,
  WalletState,
} from './game/types.ts';
import {
  STARTER_COINS,
  coinsToNpr,
  validateWithdrawal,
  type WithdrawInput,
} from './game/walletLogic.ts';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

interface FirestoreUserDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  coins: number;
  currentLevel: number;
  levelsCompleted: number;
  bestScore: number;
  starterBonusClaimed?: boolean;
  lastWithdrawalAt?: number | null;
  activeWithdrawal?: ActiveWithdrawal | null;
}

export async function ensureUserProfile(user: User): Promise<WalletState> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const cleanName = (user.displayName || 'Nepali Candy Player').slice(0, 100);
  const cleanEmail = (user.email || '').slice(0, 150);
  const cleanPhoto = (user.photoURL || '').slice(0, 500);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const initialDoc = {
      uid: user.uid,
      displayName: cleanName,
      email: cleanEmail,
      photoURL: cleanPhoto,
      coins: STARTER_COINS,
      starterBonusClaimed: false,
      currentLevel: 1,
      levelsCompleted: 0,
      bestScore: 0,
      lastWithdrawalAt: null,
      activeWithdrawal: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, initialDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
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

  const data = snap.data() as FirestoreUserDoc;
  let coins = typeof data.coins === 'number' ? data.coins : 0;

  if (data.starterBonusClaimed === true) {
    const adjustedCoins = Math.max(0, coins - 1000);
    try {
      await updateDoc(userRef, {
        coins: adjustedCoins,
        starterBonusClaimed: false,
        updatedAt: serverTimestamp(),
      });
      coins = adjustedCoins;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  if (data.displayName !== cleanName || data.photoURL !== cleanPhoto) {
    try {
      await updateDoc(userRef, {
        displayName: cleanName,
        photoURL: cleanPhoto,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const transactions = await loadUserTransactions(user.uid);

  return {
    coins,
    currentLevel: typeof data.currentLevel === 'number' ? data.currentLevel : 1,
    levelsCompleted:
      typeof data.levelsCompleted === 'number' ? data.levelsCompleted : 0,
    bestScore: typeof data.bestScore === 'number' ? data.bestScore : 0,
    lastWithdrawalAt: data.lastWithdrawalAt ?? null,
    activeWithdrawal: data.activeWithdrawal ?? null,
    transactions,
  };
}

export async function loadUserTransactions(
  uid: string
): Promise<TransactionRecord[]> {
  const path = `users/${uid}/transactions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'transactions'),
      where('uid', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const list: TransactionRecord[] = snap.docs.map((docSnap) => {
      const d = docSnap.data() as {
        type: 'LEVEL_REWARD' | 'WITHDRAW';
        amount: number;
        method: 'Level' | 'eSewa';
        detail: string;
        status: 'CREDITED' | 'PENDING_24H';
        createdAt?: Timestamp;
      };
      return {
        id: docSnap.id,
        type: d.type,
        amount: d.amount,
        method: d.method,
        detail: d.detail,
        status: d.status,
        timestamp: d.createdAt ? d.createdAt.toMillis() : Date.now(),
      };
    });
    return list.sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordLevelCompleteOnline(
  uid: string,
  currentWallet: WalletState,
  levelConfig: LevelConfig,
  finalScore: number
): Promise<WalletState> {
  const nowMs = Date.now();
  const txId = `LVL-${levelConfig.level}-${nowMs.toString(36).toUpperCase()}`;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const txRef = doc(db, 'users', uid, 'transactions', txId);

  const nextCoins = currentWallet.coins + COINS_PER_LEVEL;
  const nextLevel = currentWallet.currentLevel + 1;
  const nextCompleted = currentWallet.levelsCompleted + 1;
  const nextBest = Math.max(currentWallet.bestScore, finalScore);

  const batch = writeBatch(db);
  batch.update(userRef, {
    coins: nextCoins,
    currentLevel: nextLevel,
    levelsCompleted: nextCompleted,
    bestScore: nextBest,
    updatedAt: serverTimestamp(),
  });
  batch.set(txRef, {
    uid,
    type: 'LEVEL_REWARD',
    amount: COINS_PER_LEVEL,
    method: 'Level',
    detail: `Level ${levelConfig.level} (${finalScore} pts)`,
    status: 'CREDITED',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const newTx: TransactionRecord = {
    id: txId,
    type: 'LEVEL_REWARD',
    amount: COINS_PER_LEVEL,
    method: 'Level',
    detail: `Level ${levelConfig.level} (${finalScore} pts)`,
    timestamp: nowMs,
    status: 'CREDITED',
  };

  return {
    ...currentWallet,
    coins: nextCoins,
    currentLevel: nextLevel,
    levelsCompleted: nextCompleted,
    bestScore: nextBest,
    transactions: [newTx, ...currentWallet.transactions].slice(0, 30),
  };
}

export async function recordWithdrawalOnline(
  uid: string,
  currentWallet: WalletState,
  input: WithdrawInput
): Promise<WalletState> {
  const nowMs = Date.now();
  const check = validateWithdrawal(currentWallet, input);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const txId = `WD-${nowMs.toString(36).toUpperCase()}`;
  const activeWithdrawal: ActiveWithdrawal = {
    id: txId,
    amount: check.amount,
    esewaId: check.esewaId,
    accountName: check.accountName.slice(0, 80),
    requestedAt: nowMs,
    unlockAt: nowMs + 1000,
    emailTapped: false,
    emailMessageSent: false,
  };

  const nprAmount = coinsToNpr(check.amount);
  const detail = `eSewa ${check.esewaId} (NPR ${nprAmount})`.slice(0, 160);
  const nextCoins = currentWallet.coins - check.amount;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const txRef = doc(db, 'users', uid, 'transactions', txId);

  const batch = writeBatch(db);
  batch.update(userRef, {
    coins: nextCoins,
    lastWithdrawalAt: nowMs,
    activeWithdrawal,
    updatedAt: serverTimestamp(),
  });
  batch.set(txRef, {
    uid,
    type: 'WITHDRAW',
    amount: check.amount,
    method: 'eSewa',
    detail,
    status: 'PENDING_24H',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const newTx: TransactionRecord = {
    id: txId,
    type: 'WITHDRAW',
    amount: check.amount,
    method: 'eSewa',
    detail,
    timestamp: nowMs,
    status: 'PENDING_24H',
  };

  return {
    ...currentWallet,
    coins: nextCoins,
    lastWithdrawalAt: nowMs,
    activeWithdrawal,
    transactions: [newTx, ...currentWallet.transactions].slice(0, 30),
  };
}

export async function recordWithdrawalEmailTappedOnline(
  uid: string,
  currentWallet: WalletState
): Promise<WalletState> {
  if (!currentWallet.activeWithdrawal) return currentWallet;
  const updatedWithdrawal: ActiveWithdrawal = {
    ...currentWallet.activeWithdrawal,
    emailTapped: true,
    emailMessageSent: true,
  };
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeWithdrawal: updatedWithdrawal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return {
    ...currentWallet,
    activeWithdrawal: updatedWithdrawal,
  };
}
