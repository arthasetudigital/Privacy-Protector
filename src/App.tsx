import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { AppShell, type AppSection } from './components/AppShell';
import { AuthPortal } from './components/AuthPortal';
import { CopyProtectionGuard } from './components/CopyProtectionGuard';
import { DashboardView } from './components/DashboardView';
import { DiagonalWatermark } from './components/DiagonalWatermark';
import { EmailActionHandler } from './components/EmailActionHandler';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GeneratorView } from './components/GeneratorView';
import { ItemPinPromptModal } from './components/ItemPinPromptModal';
import { RecoveryKeyModal } from './components/RecoveryKeyModal';
import { SecurityCenterView } from './components/SecurityCenterView';
import { SettingsView } from './components/SettingsView';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import { VaultItemModal, type VaultItemFormValues } from './components/VaultItemModal';
import { VaultItemViewModal } from './components/VaultItemViewModal';
import { VaultSetupAndUnlock } from './components/VaultSetupAndUnlock';
import { VaultView } from './components/VaultView';
import {
  createCloudCategory,
  createCloudVaultItem,
  deleteCloudAccountCompletely,
  deleteCloudCategory,
  deleteCloudVaultItem,
  importCloudVaultItemsBulk,
  listAndSeedCloudCategories,
  listCloudSecurityReports,
  listCloudVaultItems,
  loadCloudAccountAndSecurity,
  regenerateCloudRecoveryKey,
  saveCloudSecurityReport,
  setCloudVaultItemDeletedAt,
  toggleCloudVaultItemFavorite,
  touchCloudVaultItemLastUsed,
  updateCloudIdentityRecovery,
  updateCloudProfile,
  updateCloudSecurityMasterPassword,
  updateCloudSecurityPin,
  updateCloudVaultItemFull,
  type CloudAccountRecord,
  type CloudAuthSession,
  type SavedSecurityReport,
} from './lib/cloudVaultStore';
import { auth } from './lib/firebase';
import {
  checkEmailDeletedInRegistry,
  checkEmailRegisteredInRegistry,
  ensureEmailRegistryEntry,
  finalizeOrphanedDeletedEmail,
} from './lib/emailRegistry';
import { safeCopyText } from './lib/safeActions';
import {
  DEFAULT_SECURITY_SHIELD_SETTINGS,
  loadSecurityShieldSettings,
} from './lib/securityShieldStore';
import {
  computePasswordFingerprint,
  decryptJsonWithDek,
  encryptJsonWithDek,
  unwrapDekWithPassword,
} from './shared/crypto';
import { evaluateSignInGate, shouldSelfHealDeletedAccount } from './shared/authGate';
import { parseEmailActionFromUrl, type EmailActionMode } from './shared/emailAction';
import { getCopy, isLanguage, isRtlLanguage } from './shared/i18n';
import { fmt, getUiCopy } from './shared/uiCopy';
import { analyzeVaultSecurityLocal, evaluatePasswordStrengthLocal } from './shared/securityAnalyzer';
import type {
  DecryptedVaultItem,
  DecryptedVaultPayload,
  Language,
  ThemeMode,
  UserProfile,
  UserSecurity,
  VaultCategoryRecord,
} from './shared/types';

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<CloudAuthSession | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);

  const [initialEmailAction, setInitialEmailAction] = useState<{
    mode: EmailActionMode;
    oobCode: string;
  } | null>(() => {
    const parsed = parseEmailActionFromUrl(window.location.pathname, window.location.search);
    if (parsed.kind === 'action') {
      return { mode: parsed.mode, oobCode: parsed.oobCode };
    }
    return null;
  });
  const [authNotice, setAuthNotice] = useState<{ type: 'success' | 'info'; text: string } | null>(
    () => {
      const parsed = parseEmailActionFromUrl(window.location.pathname, window.location.search);
      if (parsed.kind === 'return') {
        const rawLang = localStorage.getItem('pp_lang');
        const savedLang: Language = isLanguage(rawLang) ? rawLang : 'id';
        const resetMessages: Record<Language, string> = {
          id: 'Kata sandi berhasil diperbarui melalui PT Artha Digital Works. Silakan masuk dengan kata sandi baru Anda.',
          en: 'Password updated via PT Artha Digital Works. Please sign in with your new password.',
          ru: 'Пароль успешно обновлён через PT Artha Digital Works. Войдите с новым паролем.',
          zh: '已通过 PT Artha Digital Works 更新密码，请使用新密码登录。',
          ar: 'تم تحديث كلمة المرور عبر PT Artha Digital Works. يرجى تسجيل الدخول بكلمة المرور الجديدة.',
        };
        const verifyMessages: Record<Language, string> = {
          id: 'Email Anda berhasil diverifikasi oleh PT Artha Digital Works. Silakan lanjut masuk ke brankas Anda.',
          en: 'Your email has been verified by PT Artha Digital Works. Please sign in to continue.',
          ru: 'Ваш email подтверждён PT Artha Digital Works. Пожалуйста, войдите в хранилище.',
          zh: '您的邮箱已通过 PT Artha Digital Works 验证，请登录以继续使用。',
          ar: 'تم التحقق من بريدك الإلكتروني عبر PT Artha Digital Works. يرجى تسجيل الدخول للمتابعة.',
        };
        return {
          type: 'success',
          text:
            parsed.outcome === 'reset-done'
              ? resetMessages[savedLang]
              : verifyMessages[savedLang],
        };
      }
      return null;
    },
  );

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('pp_lang');
    return isLanguage(saved) ? saved : 'id';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('pp_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  useEffect(() => {
    loadSecurityShieldSettings();
    const parsed = parseEmailActionFromUrl(window.location.pathname, window.location.search);
    if (parsed.kind === 'return') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const [account, setAccount] = useState<CloudAccountRecord | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [security, setSecurity] = useState<UserSecurity | null>(null);
  const [needsVaultSetup, setNeedsVaultSetup] = useState(false);
  const [dek, setDek] = useState<Uint8Array<ArrayBuffer> | null>(null);
  const [loadingVault, setLoadingVault] = useState(false);
  const [pendingSyncPassword, setPendingSyncPassword] = useState<string | null>(null);
  const [vaultPasswordOutOfSync, setVaultPasswordOutOfSync] = useState(false);

  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [items, setItems] = useState<DecryptedVaultItem[]>([]);
  const [categories, setCategories] = useState<VaultCategoryRecord[]>([]);
  const [savedReports, setSavedReports] = useState<SavedSecurityReport[]>([]);

  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DecryptedVaultItem | null>(null);
  const [prefilledPwd, setPrefilledPwd] = useState('');
  const [dashboardViewingItem, setDashboardViewingItem] = useState<DecryptedVaultItem | null>(null);
  const [pendingPinAction, setPendingPinAction] = useState<{
    item: DecryptedVaultItem;
    label: string;
    run: () => void | Promise<void>;
  } | null>(null);

  const [recoveryModalKey, setRecoveryModalKey] = useState('');

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [clipboardCountdown, setClipboardCountdown] = useState<number | null>(null);
  const clipboardTimerRef = useRef<number | null>(null);
  const autoLockTimerRef = useRef<number | null>(null);
  const skipNextAuthHydrateRef = useRef<string | null>(null);
  const deferAuthCheckRef = useRef(false);
  const allowSetupUidRef = useRef<string | null>(null);
  const pendingSyncPasswordRef = useRef<string | null>(null);
  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  const t = getCopy(lang);
  const ui = getUiCopy(lang).appToasts;

  const pushToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('pp_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('pp_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setSession(null);
        setAccount(null);
        setProfile(null);
        setSecurity(null);
        setNeedsVaultSetup(false);
        setDek(null);
        setItems([]);
        setCategories([]);
        setSavedReports([]);
        setDashboardViewingItem(null);
        setAuthReady(true);
        return;
      }

      const nextSession: CloudAuthSession = {
        uid: fbUser.uid,
        email: fbUser.email || '',
        displayName: fbUser.displayName || fbUser.email || 'User',
        emailVerified: fbUser.emailVerified,
      };

      // Let AuthPortal verify account existence before switching screens or touching emailRegistry.
      if (deferAuthCheckRef.current) {
        setAuthReady(true);
        return;
      }

      // Avoid double-fetching right after registration in AuthPortal
      if (skipNextAuthHydrateRef.current === fbUser.uid) {
        skipNextAuthHydrateRef.current = null;
        setSession(nextSession);
        setAuthReady(true);
        return;
      }

      setCloudLoading(true);
      try {
        if (fbUser.email) {
          const isDeleted = await checkEmailDeletedInRegistry(fbUser.email);
          if (isDeleted === true) {
            pendingSyncPasswordRef.current = null;
            setPendingSyncPassword(null);
            setVaultPasswordOutOfSync(false);
            setSession(null);
            setAccount(null);
            setProfile(null);
            setSecurity(null);
            setDek(null);
            setNeedsVaultSetup(false);
            setItems([]);
            setCategories([]);
            setSavedReports([]);
            setDashboardViewingItem(null);
            const msg = getUiCopy(langRef.current).authExt.accountPermanentlyDeletedLogin;
            setAuthNotice({ type: 'info', text: msg });
            pushToast('error', msg);
            await signOut(auth).catch(() => {});
            return;
          }
        }

        const loaded = await loadCloudAccountAndSecurity(fbUser.uid);
        const decision = evaluateSignInGate({
          intent: 'resume',
          presence: {
            hasAccountDoc: Boolean(loaded.account && loaded.profile),
            hasSecurityDoc: Boolean(loaded.security),
          },
          isNewAuthUser: false,
          allowSetupForUid: allowSetupUidRef.current === fbUser.uid,
        });

        if (decision.action === 'allow-app' && loaded.account && loaded.profile && loaded.security) {
          setSession(nextSession);
          if (fbUser.email) {
            void ensureEmailRegistryEntry(fbUser.email);
          }
          setAccount(loaded.account);
          setProfile(loaded.profile);
          setSecurity(loaded.security);
          setLang(loaded.profile.language || 'id');
          setTheme(loaded.profile.theme || 'light');
          setNeedsVaultSetup(false);

          const candidatePwd = pendingSyncPasswordRef.current;
          if (candidatePwd) {
            try {
              const autoDek = await unwrapDekWithPassword(candidatePwd, {
                kdfAlgorithm: loaded.security.kdfAlgorithm,
                kdfSalt: loaded.security.kdfSalt,
                kdfMemory: loaded.security.kdfMemory,
                kdfIterations: loaded.security.kdfIterations,
                kdfParallelism: loaded.security.kdfParallelism,
                wrappedDekCiphertext: loaded.security.wrappedDekCiphertext,
                wrappedDekIv: loaded.security.wrappedDekIv,
              });
              pendingSyncPasswordRef.current = null;
              setPendingSyncPassword(null);
              setVaultPasswordOutOfSync(false);
              setDek(autoDek);
              void loadVaultWorkspace(fbUser.uid, autoDek);
            } catch {
              // Account password changed via email reset link — keep candidate purely in memory
              // so VaultSetupAndUnlock auto-rewraps DEK the moment the user unlocks once.
              setPendingSyncPassword(candidatePwd);
              setVaultPasswordOutOfSync(true);
            }
          }
        } else if (decision.action === 'allow-register-setup') {
          setSession(nextSession);
          setAccount(null);
          setProfile(null);
          setSecurity(null);
          setNeedsVaultSetup(true);
        } else {
          // Deleted or orphaned Firebase Auth session — self-heal stale emailRegistry entries and sign out.
          let permanentlyBlocked = false;
          if (fbUser.email) {
            const hasRegistryEntry = await checkEmailRegisteredInRegistry(fbUser.email);
            if (
              shouldSelfHealDeletedAccount({
                intent: 'resume',
                presence: {
                  hasAccountDoc: Boolean(loaded.account || loaded.profile),
                  hasSecurityDoc: Boolean(loaded.security),
                },
                hasEmailRegistryEntry: hasRegistryEntry,
                allowSetupForUid: allowSetupUidRef.current === fbUser.uid,
              })
            ) {
              permanentlyBlocked = await finalizeOrphanedDeletedEmail(fbUser.email);
            }
          }
          pendingSyncPasswordRef.current = null;
          setPendingSyncPassword(null);
          setVaultPasswordOutOfSync(false);
          setSession(null);
          setAccount(null);
          setProfile(null);
          setSecurity(null);
          setDek(null);
          setNeedsVaultSetup(false);
          setItems([]);
          setCategories([]);
          setSavedReports([]);
          setDashboardViewingItem(null);
          const ae = getUiCopy(langRef.current).authExt;
          const msg = permanentlyBlocked
            ? ae.accountPermanentlyDeletedLogin
            : ae.accountDeletedOrNotRegistered;
          setAuthNotice({ type: 'info', text: msg });
          pushToast('error', msg);
          await signOut(auth).catch(() => {});
        }
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error
            ? getUiCopy(langRef.current).appToasts.loadAccountFailed
            : 'Error',
        );
      } finally {
        setCloudLoading(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [pushToast]);

  const loadVaultWorkspace = useCallback(
    async (uid: string, activeDek: Uint8Array<ArrayBuffer>) => {
      setLoadingVault(true);
      try {
        const [rawCats, rawItems, rawReports] = await Promise.all([
          listAndSeedCloudCategories(uid),
          listCloudVaultItems(uid),
          listCloudSecurityReports(uid),
        ]);

        const decryptedItems: DecryptedVaultItem[] = await Promise.all(
          rawItems.map(async (raw) => {
            try {
              const payload = await decryptJsonWithDek<DecryptedVaultPayload>(
                activeDek,
                raw.encryptedPayload,
                raw.iv,
              );
              return {
                id: raw.id,
                uid: raw.uid,
                accountName: raw.accountName,
                category: raw.category,
                accountType: raw.accountType,
                websiteUrl: raw.websiteUrl,
                favorite: raw.favorite,
                folder: raw.folder,
                tags: raw.tags,
                logoDataUrl: raw.logoDataUrl,
                strengthCategory: raw.strengthCategory,
                strengthScore: raw.strengthScore,
                passwordFingerprint: raw.passwordFingerprint,
                passwordChangedAt: raw.passwordChangedAt,
                lastUsedAt: raw.lastUsedAt,
                deletedAt: raw.deletedAt,
                payload,
              };
            } catch {
              return {
                id: raw.id,
                uid: raw.uid,
                accountName: raw.accountName,
                category: raw.category,
                accountType: raw.accountType,
                websiteUrl: raw.websiteUrl,
                favorite: raw.favorite,
                folder: raw.folder,
                tags: raw.tags,
                logoDataUrl: raw.logoDataUrl,
                strengthCategory: raw.strengthCategory,
                strengthScore: raw.strengthScore,
                passwordFingerprint: raw.passwordFingerprint,
                passwordChangedAt: raw.passwordChangedAt,
                lastUsedAt: raw.lastUsedAt,
                deletedAt: raw.deletedAt,
                payload: {
                  username: '',
                  email: '',
                  phone: '',
                  password: '',
                  itemPin: '',
                  notes: '',
                  customFields: [],
                },
                decryptError: true,
              };
            }
          }),
        );

        setCategories(rawCats);
        setItems(decryptedItems);
        setSavedReports(rawReports);
      } catch {
        pushToast('error', ui.loadVaultFailed);
      } finally {
        setLoadingVault(false);
      }
    },
    [lang, pushToast],
  );

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Clear local state regardless
    }
    setSession(null);
    setDek(null);
    setAccount(null);
    setProfile(null);
    setSecurity(null);
    setNeedsVaultSetup(false);
    deferAuthCheckRef.current = false;
    allowSetupUidRef.current = null;
    pendingSyncPasswordRef.current = null;
    setPendingSyncPassword(null);
    setVaultPasswordOutOfSync(false);
    setItems([]);
    setCategories([]);
    setSavedReports([]);
    setDashboardViewingItem(null);
    setActiveSection('dashboard');
  }, []);

  // Auto-lock timer
  useEffect(() => {
    if (!dek || !profile) return;
    const timeoutMs = (profile.autoLockMinutes || 15) * 60 * 1000;
    const resetTimer = () => {
      if (autoLockTimerRef.current) window.clearTimeout(autoLockTimerRef.current);
      autoLockTimerRef.current = window.setTimeout(() => {
        setDek(null);
        setDashboardViewingItem(null);
        pushToast('info', ui.autoLocked);
      }, timeoutMs);
    };
    resetTimer();
    const events = ['mousedown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      if (autoLockTimerRef.current) window.clearTimeout(autoLockTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [dek, profile, lang, pushToast]);

  const analysis = useMemo(() => analyzeVaultSecurityLocal(items), [items]);

  const handleCopyWithAutoClear = async (
    value: string,
    label: string,
    item?: DecryptedVaultItem,
  ) => {
    const ok = await safeCopyText(value);
    if (!ok) {
      pushToast('error', ui.clipboardBlocked);
      return;
    }
    pushToast('success', `${label}: ${t.common.copied}`);

    if (item && session) {
      const now = Date.now();
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, lastUsedAt: now } : x)));
      void touchCloudVaultItemLastUsed(session.uid, item.id, now).catch(() => {});
    }

    const seconds = profile?.clipboardClearSeconds ?? 30;
    if (clipboardTimerRef.current) window.clearInterval(clipboardTimerRef.current);
    setClipboardCountdown(seconds);
    clipboardTimerRef.current = window.setInterval(() => {
      setClipboardCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          if (clipboardTimerRef.current) window.clearInterval(clipboardTimerRef.current);
          void safeCopyText('');
          pushToast('info', t.vault.clipboardCleared);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const runWithItemPin = (
    item: DecryptedVaultItem,
    label: string,
    action: () => void | Promise<void>,
  ) => {
    if (item.payload.itemPin?.trim()) {
      setPendingPinAction({ item, label, run: action });
    } else {
      void action();
    }
  };

  const handleSaveVaultItem = async (values: VaultItemFormValues, existingId?: string) => {
    if (!session || !dek) return;
    const tags = values.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload: DecryptedVaultPayload = {
      username: values.username,
      email: values.email,
      phone: values.phone,
      password: values.password,
      itemPin: values.itemPin,
      notes: values.notes,
      customFields: [],
    };

    const encrypted = await encryptJsonWithDek(dek, payload);
    const strength = evaluatePasswordStrengthLocal(values.password, values.accountName);
    const fingerprint = computePasswordFingerprint(dek, values.password);
    const now = Date.now();

    if (existingId) {
      const previous = items.find((i) => i.id === existingId);
      const patch = {
        accountName: values.accountName,
        category: values.category,
        accountType: values.accountType,
        websiteUrl: values.websiteUrl,
        favorite: values.favorite,
        folder: values.folder,
        tags,
        logoDataUrl: values.logoDataUrl,
        encryptedPayload: encrypted.ciphertext,
        iv: encrypted.iv,
        strengthCategory: strength.category,
        strengthScore: strength.score,
        passwordFingerprint: fingerprint,
        passwordChangedAt:
          previous && previous.payload.password === values.password
            ? previous.passwordChangedAt
            : now,
        lastUsedAt: now,
      };
      await updateCloudVaultItemFull(session.uid, existingId, patch);
      setItems((prev) =>
        prev.map((i) => (i.id === existingId ? { ...i, ...patch, payload } : i)),
      );
    } else {
      const created = await createCloudVaultItem(session.uid, {
        accountName: values.accountName,
        category: values.category,
        accountType: values.accountType,
        websiteUrl: values.websiteUrl,
        favorite: values.favorite,
        folder: values.folder,
        tags,
        logoDataUrl: values.logoDataUrl,
        encryptedPayload: encrypted.ciphertext,
        iv: encrypted.iv,
        strengthCategory: strength.category,
        strengthScore: strength.score,
        passwordFingerprint: fingerprint,
        passwordChangedAt: now,
        lastUsedAt: now,
        deletedAt: 0,
      });
      setItems((prev) => [
        {
          id: created.id,
          uid: created.uid,
          accountName: created.accountName,
          category: created.category,
          accountType: created.accountType,
          websiteUrl: created.websiteUrl,
          favorite: created.favorite,
          folder: created.folder,
          tags: created.tags,
          logoDataUrl: created.logoDataUrl,
          strengthCategory: created.strengthCategory,
          strengthScore: created.strengthScore,
          passwordFingerprint: created.passwordFingerprint,
          passwordChangedAt: created.passwordChangedAt,
          lastUsedAt: created.lastUsedAt,
          deletedAt: 0,
          payload,
        },
        ...prev,
      ]);
    }

    pushToast('success', ui.itemSavedCloud);
  };

  let screenContent;

  if (initialEmailAction) {
    screenContent = (
      <EmailActionHandler
        mode={initialEmailAction.mode}
        oobCode={initialEmailAction.oobCode}
        lang={lang}
        theme={theme}
        watermarkEnabled={DEFAULT_SECURITY_SHIELD_SETTINGS.watermarkOverlay}
        watermarkIntense={DEFAULT_SECURITY_SHIELD_SETTINGS.strongerWatermark}
        onSelectLang={setLang}
        onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
        onFinishToLogin={(notice) => {
          window.history.replaceState({}, '', '/');
          setInitialEmailAction(null);
          if (notice) setAuthNotice(notice);
        }}
        onToast={pushToast}
      />
    );
  } else if (!authReady || cloudLoading) {
    screenContent = (
      <div className="min-h-screen bg-transparent flex items-center justify-center">
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
          {t.common.loading}
        </p>
      </div>
    );
  } else if (!session) {
    screenContent = (
      <AuthPortal
        lang={lang}
        theme={theme}
        watermarkEnabled={DEFAULT_SECURITY_SHIELD_SETTINGS.watermarkOverlay}
        watermarkIntense={DEFAULT_SECURITY_SHIELD_SETTINGS.strongerWatermark}
        onSelectLang={setLang}
        onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
        initialNotice={authNotice}
        onClearInitialNotice={() => setAuthNotice(null)}
        onBeginAuthFlow={() => {
          deferAuthCheckRef.current = true;
        }}
        onFinishAuthFlow={() => {
          deferAuthCheckRef.current = false;
        }}
        onLoginPasswordCaptured={(pwd) => {
          pendingSyncPasswordRef.current = pwd;
          setPendingSyncPassword(pwd);
          setVaultPasswordOutOfSync(false);
        }}
        onLoginVerified={async ({
          session: nextSession,
          account: nextAcc,
          profile: nextProf,
          security: nextSec,
          password,
        }) => {
          deferAuthCheckRef.current = false;
          allowSetupUidRef.current = null;
          setAuthNotice(null);
          setSession(nextSession);
          if (nextSession.email) {
            void ensureEmailRegistryEntry(nextSession.email);
          }
          setAccount(nextAcc);
          setProfile(nextProf);
          setSecurity(nextSec);
          setLang(nextProf.language || 'id');
          setTheme(nextProf.theme || 'light');
          setNeedsVaultSetup(false);

          if (password) {
            try {
              const autoDek = await unwrapDekWithPassword(password, {
                kdfAlgorithm: nextSec.kdfAlgorithm,
                kdfSalt: nextSec.kdfSalt,
                kdfMemory: nextSec.kdfMemory,
                kdfIterations: nextSec.kdfIterations,
                kdfParallelism: nextSec.kdfParallelism,
                wrappedDekCiphertext: nextSec.wrappedDekCiphertext,
                wrappedDekIv: nextSec.wrappedDekIv,
              });
              pendingSyncPasswordRef.current = null;
              setPendingSyncPassword(null);
              setVaultPasswordOutOfSync(false);
              setDek(autoDek);
              void loadVaultWorkspace(nextSession.uid, autoDek);
            } catch {
              pendingSyncPasswordRef.current = password;
              setPendingSyncPassword(password);
              setVaultPasswordOutOfSync(true);
            }
          }
        }}
        onAuthenticated={({
          session: nextSession,
          account: nextAcc,
          profile: nextProf,
          security: nextSec,
          dek: nextDek,
          recoveryKey,
        }) => {
          deferAuthCheckRef.current = false;
          allowSetupUidRef.current = null;
          skipNextAuthHydrateRef.current = nextSession.uid;
          pendingSyncPasswordRef.current = null;
          setPendingSyncPassword(null);
          setVaultPasswordOutOfSync(false);
          setAuthNotice(null);
          setSession(nextSession);
          setAccount(nextAcc);
          setProfile(nextProf);
          setSecurity(nextSec);
          setNeedsVaultSetup(false);
          setDek(nextDek);
          if (recoveryKey) setRecoveryModalKey(recoveryKey);
          void loadVaultWorkspace(nextSession.uid, nextDek);
        }}
        onToast={pushToast}
      />
    );
  } else if (needsVaultSetup || !security || !profile) {
    screenContent = (
      <VaultSetupAndUnlock
        mode="setup"
        session={session}
        lang={lang}
        theme={theme}
        watermarkEnabled={DEFAULT_SECURITY_SHIELD_SETTINGS.watermarkOverlay}
        watermarkIntense={DEFAULT_SECURITY_SHIELD_SETTINGS.strongerWatermark}
        account={account}
        security={security}
        onUnlocked={(unlockedDek, activeSecurity, createdAcc, createdProf, recoveryKey) => {
          allowSetupUidRef.current = null;
          pendingSyncPasswordRef.current = null;
          setPendingSyncPassword(null);
          setVaultPasswordOutOfSync(false);
          setDek(unlockedDek);
          setSecurity(activeSecurity);
          if (createdAcc) setAccount(createdAcc);
          if (createdProf) setProfile(createdProf);
          setNeedsVaultSetup(false);
          if (recoveryKey) setRecoveryModalKey(recoveryKey);
          void loadVaultWorkspace(session.uid, unlockedDek);
        }}
        onSecurityUpdated={setSecurity}
        onSignOut={() => void handleSignOut()}
        onToast={pushToast}
      />
    );
  } else if (!dek) {
    screenContent = (
      <VaultSetupAndUnlock
        mode="unlock"
        session={session}
        lang={lang}
        theme={theme}
        watermarkEnabled={DEFAULT_SECURITY_SHIELD_SETTINGS.watermarkOverlay}
        watermarkIntense={DEFAULT_SECURITY_SHIELD_SETTINGS.strongerWatermark}
        account={account}
        security={security}
        pendingSyncPassword={pendingSyncPassword}
        passwordOutOfSync={vaultPasswordOutOfSync}
        onUnlocked={(unlockedDek, activeSecurity) => {
          pendingSyncPasswordRef.current = null;
          setPendingSyncPassword(null);
          setVaultPasswordOutOfSync(false);
          setDek(unlockedDek);
          setSecurity(activeSecurity);
          void loadVaultWorkspace(session.uid, unlockedDek);
        }}
        onSecurityUpdated={setSecurity}
        onSignOut={() => void handleSignOut()}
        onToast={pushToast}
      />
    );
  } else {
    screenContent = (
      <AppShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        lang={lang}
        theme={theme}
        onSelectLang={setLang}
        onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
        onLockVault={() => {
          setDek(null);
          setDashboardViewingItem(null);
        }}
        clipboardCountdown={clipboardCountdown}
      >
        {activeSection === 'dashboard' && (
          <DashboardView
            lang={lang}
            items={items}
            analysis={analysis}
            loading={loadingVault}
            onNavigate={setActiveSection}
            onAddCredential={() => {
              setEditingItem(null);
              setPrefilledPwd('');
              setVaultModalOpen(true);
            }}
            onOpenVaultItem={(item) =>
              runWithItemPin(item, ui.actionView, () => {
                setDashboardViewingItem(item);
              })
            }
            onFixAlertItem={(item) =>
              runWithItemPin(item, 'Edit', () => {
                setEditingItem(item);
                setPrefilledPwd('');
                setVaultModalOpen(true);
              })
            }
          />
        )}

        {activeSection === 'vault' && (
          <VaultView
            lang={lang}
            items={items}
            categories={categories}
            onAddNew={() => {
              setEditingItem(null);
              setPrefilledPwd('');
              setVaultModalOpen(true);
            }}
            onEditItem={(item) => {
              setEditingItem(item);
              setPrefilledPwd('');
              setVaultModalOpen(true);
            }}
            onToggleFavorite={async (item) => {
              await toggleCloudVaultItemFavorite(session.uid, item.id, !item.favorite);
              setItems((prev) =>
                prev.map((x) => (x.id === item.id ? { ...x, favorite: !item.favorite } : x)),
              );
            }}
            onMoveToTrash={async (item) => {
              const ts = Date.now();
              await setCloudVaultItemDeletedAt(session.uid, item.id, ts);
              setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, deletedAt: ts } : x)));
            }}
            onRestoreItem={async (item) => {
              await setCloudVaultItemDeletedAt(session.uid, item.id, 0);
              setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, deletedAt: 0 } : x)));
            }}
            onPermanentDelete={async (item) => {
              await deleteCloudVaultItem(session.uid, item.id);
              setItems((prev) => prev.filter((x) => x.id !== item.id));
            }}
            onCopySecret={handleCopyWithAutoClear}
          />
        )}

        {activeSection === 'generator' && (
          <GeneratorView
            lang={lang}
            onCopyPassword={(pwd) => handleCopyWithAutoClear(pwd, t.vault.password)}
            onSaveToVault={(pwd) => {
              setEditingItem(null);
              setPrefilledPwd(pwd);
              setVaultModalOpen(true);
            }}
          />
        )}

        {activeSection === 'security' && (
          <SecurityCenterView
            lang={lang}
            analysis={analysis}
            items={items}
            savedReports={savedReports}
            onFixItem={(item) =>
              runWithItemPin(item, 'Edit', () => {
                setEditingItem(item);
                setPrefilledPwd('');
                setVaultModalOpen(true);
              })
            }
            onSaveSnapshot={async () => {
              const saved = await saveCloudSecurityReport(session.uid, analysis);
              setSavedReports((prev) => [saved, ...prev].slice(0, 12));
              pushToast('success', ui.auditSaved);
            }}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            lang={lang}
            theme={theme}
            profile={profile}
            account={account}
            security={security}
            dek={dek}
            items={items}
            onUpdateProfile={async (patch) => {
              if (!account) return;
              const { account: nextAcc, profile: updated } = await updateCloudProfile(
                session.uid,
                account,
                patch,
              );
              setAccount(nextAcc);
              setProfile(updated);
              setSession((prev) => (prev ? { ...prev, displayName: updated.fullName } : prev));
            }}
            onUpdateIdentityRecovery={async (input) => {
              if (!account) return;
              const { account: nextAcc, profile: nextProf } = await updateCloudIdentityRecovery(
                session.uid,
                account,
                dek,
                input,
              );
              setAccount(nextAcc);
              setProfile(nextProf);
              setSession((prev) => (prev ? { ...prev, displayName: nextProf.fullName } : prev));
            }}
            onChangeMasterPassword={async (bundle) => {
              const updated = await updateCloudSecurityMasterPassword(
                session.uid,
                security,
                bundle,
              );
              setSecurity(updated);
            }}
            onUpdatePin={async (pinSalt, pinEnabled) => {
              const updated = await updateCloudSecurityPin(session.uid, security, {
                pinSalt,
                pinEnabled,
                pinFailedAttempts: 0,
                pinLockedUntil: 0,
              });
              setSecurity(updated);
            }}
            onRegenerateRecoveryKey={async () => {
              const { recoveryKey, security: nextSec } = await regenerateCloudRecoveryKey(
                session.uid,
                security,
                dek,
              );
              setSecurity(nextSec);
              setRecoveryModalKey(recoveryKey);
            }}
            onImportBackupItems={async (imported) => {
              const encryptedRecords = await Promise.all(
                imported.map(async (item) => {
                  const enc = await encryptJsonWithDek(dek, item.payload);
                  const strength = evaluatePasswordStrengthLocal(
                    item.payload.password,
                    item.accountName,
                  );
                  const fingerprint = computePasswordFingerprint(dek, item.payload.password);
                  return {
                    accountName: item.accountName,
                    category: item.category || 'Other',
                    accountType: item.accountType || 'Login Account',
                    websiteUrl: item.websiteUrl || '',
                    favorite: Boolean(item.favorite),
                    folder: item.folder || 'General',
                    tags: Array.isArray(item.tags) ? item.tags : [],
                    logoDataUrl: item.logoDataUrl || '',
                    encryptedPayload: enc.ciphertext,
                    iv: enc.iv,
                    strengthCategory: strength.category,
                    strengthScore: strength.score,
                    passwordFingerprint: fingerprint,
                    passwordChangedAt: item.passwordChangedAt || Date.now(),
                    lastUsedAt: item.lastUsedAt || Date.now(),
                    deletedAt: item.deletedAt || 0,
                  };
                }),
              );
              const count = await importCloudVaultItemsBulk(session.uid, encryptedRecords);
              await loadVaultWorkspace(session.uid, dek);
              return count;
            }}
            onDeleteAccount={async (password?: string) => {
              await deleteCloudAccountCompletely(session.uid, { password });
              setEditingItem(null);
              setVaultModalOpen(false);
              setRecoveryModalKey('');
              pushToast('info', ui.accountDeleted);
              await handleSignOut();
            }}
            onSetTheme={setTheme}
            onSetLang={setLang}
            onSignOut={() => void handleSignOut()}
            onToast={pushToast}
          />
        )}
      </AppShell>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#DCE8E0] dark:bg-[#0E1411]">
      <DiagonalWatermark
        enabled={DEFAULT_SECURITY_SHIELD_SETTINGS.watermarkOverlay}
        intense={DEFAULT_SECURITY_SHIELD_SETTINGS.strongerWatermark}
      />
      <CopyProtectionGuard
        vaultUnlocked={Boolean(dek)}
        lang={lang}
        settings={DEFAULT_SECURITY_SHIELD_SETTINGS}
        onPanicLock={() => {
          setDek(null);
          setDashboardViewingItem(null);
          pushToast('info', t.shield.panicLockedToast);
        }}
      />
      <div className="relative z-10 min-h-screen">{screenContent}</div>

      {session && dek && (
        <VaultItemModal
          open={vaultModalOpen}
          lang={lang}
          initialItem={editingItem}
          prefilledPassword={prefilledPwd}
          categories={categories}
          onCreateCategory={(name) => {
            const tempId = `cat_tmp_${Date.now()}`;
            const optimistic: VaultCategoryRecord = {
              id: tempId,
              uid: session.uid,
              name: name.trim().slice(0, 60),
              icon: 'folder',
              isSystem: false,
            };
            void createCloudCategory(session.uid, name).then((saved) => {
              setCategories((prev) => {
                const withoutTemp = prev.filter((c) => c.id !== tempId && c.id !== saved.id);
                return [...withoutTemp, saved];
              });
            });
            setCategories((prev) =>
              prev.some((c) => c.name.toLowerCase() === optimistic.name.toLowerCase())
                ? prev
                : [...prev, optimistic],
            );
            pushToast('success', fmt(ui.categoryAdded, { name: optimistic.name }));
            return optimistic;
          }}
          onDeleteCategory={(categoryId) => {
            const next = categories.filter((c) => c.id !== categoryId);
            setCategories(next);
            void deleteCloudCategory(session.uid, categoryId).catch(() => {});
            pushToast('info', ui.categoryDeleted);
            return next;
          }}
          onClose={() => setVaultModalOpen(false)}
          onSave={handleSaveVaultItem}
        />
      )}

      {/* Shared View Modal when opened from Dashboard */}
      <VaultItemViewModal
        item={dashboardViewingItem}
        lang={lang}
        onClose={() => setDashboardViewingItem(null)}
        onCopySecret={handleCopyWithAutoClear}
        onEdit={(target) => {
          setEditingItem(target);
          setPrefilledPwd('');
          setVaultModalOpen(true);
        }}
        onDelete={async (target) => {
          if (!session) return;
          const ts = Date.now();
          await setCloudVaultItemDeletedAt(session.uid, target.id, ts);
          setItems((prev) => prev.map((x) => (x.id === target.id ? { ...x, deletedAt: ts } : x)));
          pushToast('info', ui.movedToTrash);
        }}
      />

      <ItemPinPromptModal
        open={Boolean(pendingPinAction)}
        lang={lang}
        accountName={pendingPinAction?.item.accountName ?? ''}
        actionLabel={pendingPinAction?.label ?? ''}
        expectedPin={pendingPinAction?.item.payload.itemPin ?? ''}
        onCancel={() => setPendingPinAction(null)}
        onSuccess={() => {
          const act = pendingPinAction;
          setPendingPinAction(null);
          if (act) void act.run();
        }}
      />

      <RecoveryKeyModal
        open={Boolean(recoveryModalKey)}
        lang={lang}
        recoveryKey={recoveryModalKey}
        accountEmail={session?.email ?? ''}
        onConfirmSaved={() => setRecoveryModalKey('')}
        onToast={pushToast}
      />

      <ToastBanner
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
