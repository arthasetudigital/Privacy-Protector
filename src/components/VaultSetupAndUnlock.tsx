import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Calendar,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import {
  initializeCloudVaultAccount,
  updateCloudSecurityMasterPassword,
  updateCloudSecurityPin,
  type CloudAccountRecord,
  type CloudAuthSession,
} from '../lib/cloudVaultStore';
import {
  clearLocalPinWrap,
  getLocalPinWrap,
  getOrCreateDeviceIdentity,
} from '../lib/localSecureStorage';
import {
  DEFAULT_ARGON2_PARAMS,
  evaluatePinAttempt,
  MAX_PIN_ATTEMPTS,
  unwrapDekWithIdentityQuestions,
  unwrapDekWithPassword,
  unwrapDekWithPinAndDeviceSecret,
  unwrapDekWithRecoveryKey,
  wrapDekWithPassword,
} from '../shared/crypto';
import { getCopy } from '../shared/i18n';
import { fmt, getUiCopy } from '../shared/uiCopy';
import type { Language, ThemeMode, UserProfile, UserSecurity } from '../shared/types';
import { isValidBirthDate, isValidPhone, isValidPin6 } from '../shared/validation';
import { BrandMark } from './BrandMark';
import { DiagonalWatermark } from './DiagonalWatermark';

interface VaultSetupAndUnlockProps {
  mode: 'setup' | 'unlock';
  session: CloudAuthSession;
  lang: Language;
  theme: ThemeMode;
  watermarkEnabled?: boolean;
  watermarkIntense?: boolean;
  account: CloudAccountRecord | null;
  security: UserSecurity | null;
  pendingSyncPassword?: string | null;
  passwordOutOfSync?: boolean;
  onUnlocked: (
    dek: Uint8Array<ArrayBuffer>,
    security: UserSecurity,
    account?: CloudAccountRecord,
    profile?: UserProfile,
    recoveryKey?: string,
  ) => void;
  onSecurityUpdated: (security: UserSecurity) => void;
  onSignOut: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const DEFAULT_QUESTIONS: Record<Language, [string, string, string]> = {
  id: [
    'Apa nama hewan peliharaan pertama Anda?',
    'Di kota mana Anda lahir?',
    'Apa nama sekolah dasar Anda?',
  ],
  en: [
    'What was the name of your first pet?',
    'In which city were you born?',
    'What was the name of your elementary school?',
  ],
  ru: [
    'Как звали вашего первого питомца?',
    'В каком городе вы родились?',
    'Как называлась ваша начальная школа?',
  ],
  zh: [
    '您的第一只宠物叫什么名字？',
    '您出生在哪个城市？',
    '您的小学名称是什么？',
  ],
  ar: [
    'ما اسم أول حيوان أليف لديك؟',
    'في أي مدينة وُلدت؟',
    'ما اسم مدرستك الابتدائية؟',
  ],
};

export const VaultSetupAndUnlock: React.FC<VaultSetupAndUnlockProps> = ({
  mode,
  session,
  lang,
  theme,
  watermarkEnabled = true,
  watermarkIntense = false,
  account,
  security,
  pendingSyncPassword = null,
  passwordOutOfSync = false,
  onUnlocked,
  onSecurityUpdated,
  onSignOut,
  onToast,
}) => {
  const t = getCopy(lang);
  const vg = getUiCopy(lang).vaultGate;
  const ae = getUiCopy(lang).authExt;
  const [unlockMode, setUnlockMode] = useState<'pin' | 'password' | 'questions' | 'recovery'>(
    'password',
  );
  const [unlockInput, setUnlockInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [hasLocalPin, setHasLocalPin] = useState(false);

  // Unlock via 3 security questions
  const [qName, setQName] = useState('');
  const [qDob, setQDob] = useState('');
  const [qPhone, setQPhone] = useState('');
  const [qAnswers, setQAnswers] = useState<[string, string, string]>(['', '', '']);

  // First-time cloud vault setup
  const [setupName, setSetupName] = useState(session.displayName || '');
  const [setupPhone, setSetupPhone] = useState('');
  const [setupDob, setSetupDob] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPin, setSetupPin] = useState('');
  const [setupQuestions, setSetupQuestions] = useState<[string, string, string]>(() => [
    ...DEFAULT_QUESTIONS[lang],
  ] as [string, string, string]);
  const [setupAnswers, setSetupAnswers] = useState<[string, string, string]>(['', '', '']);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (mode !== 'unlock' || !security) return;
    let active = true;
    (async () => {
      const localPin = await getLocalPinWrap(session.uid);
      if (!active) return;
      const pinUsable =
        Boolean(localPin) &&
        security.pinEnabled &&
        security.pinFailedAttempts < MAX_PIN_ATTEMPTS &&
        security.pinLockedUntil <= Date.now();
      setHasLocalPin(pinUsable);
      if (pinUsable) {
        setUnlockMode('pin');
      } else if (passwordOutOfSync) {
        setUnlockMode(account ? 'questions' : 'recovery');
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, security, session.uid, passwordOutOfSync, account]);

  const inputClass =
    'w-full min-h-[44px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F6F9F7]/90 dark:bg-[#0E1411]/90 text-[15px] sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15';

  // ---- First-Time Cloud Vault Setup ----
  if (mode === 'setup' || !security) {
    const handleSetupSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!setupName.trim()) {
        setErrorMsg(vg.nameRequired);
        return;
      }
      if (!isValidPhone(setupPhone)) {
        setErrorMsg(vg.phoneInvalid);
        return;
      }
      if (!isValidBirthDate(setupDob)) {
        setErrorMsg(vg.dobInvalid);
        return;
      }
      if (setupPassword.length < 8) {
        setErrorMsg(vg.masterPwdMin);
        return;
      }
      if (!isValidPin6(setupPin)) {
        setErrorMsg(vg.pin6);
        return;
      }
      if (setupQuestions.some((q) => q.trim().length < 3) || setupAnswers.some((a) => !a.trim())) {
        setErrorMsg(vg.completeQuestions);
        return;
      }

      setErrorMsg('');
      setBusy(true);
      try {
        const initialized = await initializeCloudVaultAccount({
          uid: session.uid,
          email: session.email,
          fullName: setupName.trim(),
          phone: setupPhone.trim(),
          birthDate: setupDob.trim(),
          photoDataUrl: '',
          masterPassword: setupPassword,
          pin: setupPin,
          questions: setupQuestions,
          answers: setupAnswers,
          language: lang,
          theme,
          purgeOrphaned: true,
        });
        onToast('success', vg.setupReadyToast);
        onUnlocked(
          initialized.dek,
          initialized.security,
          initialized.account,
          initialized.profile,
          initialized.recoveryKey,
        );
      } catch (err) {
        const raw = err instanceof Error ? err.message : '';
        const isPerm = raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied');
        setErrorMsg(isPerm ? vg.firestoreDenied : vg.setupFailed);
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="min-h-screen bg-transparent text-[#111915] dark:text-[#EEF4F0] flex flex-col items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white/92 dark:bg-[#151D19]/92 p-6 sm:p-8 shadow-sm"
        >
          <DiagonalWatermark
            variant="card"
            enabled={watermarkEnabled}
            intense={watermarkIntense}
          />
          <div className="relative z-10 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <BrandMark size={34} />
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold truncate">
                    {session.displayName || session.email}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {session.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[38px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-red-400 hover:text-red-600 transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.auth.logout}</span>
              </button>
            </div>

            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold">{vg.setupTitle}</h1>
              <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                {vg.setupSubtitle}
              </p>
            </div>

            <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 flex items-start gap-2 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <p className="text-xs font-semibold">{t.auth.rememberWarning}</p>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/35 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSetupSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">{ae.fullName}</label>
                  <input
                    type="text"
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder={ae.namePlaceholder}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.auth.phone}</label>
                  <input
                    type="tel"
                    value={setupPhone}
                    onChange={(e) => setSetupPhone(e.target.value)}
                    placeholder="081234567890"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{ae.dateOfBirth}</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-neutral-400 absolute start-3 top-3 pointer-events-none" />
                    <input
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={setupDob}
                      onChange={(e) => setSetupDob(e.target.value)}
                      className={`${inputClass} ps-9`}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    {vg.vaultMasterPassword}
                  </label>
                  <input
                    type="password"
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder={ae.min8Chars}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.auth.pin6}</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={setupPin}
                    onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className={`${inputClass} font-mono tracking-widest`}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-200 dark:border-[#1E2B24] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <HelpCircle className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                  <span>{vg.customQuestionsTitle}</span>
                </div>
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="space-y-1.5">
                    <input
                      type="text"
                      value={setupQuestions[idx]}
                      onChange={(e) => {
                        const next = [...setupQuestions] as [string, string, string];
                        next[idx] = e.target.value;
                        setSetupQuestions(next);
                      }}
                      placeholder={fmt(vg.questionPlaceholder, { n: idx + 1 })}
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={setupAnswers[idx]}
                      onChange={(e) => {
                        const next = [...setupAnswers] as [string, string, string];
                        next[idx] = e.target.value;
                        setSetupAnswers(next);
                      }}
                      placeholder={fmt(vg.answerPlaceholder, { n: idx + 1 })}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {busy ? t.common.loading : vg.activateVault}
              </button>
            </form>
          </div>
        </motion.div>
        <p className="mt-6 text-xs text-neutral-500 dark:text-neutral-400 text-center">
          {t.copyright}
        </p>
      </div>
    );
  }

  const finalizeUnlock = async (
    dek: Uint8Array<ArrayBuffer>,
    activeSecurity: UserSecurity,
    baseSuccessToast?: string,
  ) => {
    if (pendingSyncPassword && passwordOutOfSync) {
      try {
        const rewrapped = await wrapDekWithPassword(
          dek,
          pendingSyncPassword,
          DEFAULT_ARGON2_PARAMS,
        );
        const synced = await updateCloudSecurityMasterPassword(
          session.uid,
          activeSecurity,
          rewrapped,
        );
        onToast('success', vg.syncSuccessToast);
        onUnlocked(dek, synced);
        return;
      } catch {
        onToast('info', vg.syncFailedToast);
      }
    } else if (baseSuccessToast) {
      onToast('success', baseSuccessToast);
    }
    onUnlocked(dek, activeSecurity);
  };

  // ---- Returning User Vault Unlock ----
  const handleUnlockPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockInput) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const dek = await unwrapDekWithPassword(unlockInput, {
        kdfAlgorithm: security.kdfAlgorithm,
        kdfSalt: security.kdfSalt,
        kdfMemory: security.kdfMemory,
        kdfIterations: security.kdfIterations,
        kdfParallelism: security.kdfParallelism,
        wrappedDekCiphertext: security.wrappedDekCiphertext,
        wrappedDekIv: security.wrappedDekIv,
      });
      const updated = await updateCloudSecurityPin(session.uid, security, {
        pinFailedAttempts: 0,
        pinLockedUntil: 0,
      });
      await finalizeUnlock(dek, updated);
    } catch {
      setErrorMsg(vg.unlockPwdMismatch);
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPin6(pinInput)) {
      setErrorMsg(vg.pinMustBe6);
      return;
    }
    setErrorMsg('');
    setBusy(true);
    try {
      const localPin = await getLocalPinWrap(session.uid);
      if (!localPin) {
        setHasLocalPin(false);
        setUnlockMode('password');
        setErrorMsg(vg.localPinMissing);
        return;
      }
      const device = await getOrCreateDeviceIdentity();
      const dek = await unwrapDekWithPinAndDeviceSecret(
        pinInput,
        device.deviceSecret,
        localPin.pinSalt,
        localPin.ciphertext,
        localPin.iv,
      );
      const updated = await updateCloudSecurityPin(session.uid, security, {
        pinFailedAttempts: 0,
        pinLockedUntil: 0,
      });
      await finalizeUnlock(dek, updated);
    } catch {
      const next = evaluatePinAttempt(
        {
          failedAttempts: security.pinFailedAttempts,
          lockedUntil: security.pinLockedUntil,
        },
        false,
      );
      if (next.wipedLocalWrap) {
        await clearLocalPinWrap(session.uid);
        setHasLocalPin(false);
        setUnlockMode('password');
      }
      const patched = await updateCloudSecurityPin(session.uid, security, {
        pinFailedAttempts: next.failedAttempts,
        pinLockedUntil: next.lockedUntil,
      });
      onSecurityUpdated(patched);
      setErrorMsg(
        next.wipedLocalWrap
          ? vg.pinWiped
          : fmt(vg.pinWrongRemaining, { n: Math.max(0, MAX_PIN_ATTEMPTS - next.failedAttempts) }),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const dek = await unwrapDekWithIdentityQuestions(
        { fullName: qName, birthDate: qDob, phone: qPhone, answers: qAnswers },
        account.identityRecoveryBundle,
      );
      await finalizeUnlock(dek, security, vg.identityVerified);
    } catch {
      setErrorMsg(vg.identityMismatch);
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryInput.trim()) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const dek = await unwrapDekWithRecoveryKey(
        recoveryInput.trim(),
        security.recoveryWrappedDekCiphertext,
        security.recoveryWrappedDekIv,
      );
      await finalizeUnlock(dek, security, vg.vaultRecovered);
    } catch {
      setErrorMsg(vg.invalidRecoveryKey);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-[#111915] dark:text-[#EEF4F0] flex flex-col items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden w-full max-w-md rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white/92 dark:bg-[#151D19]/92 p-6 sm:p-8 shadow-sm"
      >
        <DiagonalWatermark
          variant="card"
          enabled={watermarkEnabled}
          intense={watermarkIntense}
        />

        <div className="relative z-10 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandMark size={34} />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold truncate">
                  {account?.fullName || session.displayName}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {session.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              aria-label={t.auth.logout}
              className="min-h-[38px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.auth.logout}</span>
            </button>
          </div>

          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold">
              {t.auth.vaultUnlockTitle}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
              {vg.unlockSubtitle}
            </p>
          </div>

          {passwordOutOfSync && (
            <div
              role="status"
              data-testid="vault-sync-banner"
              className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-3 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5 leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="space-y-0.5">
                <p className="font-bold">{vg.syncBannerTitle}</p>
                <p>{vg.syncBannerBody}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EEF3F0]/95 dark:bg-[#0E1411]/95">
            {(
              [
                ['pin', vg.tabPin, !hasLocalPin],
                ['password', passwordOutOfSync ? vg.tabOld : vg.tabPass, false],
                ['questions', vg.tabQa, !account],
                ['recovery', vg.tabKey, false],
              ] as const
            ).map(([id, label, disabled]) => (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setUnlockMode(id);
                  setErrorMsg('');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors disabled:opacity-35 ${
                  unlockMode === id
                    ? 'bg-[#15803D] text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111915] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/35 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {unlockMode === 'pin' && (
            <form onSubmit={handleUnlockPin} className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                aria-label="PIN 6 Digit"
                className={`${inputClass} text-center font-mono text-lg tracking-[0.5em]`}
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{busy ? t.common.loading : t.auth.unlockWithPin}</span>
              </button>
            </form>
          )}

          {unlockMode === 'password' && (
            <form onSubmit={handleUnlockPassword} className="space-y-4">
              <input
                type="password"
                value={unlockInput}
                onChange={(e) => setUnlockInput(e.target.value)}
                placeholder={passwordOutOfSync ? vg.oldPwdPlaceholder : vg.masterPwdPlaceholder}
                aria-label={t.auth.password}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                <span>{busy ? t.common.loading : t.auth.unlockWithPassword}</span>
              </button>
            </form>
          )}

          {unlockMode === 'questions' && account && (
            <form onSubmit={handleUnlockQuestions} className="space-y-3">
              <input
                type="text"
                value={qName}
                onChange={(e) => setQName(e.target.value)}
                placeholder={vg.regNamePlaceholder}
                className={inputClass}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="date"
                  value={qDob}
                  onChange={(e) => setQDob(e.target.value)}
                  className={inputClass}
                />
                <input
                  type="tel"
                  value={qPhone}
                  onChange={(e) => setQPhone(e.target.value)}
                  placeholder="0812..."
                  className={inputClass}
                />
              </div>
              {account.securityQuestions.map((question, idx) => (
                <div key={idx} className="space-y-1">
                  <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {question}
                  </p>
                  <input
                    type="text"
                    value={qAnswers[idx]}
                    onChange={(e) => {
                      const next = [...qAnswers] as [string, string, string];
                      next[idx] = e.target.value;
                      setQAnswers(next);
                    }}
                    placeholder={fmt(vg.answerPlaceholder, { n: idx + 1 })}
                    className={inputClass}
                  />
                </div>
              ))}
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
              >
                {busy ? t.common.loading : vg.verifyAndUnlock}
              </button>
            </form>
          )}

          {unlockMode === 'recovery' && (
            <form onSubmit={handleUnlockRecovery} className="space-y-4">
              <input
                type="text"
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value)}
                placeholder="PP-XXXX-XXXX-XXXX..."
                aria-label="Recovery Key"
                className={`${inputClass} font-mono`}
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
              >
                {busy ? t.common.loading : t.auth.unlockWithRecovery}
              </button>
            </form>
          )}
        </div>
      </motion.div>
      <p className="mt-6 text-xs text-neutral-500 dark:text-neutral-400 text-center">
        {t.copyright}
      </p>
    </div>
  );
};
