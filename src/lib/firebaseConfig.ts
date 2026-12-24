export interface FirebaseAppletConfigShape {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
}

export interface ResolvedFirebaseConfig {
  firebaseConfig: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };
  firestoreDatabaseId: string;
}

/**
 * Strips accidental whitespace and surrounding single/double quotes from
 * environment variable values so malformed pasted overrides cleanly fall back
 * to the bundled firebase-applet-config.json defaults.
 */
export function cleanEnvOverride(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  if (!cleaned || cleaned === 'undefined' || cleaned === 'null') {
    return fallback;
  }
  return cleaned;
}

export function resolveFirebaseConfig(
  env: Record<string, string | undefined>,
  defaults: FirebaseAppletConfigShape,
): ResolvedFirebaseConfig {
  const apiKey = cleanEnvOverride(env.VITE_FIREBASE_API_KEY, defaults.apiKey);
  const authDomain = cleanEnvOverride(env.VITE_FIREBASE_AUTH_DOMAIN, defaults.authDomain);
  const projectId = cleanEnvOverride(env.VITE_FIREBASE_PROJECT_ID, defaults.projectId);
  const storageBucket = cleanEnvOverride(env.VITE_FIREBASE_STORAGE_BUCKET, defaults.storageBucket);
  const messagingSenderId = cleanEnvOverride(
    env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    defaults.messagingSenderId,
  );
  const appId = cleanEnvOverride(env.VITE_FIREBASE_APP_ID, defaults.appId);
  const rawDbId = cleanEnvOverride(env.VITE_FIREBASE_DATABASE_ID, defaults.firestoreDatabaseId);
  const firestoreDatabaseId = /^[a-zA-Z0-9_()\-]+$/.test(rawDbId)
    ? rawDbId
    : defaults.firestoreDatabaseId;

  return {
    firebaseConfig: {
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId,
    },
    firestoreDatabaseId,
  };
}
