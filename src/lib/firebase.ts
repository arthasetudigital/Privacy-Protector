import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  type ActionCodeSettings,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfigJson from '../../firebase-applet-config.json';
import type { Language } from '../shared/types';
import { resolveFirebaseConfig } from './firebaseConfig';

const env = import.meta.env as Record<string, string | undefined>;
const { firebaseConfig, firestoreDatabaseId } = resolveFirebaseConfig(env, firebaseConfigJson);

const app = initializeApp(firebaseConfig);

function initFirestoreClient(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, firestoreDatabaseId);
  }
}

export const db = initFirestoreClient();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function buildBrandedActionCodeSettings(
  mode: 'reset' | 'verify',
): ActionCodeSettings | undefined {
  if (typeof window === 'undefined' || !window.location?.origin) return undefined;
  const path =
    mode === 'reset'
      ? '/pt-artha-digital-works/reset-berhasil'
      : '/pt-artha-digital-works/verifikasi-berhasil';
  return {
    url: `${window.location.origin}${path}?from=pt-artha-digital-works`,
    handleCodeInApp: false,
  };
}

function isContinueUrlDomainError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  return (
    code === 'auth/unauthorized-domain' ||
    code === 'auth/unauthorized-continue-uri' ||
    code === 'auth/invalid-continue-uri'
  );
}

export async function sendBrandedPasswordResetEmail(
  email: string,
  lang: Language,
): Promise<{ usedBrandedContinueUrl: boolean }> {
  auth.languageCode = lang === 'zh' ? 'zh-CN' : lang;
  const cleanEmail = email.trim();
  const settings = buildBrandedActionCodeSettings('reset');
  if (settings) {
    try {
      await sendPasswordResetEmail(auth, cleanEmail, settings);
      return { usedBrandedContinueUrl: true };
    } catch (err) {
      if (!isContinueUrlDomainError(err)) {
        throw err;
      }
    }
  }
  await sendPasswordResetEmail(auth, cleanEmail);
  return { usedBrandedContinueUrl: false };
}

export async function sendBrandedVerificationEmail(
  user: User,
  lang: Language,
): Promise<{ usedBrandedContinueUrl: boolean }> {
  auth.languageCode = lang === 'zh' ? 'zh-CN' : lang;
  const settings = buildBrandedActionCodeSettings('verify');
  if (settings) {
    try {
      await sendEmailVerification(user, settings);
      return { usedBrandedContinueUrl: true };
    } catch (err) {
      if (!isContinueUrlDomainError(err)) {
        throw err;
      }
    }
  }
  await sendEmailVerification(user);
  return { usedBrandedContinueUrl: false };
}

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
  path: string | null,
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

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
