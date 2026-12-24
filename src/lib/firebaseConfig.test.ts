import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanEnvOverride, resolveFirebaseConfig } from './firebaseConfig';

const DEFAULTS = {
  projectId: 'proj-default',
  appId: '1:123:web:abc',
  apiKey: 'AIzaDefault',
  authDomain: 'proj-default.firebaseapp.com',
  firestoreDatabaseId: 'db-default-123',
  storageBucket: 'proj-default.firebasestorage.app',
  messagingSenderId: '123',
};

test('cleanEnvOverride strips whitespace and surrounding quotes and ignores blanks', () => {
  assert.equal(cleanEnvOverride('  "custom-val"  ', 'fallback'), 'custom-val');
  assert.equal(cleanEnvOverride("  'custom-val'  ", 'fallback'), 'custom-val');
  assert.equal(cleanEnvOverride('""', 'fallback'), 'fallback');
  assert.equal(cleanEnvOverride('   ', 'fallback'), 'fallback');
  assert.equal(cleanEnvOverride('undefined', 'fallback'), 'fallback');
  assert.equal(cleanEnvOverride('null', 'fallback'), 'fallback');
  assert.equal(cleanEnvOverride(undefined, 'fallback'), 'fallback');
});

test('resolveFirebaseConfig falls back when env overrides are empty or invalid', () => {
  const resolved = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: '""',
      VITE_FIREBASE_PROJECT_ID: '  proj-custom  ',
      VITE_FIREBASE_DATABASE_ID: 'bad db id with spaces/slash',
    },
    DEFAULTS,
  );
  assert.equal(resolved.firebaseConfig.apiKey, 'AIzaDefault');
  assert.equal(resolved.firebaseConfig.projectId, 'proj-custom');
  assert.equal(resolved.firestoreDatabaseId, 'db-default-123');
});

test('resolveFirebaseConfig accepts valid database IDs with quotes trimmed', () => {
  const resolved = resolveFirebaseConfig(
    {
      VITE_FIREBASE_DATABASE_ID: '"ai-studio-custom-db"',
    },
    DEFAULTS,
  );
  assert.equal(resolved.firestoreDatabaseId, 'ai-studio-custom-db');
});
