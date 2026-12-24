import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePasswordFingerprint,
  createEncryptedBackupBundle,
  createRecoveryKeyBundle,
  decryptEncryptedBackupBundle,
  decryptJsonWithDek,
  encryptJsonWithDek,
  evaluatePinAttempt,
  generateMasterDek,
  unwrapDekWithIdentityQuestions,
  unwrapDekWithPassword,
  unwrapDekWithPinAndDeviceSecret,
  unwrapDekWithRecoveryKey,
  wrapDekWithIdentityQuestions,
  wrapDekWithPassword,
  wrapDekWithPinAndDeviceSecret,
} from './crypto';
import { generateSecurePassword } from './passwordGenerator';
import { analyzeVaultSecurityLocal, evaluatePasswordStrengthLocal } from './securityAnalyzer';
import {
  validateEmergencyContactInput,
  validateExtendedRegistrationInput,
  validatePasswordResetIdentityInput,
  validateRegistrationInput,
  validateVaultItemInput,
} from './validation';
import type { DecryptedVaultItem } from './types';

const TEST_PARAMS = { memory: 1024, iterations: 1, parallelism: 1 };

test('Argon2id + AES-256-GCM key wrapping and vault payload round-trip', async () => {
  const dek = generateMasterDek();
  const wrapped = await wrapDekWithPassword(dek, 'StrongMasterPass!2026', TEST_PARAMS);
  const unwrapped = await unwrapDekWithPassword('StrongMasterPass!2026', wrapped);

  assert.deepEqual(Array.from(unwrapped), Array.from(dek));

  const secretPayload = {
    username: 'deswartha_admin',
    email: 'security@deswarthagroup.com',
    phone: '+628123456789',
    password: 'V3ry$ecure!Vault#Password99',
    itemPin: '492817',
    notes: 'Primary corporate gateway',
    customFields: [{ id: '1', label: 'Tenant', value: 'ID-JKT-01', isSecret: false }],
  };

  const encrypted = await encryptJsonWithDek(unwrapped, secretPayload);
  assert.ok(!encrypted.ciphertext.includes('deswartha_admin'));
  assert.ok(!encrypted.ciphertext.includes('V3ry$ecure'));

  const decrypted = await decryptJsonWithDek<typeof secretPayload>(
    unwrapped,
    encrypted.ciphertext,
    encrypted.iv,
  );
  assert.deepEqual(decrypted, secretPayload);

  await assert.rejects(() => unwrapDekWithPassword('WrongPassword!', wrapped));
});

test('Recovery key unwraps DEK and encrypted backup bundle verifies checksum', async () => {
  const dek = generateMasterDek();
  const recovery = await createRecoveryKeyBundle(dek, TEST_PARAMS);
  const recoveredDek = await unwrapDekWithRecoveryKey(
    recovery.recoveryKey,
    recovery.recoveryWrappedDekCiphertext,
    recovery.recoveryWrappedDekIv,
    TEST_PARAMS,
  );
  assert.deepEqual(Array.from(recoveredDek), Array.from(dek));

  const bundle = await createEncryptedBackupBundle(
    { items: [{ name: 'BCA' }], notes: [{ title: 'Key' }] },
    'BackupPassphrase!2026',
    TEST_PARAMS,
  );
  const restored = await decryptEncryptedBackupBundle<{ items: { name: string }[]; notes: unknown[] }>(
    bundle,
    'BackupPassphrase!2026',
  );
  assert.equal(restored.items[0].name, 'BCA');

  const tampered = { ...bundle, ciphertext: `${bundle.ciphertext}A` };
  await assert.rejects(() => decryptEncryptedBackupBundle(tampered, 'BackupPassphrase!2026'));
});

test('PIN lock enforces max 5 failed attempts and wipes local wrap', async () => {
  const dek = generateMasterDek();
  const wrapped = await wrapDekWithPinAndDeviceSecret(dek, '258096', 'device-secret-xyz', undefined, TEST_PARAMS);
  const unwrapped = await unwrapDekWithPinAndDeviceSecret(
    '258096',
    'device-secret-xyz',
    wrapped.pinSalt,
    wrapped.ciphertext,
    wrapped.iv,
    TEST_PARAMS,
  );
  assert.deepEqual(Array.from(unwrapped), Array.from(dek));

  let state = { failedAttempts: 0, lockedUntil: 0 };
  for (let i = 0; i < 4; i += 1) {
    const res = evaluatePinAttempt(state, false, 1000);
    assert.equal(res.wipedLocalWrap, false);
    state = { failedAttempts: res.failedAttempts, lockedUntil: res.lockedUntil };
  }
  const fifth = evaluatePinAttempt(state, false, 1000);
  assert.equal(fifth.failedAttempts, 5);
  assert.equal(fifth.wipedLocalWrap, true);
  assert.ok(fifth.lockedUntil > 1000);
});

test('CSPRNG password generator respects length, char classes, and ambiguous exclusions', () => {
  const pwd = generateSecurePassword({
    length: 28,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: true,
  });
  assert.equal(pwd.length, 28);
  assert.match(pwd, /[A-Z]/);
  assert.match(pwd, /[a-z]/);
  assert.match(pwd, /[0-9]/);
  assert.match(pwd, /[!@#$%^&*()\-_=+[\]{};:,.?/]/);
  for (const ch of ['0', 'O', 'o', '1', 'l', 'I', '|']) {
    assert.ok(!pwd.includes(ch), `Ambiguous char ${ch} should be excluded`);
  }

  const minLen = generateSecurePassword({
    length: 3,
    uppercase: false,
    lowercase: true,
    numbers: false,
    symbols: false,
    excludeAmbiguous: false,
  });
  assert.equal(minLen.length, 8);
});

test('Local AI Security Center detects weak, reused, and aged passwords', () => {
  const dek = generateMasterDek();
  const fp1 = computePasswordFingerprint(dek, 'password123');
  const fp2 = computePasswordFingerprint(dek, 'X9!kM#2pQ7@vL4&zR8*wN');
  assert.notEqual(fp1, fp2);

  const weakEval = evaluatePasswordStrengthLocal('password123', 'BankBCA');
  assert.ok(weakEval.category === 'very_weak' || weakEval.category === 'weak');

  const strongEval = evaluatePasswordStrengthLocal('X9!kM#2pQ7@vL4&zR8*wN', 'GitHub');
  assert.equal(strongEval.category, 'very_strong');

  const now = Date.now();
  const sampleItems: DecryptedVaultItem[] = [
    {
      id: '1',
      uid: 'u1',
      accountName: 'Portal A',
      category: 'Website',
      accountType: 'Login Account',
      websiteUrl: 'https://a.example',
      favorite: false,
      folder: 'General',
      tags: [],
      logoDataUrl: '',
      strengthCategory: 'weak',
      strengthScore: 20,
      passwordFingerprint: fp1,
      passwordChangedAt: now - 120 * 24 * 60 * 60 * 1000,
      lastUsedAt: now,
      deletedAt: 0,
      payload: { username: 'a', email: '', phone: '', password: 'password123', itemPin: '', notes: '', customFields: [] },
    },
    {
      id: '2',
      uid: 'u1',
      accountName: 'Portal B',
      category: 'Website',
      accountType: 'Login Account',
      websiteUrl: 'https://b.example',
      favorite: false,
      folder: 'General',
      tags: [],
      logoDataUrl: '',
      strengthCategory: 'weak',
      strengthScore: 20,
      passwordFingerprint: fp1,
      passwordChangedAt: now,
      lastUsedAt: now,
      deletedAt: 0,
      payload: { username: 'b', email: '', phone: '', password: 'password123', itemPin: '', notes: '', customFields: [] },
    },
  ];

  const report = analyzeVaultSecurityLocal(sampleItems, now);
  assert.equal(report.reusedCount, 2);
  assert.equal(report.agedCount, 1);
  assert.ok(report.overallScore < 50);
});

test('Form validators reject invalid registration, vault, and emergency inputs', () => {
  const regBad = validateRegistrationInput({
    email: 'bad-email',
    phone: '12',
    password: 'short',
    pin: '123',
  });
  assert.equal(regBad.valid, false);
  assert.ok(regBad.errors.email && regBad.errors.phone && regBad.errors.password && regBad.errors.pin);

  const itemBad = validateVaultItemInput({
    accountName: '',
    category: 'Banking',
    accountType: 'Banking Account',
    websiteUrl: 'javascript:alert(1)',
    password: '',
    itemPin: '12',
    tags: [],
  });
  assert.equal(itemBad.valid, false);
  assert.ok(itemBad.errors.accountName && itemBad.errors.websiteUrl && itemBad.errors.password);

  const emerOk = validateEmergencyContactInput({
    contactName: 'Raka Pratama',
    contactEmail: 'raka@arthadigitalworks.co.id',
    waitingPeriodDays: 7,
  });
  assert.equal(emerOk.valid, true);
});

test('Identity recovery unwraps DEK only when Name, DOB, Phone, and all 3 answers match', async () => {
  const dek = generateMasterDek();
  const bundle = await wrapDekWithIdentityQuestions(
    dek,
    {
      fullName: 'Budi Santoso',
      birthDate: '1995-08-17',
      phone: '081234567890',
      answers: ['Kucing Oren', 'Jakarta', 'SDN Menteng'],
    },
    TEST_PARAMS,
  );

  // Valid normalized match (case + whitespace + +62 vs 0 prefix)
  const recovered = await unwrapDekWithIdentityQuestions(
    {
      fullName: '  budi   santoso ',
      birthDate: '1995-08-17',
      phone: '+62 812-3456-7890',
      answers: ['kucing oren', 'jakarta', 'sdn menteng'],
    },
    bundle,
  );
  assert.deepEqual(Array.from(recovered), Array.from(dek));

  // Wrong answer must strictly reject
  await assert.rejects(
    () =>
      unwrapDekWithIdentityQuestions(
        {
          fullName: 'Budi Santoso',
          birthDate: '1995-08-17',
          phone: '081234567890',
          answers: ['Salah', 'Jakarta', 'SDN Menteng'],
        },
        bundle,
      ),
    /IDENTITY_MISMATCH/,
  );

  // Wrong DOB must strictly reject
  await assert.rejects(
    () =>
      unwrapDekWithIdentityQuestions(
        {
          fullName: 'Budi Santoso',
          birthDate: '1996-08-17',
          phone: '081234567890',
          answers: ['Kucing Oren', 'Jakarta', 'SDN Menteng'],
        },
        bundle,
      ),
    /IDENTITY_MISMATCH/,
  );

  // Wrong phone must strictly reject
  await assert.rejects(
    () =>
      unwrapDekWithIdentityQuestions(
        {
          fullName: 'Budi Santoso',
          birthDate: '1995-08-17',
          phone: '089999999999',
          answers: ['Kucing Oren', 'Jakarta', 'SDN Menteng'],
        },
        bundle,
      ),
    /IDENTITY_MISMATCH/,
  );
});

test('Extended registration and reset validators require all identity fields', () => {
  const bad = validateExtendedRegistrationInput({
    fullName: '',
    email: 'nope',
    phone: '1',
    birthDate: '',
    password: '123',
    pin: '12',
    questions: ['a', '', 'b'],
    answers: ['', 'x', ''],
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.fullName && bad.errors.birthDate && bad.errors.question0 && bad.errors.answer0);

  const ok = validatePasswordResetIdentityInput({
    fullName: 'Siti Rahma',
    birthDate: '1998-04-21',
    phone: '081234567890',
    answers: ['Milo', 'Bandung', 'SMP 1'],
  });
  assert.equal(ok.valid, true);
});

test('Birth date validator rejects future and impossible dates', async () => {
  const { isValidBirthDate } = await import('./validation');
  assert.equal(isValidBirthDate('1998-04-21', '2026-12-20'), true);
  assert.equal(isValidBirthDate('2099-01-01', '2026-12-20'), false);
  assert.equal(isValidBirthDate('1850-01-01', '2026-12-20'), false);
  assert.equal(isValidBirthDate('2020-02-30', '2026-12-20'), false);
});

test('Friendly labels and URL sanitization format properly', async () => {
  const {
    formatBytesCompact,
    getIssueLabel,
    getStrengthLabel,
    getValidationErrorLabel,
    sanitizeExternalUrl,
  } = await import('./labels');
  assert.equal(getStrengthLabel('very_strong', 'id'), 'Sangat Kuat');
  assert.equal(getIssueLabel('reused_password', 'id'), 'Kata sandi dipakai ulang');
  assert.ok(getValidationErrorLabel('invalid_item_pin', 'id').includes('4–12'));
  assert.equal(sanitizeExternalUrl('example.com'), 'https://example.com/');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(formatBytesCompact(2048), '2.0 KB');
  assert.equal(formatBytesCompact(5 * 1024 * 1024), '5.0 MB');
});

test('Email action URL parser handles Firebase modes and branded return routes', async () => {
  const { parseEmailActionFromUrl } = await import('./emailAction');
  assert.deepEqual(
    parseEmailActionFromUrl(
      '/pt-artha-digital-works/aksi',
      '?mode=resetPassword&oobCode=ABC123&lang=id',
    ),
    { kind: 'action', mode: 'resetPassword', oobCode: 'ABC123', lang: 'id' },
  );
  assert.deepEqual(
    parseEmailActionFromUrl('/', '?mode=verifyEmail&oobCode=XYZ789'),
    { kind: 'action', mode: 'verifyEmail', oobCode: 'XYZ789', lang: undefined },
  );
  assert.deepEqual(
    parseEmailActionFromUrl('/pt-artha-digital-works/reset-berhasil', '?from=pt-artha-digital-works'),
    { kind: 'return', outcome: 'reset-done' },
  );
  assert.deepEqual(
    parseEmailActionFromUrl('/pt-artha-digital-works/verifikasi-berhasil/', ''),
    { kind: 'return', outcome: 'verify-done' },
  );
  assert.deepEqual(parseEmailActionFromUrl('/', ''), { kind: 'none' });
  assert.deepEqual(parseEmailActionFromUrl('/', '?mode=resetPassword'), { kind: 'none' });
});

test('Password reset code extractor handles plain codes, URLs, and rejects invalid inputs', async () => {
  const { extractResetCodeFromInput } = await import('./emailAction');
  assert.equal(extractResetCodeFromInput('  AbCdEf_123456-xyz  '), 'AbCdEf_123456-xyz');
  assert.equal(
    extractResetCodeFromInput(
      'https://gen-lang-client-0847174859.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=REAL_CODE_987&apiKey=test',
    ),
    'REAL_CODE_987',
  );
  assert.equal(extractResetCodeFromInput('oobCode=QUERY_CODE_456&lang=id'), 'QUERY_CODE_456');
  assert.equal(extractResetCodeFromInput(''), '');
  assert.equal(extractResetCodeFromInput('123'), '');
  assert.equal(extractResetCodeFromInput('not a valid code!'), '');
  assert.equal(extractResetCodeFromInput('https://example.com/no-code'), '');
});

test('All 5 languages share identical translation keys and label translations', async () => {
  const { LANGUAGE_OPTIONS, TRANSLATIONS, isLanguage, isRtlLanguage } = await import('./i18n');
  const { ISSUE_LABELS, STRENGTH_LABELS, SUGGESTION_LABELS, VALIDATION_ERROR_LABELS } =
    await import('./labels');
  const { UI_COPY_AUTH } = await import('./uiCopyAuth');
  const { UI_COPY_APP } = await import('./uiCopyApp');
  const { fmt, getUiCopy } = await import('./uiCopy');

  assert.deepEqual(
    LANGUAGE_OPTIONS.map((l) => l.code),
    ['id', 'en', 'ru', 'zh', 'ar'],
  );
  assert.equal(isLanguage('ar'), true);
  assert.equal(isLanguage('fr'), false);
  assert.equal(isRtlLanguage('ar'), true);
  assert.equal(isRtlLanguage('en'), false);

  const collectKeys = (obj: Record<string, unknown>, prefix = ''): string[] => {
    const keys: string[] = [];
    for (const key of Object.keys(obj).sort()) {
      const val = obj[key];
      const next = prefix ? `${prefix}.${key}` : key;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        keys.push(...collectKeys(val as Record<string, unknown>, next));
      } else {
        keys.push(next);
      }
    }
    return keys;
  };

  const collectLeaves = (obj: Record<string, unknown>, prefix = ''): Array<[string, unknown]> => {
    const leaves: Array<[string, unknown]> = [];
    for (const key of Object.keys(obj).sort()) {
      const val = obj[key];
      const next = prefix ? `${prefix}.${key}` : key;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        leaves.push(...collectLeaves(val as Record<string, unknown>, next));
      } else {
        leaves.push([next, val]);
      }
    }
    return leaves;
  };

  const baseKeys = collectKeys(TRANSLATIONS.en as unknown as Record<string, unknown>);
  for (const lang of ['id', 'ru', 'zh', 'ar'] as const) {
    assert.deepEqual(
      collectKeys(TRANSLATIONS[lang] as unknown as Record<string, unknown>),
      baseKeys,
      `Translation keys mismatch for language: ${lang}`,
    );
  }

  for (const [dictName, dict] of [
    ['UI_COPY_AUTH', UI_COPY_AUTH],
    ['UI_COPY_APP', UI_COPY_APP],
  ] as const) {
    const dictBaseKeys = collectKeys(dict.en as unknown as Record<string, unknown>);
    for (const lang of ['id', 'en', 'ru', 'zh', 'ar'] as const) {
      assert.deepEqual(
        collectKeys(dict[lang] as unknown as Record<string, unknown>),
        dictBaseKeys,
        `${dictName} keys mismatch for language: ${lang}`,
      );
      for (const [leafKey, val] of collectLeaves(dict[lang] as unknown as Record<string, unknown>)) {
        if (typeof val === 'string') {
          assert.ok(val.trim().length > 0, `Empty ${dictName}.${lang}.${leafKey}`);
        } else if (Array.isArray(val)) {
          assert.ok(val.length > 0, `Empty array ${dictName}.${lang}.${leafKey}`);
          for (const item of val) {
            assert.ok(
              typeof item === 'string' && item.trim().length > 0,
              `Empty array item in ${dictName}.${lang}.${leafKey}`,
            );
          }
        }
      }
    }
  }

  assert.equal(fmt('Hello {name} ({n})', { name: 'A', n: 3 }), 'Hello A (3)');
  assert.ok(getUiCopy('ru').authExt.answerLabel.length > 0);

  for (const map of [STRENGTH_LABELS, ISSUE_LABELS, SUGGESTION_LABELS, VALIDATION_ERROR_LABELS]) {
    for (const [entryKey, localized] of Object.entries(map)) {
      for (const lang of ['en', 'id', 'ru', 'zh', 'ar'] as const) {
        assert.ok(
          typeof localized[lang] === 'string' && localized[lang].length > 0,
          `Missing ${lang} label for ${entryKey}`,
        );
      }
    }
  }
});

test('Re-wrapping DEK with new account password syncs vault unlock and preserves encrypted items', async () => {
  const dek = generateMasterDek();
  const initialWrap = await wrapDekWithPassword(dek, 'OldAccountPass!123', TEST_PARAMS);
  const recovery = await createRecoveryKeyBundle(dek, TEST_PARAMS);
  const itemCipher = await encryptJsonWithDek(dek, { password: 'SecretVaultValue#42' });

  // Simulate post-email-reset login: new password cannot unwrap the old wrap yet.
  await assert.rejects(() => unwrapDekWithPassword('NewResetPass!456', initialWrap));

  // User unlocks once via recovery key, then finalizeUnlock re-wraps DEK with new password.
  const recoveredDek = await unwrapDekWithRecoveryKey(
    recovery.recoveryKey,
    recovery.recoveryWrappedDekCiphertext,
    recovery.recoveryWrappedDekIv,
    TEST_PARAMS,
  );
  const syncedWrap = await wrapDekWithPassword(recoveredDek, 'NewResetPass!456', TEST_PARAMS);

  // Old password no longer unlocks; new account password unlocks and decrypts existing items.
  await assert.rejects(() => unwrapDekWithPassword('OldAccountPass!123', syncedWrap));
  const unlockedWithNew = await unwrapDekWithPassword('NewResetPass!456', syncedWrap);
  const decrypted = await decryptJsonWithDek<{ password: string }>(
    unlockedWithNew,
    itemCipher.ciphertext,
    itemCipher.iv,
  );
  assert.equal(decrypted.password, 'SecretVaultValue#42');
});

test('evaluateSignInGate blocks deleted/unregistered accounts on Login and allows them only via Register', async () => {
  const { evaluateSignInGate, isActiveCloudAccount } = await import('./authGate');

  assert.equal(isActiveCloudAccount({ hasAccountDoc: true, hasSecurityDoc: true }), true);
  assert.equal(isActiveCloudAccount({ hasAccountDoc: true, hasSecurityDoc: false }), false);
  assert.equal(isActiveCloudAccount({ hasAccountDoc: false, hasSecurityDoc: true }), false);
  assert.equal(isActiveCloudAccount({ hasAccountDoc: false, hasSecurityDoc: false }), false);

  // Active account always enters the app.
  assert.deepEqual(
    evaluateSignInGate({
      intent: 'login',
      presence: { hasAccountDoc: true, hasSecurityDoc: true },
      isNewAuthUser: false,
      allowSetupForUid: false,
    }),
    { action: 'allow-app' },
  );

  // Deleted account (pre-fix Auth record still alive, no Firestore docs) rejected on Login without deleting existing Auth.
  assert.deepEqual(
    evaluateSignInGate({
      intent: 'login',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      isNewAuthUser: false,
      allowSetupForUid: false,
    }),
    { action: 'reject', deleteAuthUser: false },
  );

  // Brand-new Google user clicking Login tab is rejected AND bare Auth record is marked for deletion.
  assert.deepEqual(
    evaluateSignInGate({
      intent: 'login',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      isNewAuthUser: true,
      allowSetupForUid: false,
    }),
    { action: 'reject', deleteAuthUser: true },
  );

  // Stale resumed Auth session with deleted Firestore data is rejected.
  assert.deepEqual(
    evaluateSignInGate({
      intent: 'resume',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      isNewAuthUser: false,
      allowSetupForUid: false,
    }),
    { action: 'reject', deleteAuthUser: false },
  );

  // Register tab Google flow is allowed to proceed to fresh vault setup.
  assert.deepEqual(
    evaluateSignInGate({
      intent: 'register',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      isNewAuthUser: true,
      allowSetupForUid: false,
    }),
    { action: 'allow-register-setup' },
  );

  // Resuming setup explicitly approved by Register tab stays allowed.
  assert.deepEqual(
    evaluateSignInGate({
      intent: 'resume',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      isNewAuthUser: false,
      allowSetupForUid: true,
    }),
    { action: 'allow-register-setup' },
  );
});

test('shouldSelfHealDeletedAccount detects legacy deleted accounts with stale emailRegistry entries', async () => {
  const { shouldSelfHealDeletedAccount } = await import('./authGate');

  assert.equal(
    shouldSelfHealDeletedAccount({
      intent: 'login',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      hasEmailRegistryEntry: true,
      allowSetupForUid: false,
    }),
    true,
  );
  assert.equal(
    shouldSelfHealDeletedAccount({
      intent: 'resume',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      hasEmailRegistryEntry: true,
      allowSetupForUid: false,
    }),
    true,
  );
  // Active or partially present accounts must never be auto-blocked.
  assert.equal(
    shouldSelfHealDeletedAccount({
      intent: 'login',
      presence: { hasAccountDoc: true, hasSecurityDoc: false },
      hasEmailRegistryEntry: true,
      allowSetupForUid: false,
    }),
    false,
  );
  // Interrupted fresh registrations without an emailRegistry marker stay untouched.
  assert.equal(
    shouldSelfHealDeletedAccount({
      intent: 'login',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      hasEmailRegistryEntry: false,
      allowSetupForUid: false,
    }),
    false,
  );
  // Explicit registration setup flow is never treated as deleted.
  assert.equal(
    shouldSelfHealDeletedAccount({
      intent: 'register',
      presence: { hasAccountDoc: false, hasSecurityDoc: false },
      hasEmailRegistryEntry: true,
      allowSetupForUid: true,
    }),
    false,
  );
});
