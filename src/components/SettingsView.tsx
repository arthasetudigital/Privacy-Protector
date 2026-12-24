import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Database,
  Download,
  HelpCircle,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { updatePassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { getOrCreateDeviceIdentity, saveLocalPinWrap } from '../lib/localSecureStorage';
import {
  currentUserHasPasswordProvider,
  type CloudAccountRecord,
} from '../lib/cloudVaultStore';
import { downloadTextFile } from '../lib/safeActions';
import { getStorageQuotaEstimate } from '../lib/vaultDb';
import {
  createEncryptedBackupBundle,
  decryptEncryptedBackupBundle,
  DEFAULT_ARGON2_PARAMS,
  wrapDekWithPassword,
  wrapDekWithPinAndDeviceSecret,
  type EncryptedBackupEnvelope,
} from '../shared/crypto';
import { getCopy, LANGUAGE_OPTIONS } from '../shared/i18n';
import { fmt, getUiCopy } from '../shared/uiCopy';
import type {
  DecryptedVaultItem,
  Language,
  ThemeMode,
  UserProfile,
  UserSecurity,
} from '../shared/types';
import { isValidBirthDate, isValidPhone, isValidPin6 } from '../shared/validation';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  lang: Language;
  theme: ThemeMode;
  profile: UserProfile;
  account: CloudAccountRecord | null;
  security: UserSecurity;
  dek: Uint8Array<ArrayBuffer>;
  items: DecryptedVaultItem[];
  onUpdateProfile: (patch: Omit<UserProfile, 'uid'>) => Promise<void>;
  onUpdateIdentityRecovery: (input: {
    fullName: string;
    birthDate: string;
    phone: string;
    questions: [string, string, string];
    answers: [string, string, string];
  }) => Promise<void>;
  onChangeMasterPassword: (
    bundle: Awaited<ReturnType<typeof wrapDekWithPassword>>,
  ) => Promise<void>;
  onUpdatePin: (pinSalt: string, pinEnabled: boolean) => Promise<void>;
  onRegenerateRecoveryKey: () => Promise<void>;
  onImportBackupItems: (
    decryptedItems: Array<{
      accountName: string;
      category: string;
      accountType: string;
      websiteUrl: string;
      favorite: boolean;
      folder: string;
      tags: string[];
      logoDataUrl: string;
      passwordChangedAt: number;
      lastUsedAt: number;
      deletedAt: number;
      payload: DecryptedVaultItem['payload'];
    }>,
  ) => Promise<number>;
  onDeleteAccount: (password?: string) => Promise<void>;
  onSetTheme: (theme: ThemeMode) => void;
  onSetLang: (lang: Language) => void;
  onSignOut: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

async function compressProfilePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 200;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas unavailable');
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.82);
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  theme,
  profile,
  account,
  security,
  dek,
  items,
  onUpdateProfile,
  onUpdateIdentityRecovery,
  onChangeMasterPassword,
  onUpdatePin,
  onRegenerateRecoveryKey,
  onImportBackupItems,
  onDeleteAccount,
  onSetTheme,
  onSetLang,
  onSignOut,
  onToast,
}) => {
  const t = getCopy(lang);
  const st = getUiCopy(lang).settingsExt;
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [birthDate, setBirthDate] = useState(profile.birthDate || account?.birthDate || '');
  const [photoDataUrl, setPhotoDataUrl] = useState(profile.photoDataUrl);
  const [autoLockMinutes, setAutoLockMinutes] = useState(profile.autoLockMinutes);
  const [clipboardClearSeconds, setClipboardClearSeconds] = useState(profile.clipboardClearSeconds);

  const [newMasterPwd, setNewMasterPwd] = useState('');
  const [confirmMasterPwd, setConfirmMasterPwd] = useState('');
  const [newPin, setNewPin] = useState('');

  // Security questions re-wrap state
  const [sqQuestions, setSqQuestions] = useState<[string, string, string]>(() =>
    account?.securityQuestions
      ? ([...account.securityQuestions] as [string, string, string])
      : ['', '', ''],
  );
  const [sqAnswers, setSqAnswers] = useState<[string, string, string]>(['', '', '']);

  // Storage & Encrypted Backup state
  const [storageInfo, setStorageInfo] = useState<{
    usageBytes: number;
    quotaBytes: number;
    persisted: boolean;
    engine: 'indexeddb' | 'memory';
  } | null>(null);
  const [backupPassword, setBackupPassword] = useState('');
  const [restorePassword, setRestorePassword] = useState('');
  const [pendingBackupFile, setPendingBackupFile] = useState<EncryptedBackupEnvelope | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'about' | null>(null);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const needsPasswordReauth = deleteAccountOpen && currentUserHasPasswordProvider();

  useEffect(() => {
    setFullName(profile.fullName);
    setPhone(profile.phone);
    setBirthDate(profile.birthDate || account?.birthDate || '');
    setPhotoDataUrl(profile.photoDataUrl);
  }, [profile, account]);

  useEffect(() => {
    if (account?.securityQuestions) {
      setSqQuestions([...account.securityQuestions] as [string, string, string]);
    }
  }, [account]);

  useEffect(() => {
    let active = true;
    void getStorageQuotaEstimate().then((est) => {
      if (active) setStorageInfo(est);
    });
    return () => {
      active = false;
    };
  }, [items.length]);

  useEffect(() => {
    if (!legalModal && !deleteAccountOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLegalModal(null);
        setDeleteAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legalModal, deleteAccountOpen]);

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProfilePhoto(file);
      setPhotoDataUrl(compressed);
    } catch {
      onToast('error', st.photoFailed);
    }
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (birthDate && !isValidBirthDate(birthDate)) {
      onToast('error', st.invalidDob);
      return;
    }
    setBusy(true);
    try {
      const nameChanged = fullName.trim() !== (account?.fullName ?? profile.fullName);
      const phoneChanged = phone.trim() !== (account?.phone ?? profile.phone);
      const dobChanged = birthDate.trim() !== (account?.birthDate ?? profile.birthDate ?? '');

      await onUpdateProfile({
        fullName: fullName.trim() || profile.fullName,
        email: profile.email,
        phone: phone.trim(),
        birthDate: birthDate.trim(),
        photoDataUrl,
        language: lang,
        theme,
        autoLockMinutes,
        clipboardClearSeconds,
        notifyNewLogin: false,
        notifySecurityAlerts: false,
        notifyBackupReminder: false,
      });

      if (nameChanged || phoneChanged || dobChanged) {
        onToast('info', st.profileSavedSyncHint);
      } else {
        onToast('success', st.profileSaved);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSecurityQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2 || !isValidPhone(phone) || !isValidBirthDate(birthDate)) {
      onToast('error', st.sqInvalidProfile);
      return;
    }
    if (sqQuestions.some((q) => q.trim().length < 4) || sqAnswers.some((a) => !a.trim())) {
      onToast('error', st.sqIncomplete);
      return;
    }
    setBusy(true);
    try {
      await onUpdateIdentityRecovery({
        fullName,
        birthDate,
        phone,
        questions: sqQuestions,
        answers: sqAnswers,
      });
      setSqAnswers(['', '', '']);
      onToast('success', st.sqSynced);
    } finally {
      setBusy(false);
    }
  };

  const handleMasterPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMasterPwd.length < 8 || newMasterPwd !== confirmMasterPwd) {
      onToast('error', st.masterPwdMinMismatch);
      return;
    }
    setBusy(true);
    try {
      const user = auth.currentUser;
      const hasPasswordProvider = user?.providerData?.some((p) => p.providerId === 'password');
      let authSynced = false;
      if (user && hasPasswordProvider) {
        try {
          await updatePassword(user, newMasterPwd);
          authSynced = true;
        } catch (err) {
          const code =
            err && typeof err === 'object' && 'code' in err
              ? String((err as { code: string }).code)
              : '';
          if (code === 'auth/requires-recent-login') {
            onToast('info', st.requiresRecentLogin);
            return;
          }
        }
      }

      const wrapped = await wrapDekWithPassword(dek, newMasterPwd, DEFAULT_ARGON2_PARAMS);
      await onChangeMasterPassword(wrapped);

      setNewMasterPwd('');
      setConfirmMasterPwd('');
      onToast('success', authSynced ? st.masterPwdSynced : st.masterPwdUpdated);
    } finally {
      setBusy(false);
    }
  };

  const handlePinUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPin6(newPin)) {
      onToast('error', st.pin6);
      return;
    }
    setBusy(true);
    try {
      const dev = await getOrCreateDeviceIdentity();
      const pinWrap = await wrapDekWithPinAndDeviceSecret(dek, newPin, dev.deviceSecret);
      await saveLocalPinWrap({
        uid: profile.uid,
        deviceId: dev.deviceId,
        deviceSecret: dev.deviceSecret,
        pinSalt: pinWrap.pinSalt,
        ciphertext: pinWrap.ciphertext,
        iv: pinWrap.iv,
        updatedAt: Date.now(),
      });
      await onUpdatePin(pinWrap.pinSalt, true);
      setNewPin('');
      onToast('success', st.pinUpdated);
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (backupPassword.length < 8) {
      onToast('error', st.backupPwdMin);
      return;
    }
    setBusy(true);
    try {
      const portableItems = items.map((item) => ({
        accountName: item.accountName,
        category: item.category,
        accountType: item.accountType,
        websiteUrl: item.websiteUrl,
        favorite: item.favorite,
        folder: item.folder,
        tags: item.tags,
        logoDataUrl: item.logoDataUrl,
        passwordChangedAt: item.passwordChangedAt,
        lastUsedAt: item.lastUsedAt,
        deletedAt: item.deletedAt,
        payload: item.payload,
      }));
      const bundle = await createEncryptedBackupBundle(
        { items: portableItems, notes: [] },
        backupPassword,
        DEFAULT_ARGON2_PARAMS,
      );
      const stamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(
        `privacy-protector-backup-${stamp}.json`,
        JSON.stringify(bundle, null, 2),
        'application/json;charset=utf-8',
      );
      setBackupPassword('');
      onToast('success', fmt(st.backupDownloaded, { n: portableItems.length }));
    } catch {
      onToast('error', st.backupFailed);
    } finally {
      setBusy(false);
    }
  };

  const handlePickBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as EncryptedBackupEnvelope;
        if (parsed.format !== 'privacy-protector-backup-v1') {
          onToast('error', st.backupFormatInvalid);
          return;
        }
        setPendingBackupFile(parsed);
        setRestorePassword('');
      } catch {
        onToast('error', st.backupCorrupted);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRestoreBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBackupFile || !restorePassword) return;
    setBusy(true);
    try {
      const decrypted = await decryptEncryptedBackupBundle<{
        items: Array<{
          accountName: string;
          category: string;
          accountType: string;
          websiteUrl: string;
          favorite: boolean;
          folder: string;
          tags: string[];
          logoDataUrl: string;
          passwordChangedAt: number;
          lastUsedAt: number;
          deletedAt: number;
          payload: DecryptedVaultItem['payload'];
        }>;
      }>(pendingBackupFile, restorePassword);
      const count = await onImportBackupItems(decrypted.items || []);
      setPendingBackupFile(null);
      setRestorePassword('');
      onToast('success', fmt(st.backupRestored, { n: count }));
    } catch {
      onToast('error', st.backupRestoreFailed);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full min-h-[42px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-sm focus:outline-none focus:border-[#15803D] transition-colors';

  const confirmPhrase = st.deleteConfirmWord;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">{t.settings.title}</h2>
        <PWAInstallButton lang={lang} compact />
      </div>

      {/* Profile & Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-5"
      >
        <h3 className="font-display text-base font-bold">{t.settings.profileSection}</h3>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] overflow-hidden flex items-center justify-center shrink-0">
            {photoDataUrl ? (
              <img src={photoDataUrl} alt={fullName} className="w-full h-full object-cover" />
            ) : (
              <span className="font-display font-bold text-lg text-[#15803D]">
                {fullName.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <label className="min-h-[38px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:border-[#15803D]">
            <Upload className="w-3.5 h-3.5 text-[#15803D]" />
            <span>{st.uploadPhoto}</span>
            <input type="file" accept="image/*" onChange={(e) => void handlePhoto(e)} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="st-name" className="block text-xs font-medium mb-1">
              {st.fullName}
            </label>
            <input
              id="st-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="st-email" className="block text-xs font-medium mb-1">
              {t.auth.email}
            </label>
            <input
              id="st-email"
              type="email"
              value={profile.email}
              disabled
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-neutral-100 dark:bg-[#0E1411] text-sm text-neutral-500 dark:text-neutral-400 cursor-not-allowed"
            />
          </div>
          <div>
            <label htmlFor="st-phone" className="block text-xs font-medium mb-1">
              {t.auth.phone}
            </label>
            <input
              id="st-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="st-dob" className="block text-xs font-medium mb-1">
              {st.dateOfBirth}
            </label>
            <input
              id="st-dob"
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="st-autolock" className="block text-xs font-medium mb-1">
              {t.settings.autoLock}
            </label>
            <select
              id="st-autolock"
              value={autoLockMinutes}
              onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
              className={inputClass}
            >
              {[5, 15, 30, 60].map((m) => (
                <option key={m} value={m}>
                  {m} {st.minutesUnit}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="st-clip" className="block text-xs font-medium mb-1">
              {t.settings.clipboardTimeout}
            </label>
            <select
              id="st-clip"
              value={clipboardClearSeconds}
              onChange={(e) => setClipboardClearSeconds(Number(e.target.value))}
              className={inputClass}
            >
              {[15, 30, 60, 120].map((s) => (
                <option key={s} value={s}>
                  {s} {st.secondsUnit}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSetTheme(theme === 'dark' ? 'light' : 'dark')}
              className="min-h-[42px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-[#4ADE80]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#15803D]" />
              )}
              <span>
                {t.settings.theme}: {theme === 'dark' ? t.settings.dark : t.settings.light}
              </span>
            </button>
            <div className="flex items-center gap-2">
              <label htmlFor="st-language" className="text-xs font-semibold shrink-0">
                {t.settings.language}:
              </label>
              <select
                id="st-language"
                value={lang}
                onChange={(e) => onSetLang(e.target.value as Language)}
                className={inputClass}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.shortCode})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="min-h-[42px] px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          {t.settings.saveProfile}
        </button>
      </form>

      {/* Cloud Sync & Encrypted Backup */}
      <section className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#15803D] dark:text-[#4ADE80]" />
            <h3 className="font-display text-base font-bold">{st.cloudSyncTitle}</h3>
          </div>
          {storageInfo && (
            <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
              Firestore Cloud
              {storageInfo.engine === 'indexeddb' ? st.localPinBadge : ''}
            </span>
          )}
        </div>

        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {fmt(st.cloudSyncDesc, { n: items.length })}
        </p>

        {storageInfo?.engine === 'memory' && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            {st.indexedDbBlocked}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <form onSubmit={handleExportBackup} className="rounded-xl border border-neutral-200 dark:border-[#24322A] p-4 space-y-3">
            <p className="text-xs font-bold">{st.exportTitle}</p>
            <input
              type="password"
              autoComplete="new-password"
              value={backupPassword}
              onChange={(e) => setBackupPassword(e.target.value)}
              placeholder={st.backupPwdPlaceholder}
              className={inputClass}
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[40px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{st.exportBtn}</span>
            </button>
          </form>

          <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] p-4 space-y-3">
            <p className="text-xs font-bold">{st.importTitle}</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handlePickBackupFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-[#15803D]" />
              <span>
                {pendingBackupFile
                  ? fmt(st.fileSelected, { n: pendingBackupFile.itemCount })
                  : st.chooseBackupFile}
              </span>
            </button>

            {pendingBackupFile && (
              <form onSubmit={handleRestoreBackup} className="space-y-2.5">
                <input
                  type="password"
                  autoComplete="new-password"
                  value={restorePassword}
                  onChange={(e) => setRestorePassword(e.target.value)}
                  placeholder={st.restorePwdPlaceholder}
                  className={inputClass}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[38px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {st.restoreNow}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Vault Security: Master Password, PIN & Recovery Key */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleMasterPasswordChange}
          className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-3"
        >
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold">{t.settings.changeMasterPassword}</h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {st.masterPwdSyncNote}
            </p>
          </div>
          <input
            type="password"
            autoComplete="new-password"
            value={newMasterPwd}
            onChange={(e) => setNewMasterPwd(e.target.value)}
            placeholder={st.newMasterPwdPlaceholder}
            className={inputClass}
          />
          <input
            type="password"
            autoComplete="new-password"
            value={confirmMasterPwd}
            onChange={(e) => setConfirmMasterPwd(e.target.value)}
            placeholder={t.auth.confirmMasterPassword}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#15803D]" />
            <span>{t.settings.changeMasterPassword}</span>
          </button>
        </form>

        <form
          onSubmit={handlePinUpdate}
          className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-3"
        >
          <h3 className="font-display text-base font-bold">{t.settings.changePin}</h3>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••••"
            aria-label={t.settings.changePin}
            className={`${inputClass} font-mono tracking-widest`}
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold transition-colors"
          >
            {t.settings.changePin}
          </button>

          <div className="pt-3 border-t border-neutral-200 dark:border-[#1E2B24] space-y-2">
            <p className="text-xs font-semibold">{st.recoveryKeyLabel}</p>
            <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              {security.recoveryKeyHint || 'PP-••••'}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onRegenerateRecoveryKey()}
              className="min-h-[38px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#15803D]" />
              <span>{st.regenerateRecoveryKey}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Sync Security Questions & Identity Recovery */}
      <form
        onSubmit={handleUpdateSecurityQuestions}
        className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
          <h3 className="font-display text-base font-bold">{st.sqCardTitle}</h3>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          {st.sqCardDesc}
        </p>

        <div className="space-y-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={sqQuestions[idx]}
                onChange={(e) => {
                  const next = [...sqQuestions] as [string, string, string];
                  next[idx] = e.target.value;
                  setSqQuestions(next);
                }}
                placeholder={fmt(st.sqQuestionPlaceholder, { n: idx + 1 })}
                aria-label={fmt(st.sqQuestionPlaceholder, { n: idx + 1 })}
                className={inputClass}
              />
              <input
                type="text"
                value={sqAnswers[idx]}
                onChange={(e) => {
                  const next = [...sqAnswers] as [string, string, string];
                  next[idx] = e.target.value;
                  setSqAnswers(next);
                }}
                placeholder={fmt(st.sqAnswerPlaceholder, { n: idx + 1 })}
                aria-label={fmt(st.sqAnswerPlaceholder, { n: idx + 1 })}
                className={inputClass}
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold transition-colors"
        >
          {st.sqSaveBtn}
        </button>
      </form>

      {/* Legal, Logout & Danger Zone */}
      <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#15803D]">
              {t.settings.privacyPolicy}
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#15803D]">
              {t.settings.termsOfService}
            </button>
            <button type="button" onClick={() => setLegalModal('about')} className="hover:text-[#15803D]">
              {t.settings.about}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteAccountOpen(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{st.deleteAccountBtn}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.auth.logout}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Legal Info Modal */}
      <AnimatePresence>
        {legalModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
            role="dialog"
            aria-modal="true"
            onClick={() => setLegalModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {legalModal === 'privacy'
                    ? t.settings.privacyPolicy
                    : legalModal === 'terms'
                      ? t.settings.termsOfService
                      : t.settings.about}
                </h3>
                <button type="button" onClick={() => setLegalModal(null)} aria-label={t.common.close}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {legalModal === 'privacy' && st.privacyBody}
                {legalModal === 'terms' && st.termsBody}
                {legalModal === 'about' &&
                  `${t.brandName} — ${t.tagline} ${t.copyright}`}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Cloud Account Confirmation */}
      <AnimatePresence>
        {deleteAccountOpen && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60"
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!deleteBusy) {
                setDeleteAccountOpen(false);
                setDeleteConfirmText('');
                setDeletePassword('');
                setDeleteError('');
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full rounded-2xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#151D19] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <h3 className="font-display text-lg font-bold">{st.deleteAccountTitle}</h3>
                </div>
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => {
                    setDeleteAccountOpen(false);
                    setDeleteConfirmText('');
                    setDeletePassword('');
                    setDeleteError('');
                  }}
                  aria-label={t.common.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {fmt(st.deleteAccountBody, {
                  email: profile.email,
                  n: items.length,
                  phrase: confirmPhrase,
                })}
              </p>

              {needsPasswordReauth ? (
                <div className="space-y-1.5">
                  <label htmlFor="delete-account-password" className="block text-xs font-medium">
                    {st.deletePasswordLabel}
                  </label>
                  <input
                    id="delete-account-password"
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value);
                      if (deleteError) setDeleteError('');
                    }}
                    placeholder={st.deletePasswordPlaceholder}
                    className={inputClass}
                  />
                </div>
              ) : (
                <p className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/35 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                  {st.deleteReauthGoogleHint}
                </p>
              )}

              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={confirmPhrase}
                className={inputClass}
              />

              {deleteError && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => {
                    setDeleteAccountOpen(false);
                    setDeleteConfirmText('');
                    setDeletePassword('');
                    setDeleteError('');
                  }}
                  className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] text-xs font-semibold disabled:opacity-50"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={
                    deleteConfirmText.trim().toUpperCase() !== confirmPhrase ||
                    (needsPasswordReauth && !deletePassword) ||
                    busy ||
                    deleteBusy
                  }
                  onClick={async () => {
                    if (needsPasswordReauth && !deletePassword) {
                      setDeleteError(st.deletePasswordRequired);
                      return;
                    }
                    setDeleteError('');
                    setDeleteBusy(true);
                    try {
                      await onDeleteAccount(needsPasswordReauth ? deletePassword : undefined);
                      setDeleteAccountOpen(false);
                      setDeleteConfirmText('');
                      setDeletePassword('');
                    } catch (err) {
                      const code =
                        err && typeof err === 'object' && 'code' in err
                          ? String((err as { code: string }).code)
                          : '';
                      if (
                        code === 'auth/wrong-password' ||
                        code === 'auth/invalid-credential' ||
                        code === 'app/password-required'
                      ) {
                        setDeleteError(st.deleteWrongPassword);
                      } else if (
                        code === 'auth/popup-closed-by-user' ||
                        code === 'auth/cancelled-popup-request'
                      ) {
                        setDeleteError(st.deletePopupClosed);
                      } else {
                        setDeleteError(st.deleteFailed);
                      }
                    } finally {
                      setDeleteBusy(false);
                    }
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white text-xs font-semibold"
                >
                  {deleteBusy ? st.deletingBtn : st.deletePermanentlyBtn}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
