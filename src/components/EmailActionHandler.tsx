import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { readSavedCmsText } from '../lib/cmsStore';
import {
  checkEmailDeletedInRegistry,
  checkEmailRegisteredInRegistry,
} from '../lib/emailRegistry';
import { auth, sendBrandedPasswordResetEmail } from '../lib/firebase';
import type { EmailActionMode } from '../shared/emailAction';
import { getCopy } from '../shared/i18n';
import { evaluatePasswordStrengthLocal } from '../shared/securityAnalyzer';
import { fmt, getUiCopy } from '../shared/uiCopy';
import type { Language, ThemeMode } from '../shared/types';
import { BrandMark } from './BrandMark';
import { DiagonalWatermark } from './DiagonalWatermark';
import { LanguageSelector } from './LanguageSelector';

interface EmailActionHandlerProps {
  mode: EmailActionMode;
  oobCode: string;
  lang: Language;
  theme: ThemeMode;
  watermarkEnabled?: boolean;
  watermarkIntense?: boolean;
  onSelectLang: (lang: Language) => void;
  onToggleTheme: () => void;
  onFinishToLogin: (notice?: { type: 'success' | 'info'; text: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

type Stage = 'verifying' | 'reset-form' | 'expired' | 'success' | 'error';

const RESEND_COOLDOWN_SEC = 60;

export const EmailActionHandler: React.FC<EmailActionHandlerProps> = ({
  mode,
  oobCode,
  lang,
  theme,
  watermarkEnabled = true,
  watermarkIntense = false,
  onSelectLang,
  onToggleTheme,
  onFinishToLogin,
  onToast,
}) => {
  const t = getCopy(lang);
  const ea = getUiCopy(lang).emailAction;
  const executedCodeRef = useRef<string | null>(null);

  const [stage, setStage] = useState<Stage>('verifying');
  const [targetEmail, setTargetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Inline resend reset link state (when link is expired or already used)
  const [resendEmail, setResendEmail] = useState('');
  const [resendSent, setResendSent] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (executedCodeRef.current === `${mode}:${oobCode}`) return;
    executedCodeRef.current = `${mode}:${oobCode}`;

    let cancelled = false;
    const run = async () => {
      setStage('verifying');
      setErrorMsg('');
      try {
        if (mode === 'resetPassword') {
          const email = await verifyPasswordResetCode(auth, oobCode);
          if (cancelled) return;
          const isDeleted = await checkEmailDeletedInRegistry(email);
          if (cancelled) return;
          if (isDeleted !== false) {
            setErrorMsg(
              isDeleted === true ? ea.accountDeletedResetBlocked : ea.linkProcessFailed,
            );
            setStage('error');
            return;
          }
          setTargetEmail(email);
          setResendEmail(email);
          setStage('reset-form');
        } else if (mode === 'verifyEmail') {
          await applyActionCode(auth, oobCode);
          if (cancelled) return;
          setStage('success');
        } else {
          await applyActionCode(auth, oobCode);
          if (cancelled) return;
          setStage('success');
        }
      } catch (err) {
        if (cancelled) return;
        const rawCode =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: string }).code)
            : '';
        const rawMsg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : '';
        if (
          rawCode === 'auth/expired-action-code' ||
          rawCode === 'auth/invalid-action-code' ||
          rawCode === 'auth/user-disabled' ||
          rawCode === 'auth/user-not-found'
        ) {
          setStage('expired');
        } else if (
          rawCode === 'auth/operation-not-allowed' ||
          rawMsg.includes('PASSWORD_LOGIN_DISABLED')
        ) {
          setErrorMsg(ea.emailLoginDisabled);
          setStage('error');
        } else {
          setErrorMsg(ea.linkProcessFailed);
          setStage('error');
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [mode, oobCode, lang, ea.emailLoginDisabled, ea.linkProcessFailed, ea.accountDeletedResetBlocked]);

  const strength = useMemo(
    () => evaluatePasswordStrengthLocal(newPassword, targetEmail),
    [newPassword, targetEmail],
  );

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword.length < 8) {
      setErrorMsg(ea.pwdMin8);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(ea.pwdMismatch);
      return;
    }

    setSubmitting(true);
    try {
      const isDeleted = await checkEmailDeletedInRegistry(targetEmail);
      if (isDeleted !== false) {
        setErrorMsg(isDeleted === true ? ea.accountDeletedResetBlocked : ea.pwdSaveFailed);
        setStage('error');
        return;
      }
      await confirmPasswordReset(auth, oobCode, newPassword);
      setStage('success');
      onToast('success', ea.pwdUpdatedToast);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') {
        setStage('expired');
      } else if (code === 'auth/user-not-found') {
        const msg: Record<Language, string> = {
          id: 'Email tidak terdaftar. Periksa kembali alamat email Anda atau daftar akun baru.',
          en: 'This email is not registered. Please check your email address or create a new account.',
          ru: 'Этот email не зарегистрирован. Проверьте адрес или создайте новый аккаунт.',
          zh: '该邮箱尚未注册，请检查邮箱地址或注册新账号。',
          ar: 'هذا البريد الإلكتروني غير مسجل. يرجى التحقق من العنوان أو إنشاء حساب جديد.',
        };
        setErrorMsg(msg[lang]);
      } else if (code === 'auth/weak-password') {
        setErrorMsg(ea.pwdWeak);
      } else {
        setErrorMsg(ea.pwdSaveFailed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resendCooldown > 0) return;
    if (!resendEmail.trim() || !resendEmail.includes('@')) {
      setErrorMsg(ea.enterValidEmail);
      return;
    }

    setErrorMsg('');
    setResendSent(false);
    setResendLoading(true);
    try {
      const cleanEmail = resendEmail.trim().toLowerCase();
      const isDeleted = await checkEmailDeletedInRegistry(cleanEmail);
      if (isDeleted !== false) {
        setErrorMsg(isDeleted === true ? ea.accountDeletedResetBlocked : ea.resendFailed);
        return;
      }
      const isRegistered = await checkEmailRegisteredInRegistry(cleanEmail);
      if (isRegistered !== true) {
        const msg: Record<Language, string> = {
          id: 'Email tidak terdaftar. Periksa kembali alamat email Anda atau daftar akun baru.',
          en: 'This email is not registered. Please check your email address or create a new account.',
          ru: 'Этот email не зарегистрирован. Проверьте адрес или создайте новый аккаунт.',
          zh: '该邮箱尚未注册，请检查邮箱地址或注册新账号。',
          ar: 'هذا البريد الإلكتروني غير مسجل. يرجى التحقق من العنوان أو إنشاء حساب جديد.',
        };
        setErrorMsg(msg[lang]);
        return;
      }
      await sendBrandedPasswordResetEmail(cleanEmail, lang);
      setResendSent(true);
      setResendCooldown(RESEND_COOLDOWN_SEC);
      onToast('success', ea.freshLinkSentToast);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      if (code === 'auth/user-not-found') {
        const msg: Record<Language, string> = {
          id: 'Email tidak terdaftar. Periksa kembali alamat email Anda atau daftar akun baru.',
          en: 'This email is not registered. Please check your email address or create a new account.',
          ru: 'Этот email не зарегистрирован. Проверьте адрес или создайте новый аккаунт.',
          zh: '该邮箱尚未注册，请检查邮箱地址或注册新账号。',
          ar: 'هذا البريد الإلكتروني غير مسجل. يرجى التحقق من العنوان أو إنشاء حساب جديد.',
        };
        setErrorMsg(msg[lang]);
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg(ea.tooManyRequests);
      } else {
        setErrorMsg(ea.resendFailed);
      }
    } finally {
      setResendLoading(false);
    }
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F6F9F7]/90 dark:bg-[#0E1411]/90 text-[15px] sm:text-sm text-[#111915] dark:text-[#EEF4F0] placeholder:text-neutral-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 transition-all';

  const strengthColor =
    strength.score >= 80
      ? 'bg-[#15803D]'
      : strength.score >= 60
        ? 'bg-emerald-500'
        : strength.score >= 40
          ? 'bg-amber-500'
          : 'bg-red-500';

  const strengthLabel =
    strength.score >= 80
      ? ea.strengthVeryStrong
      : strength.score >= 60
        ? ea.strengthStrong
        : strength.score >= 40
          ? ea.strengthFair
          : ea.strengthWeak;

  return (
    <div className="relative min-h-screen bg-transparent text-[#111915] dark:text-[#EEF4F0] flex flex-col overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-emerald-drift absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full bg-emerald-500/10 dark:bg-emerald-500/12 blur-3xl" />
        <div className="animate-emerald-drift-alt absolute -bottom-24 -right-24 w-[360px] h-[360px] rounded-full bg-green-600/10 dark:bg-green-500/10 blur-3xl" />
      </div>

      <header className="relative z-10 w-full max-w-[1040px] mx-auto px-4 sm:px-6 pt-[max(env(safe-area-inset-top,0px),1rem)] pb-4 flex items-center justify-between gap-4 border-b border-neutral-200/80 dark:border-[#1E2B24]">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <BrandMark size={34} />
          <div className="flex flex-col leading-tight">
            <span className="font-display text-base font-bold tracking-tight">
              {readSavedCmsText('brandName', t.brandName)}
            </span>
            <span className="text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
              PT Artha Digital Works
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSelector lang={lang} onSelectLang={onSelectLang} />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white/90 dark:bg-[#151D19]/90 flex items-center justify-center hover:border-[#15803D] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#4ADE80]" />
            ) : (
              <Moon className="w-4 h-4 text-[#15803D]" />
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[560px] mx-auto px-4 sm:px-6 py-8 sm:py-12 flex items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden w-full rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white/95 dark:bg-[#151D19]/95 p-6 sm:p-8 shadow-sm"
        >
          <DiagonalWatermark
            variant="card"
            enabled={watermarkEnabled}
            intense={watermarkIntense}
          />

          <div className="relative z-10">
            {stage === 'verifying' && (
              <div className="py-10 text-center space-y-4">
                <Loader2 className="w-10 h-10 text-[#15803D] dark:text-[#4ADE80] animate-spin mx-auto" />
                <div>
                  <h1 className="font-display text-xl font-bold">{ea.verifyingTitle}</h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                    {ea.verifyingSubtitle}
                  </p>
                </div>
              </div>
            )}

            {stage === 'reset-form' && (
              <form onSubmit={handleConfirmReset} className="space-y-5" noValidate>
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{ea.accountSecurityLabel}</span>
                  </div>
                  <h1 className="font-display text-2xl font-bold">{ea.resetTitle}</h1>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {ea.resetForPrefix}
                    <span className="font-semibold text-[#111915] dark:text-[#EEF4F0]">
                      {targetEmail}
                    </span>
                    {ea.resetForSuffix}
                  </p>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200 flex items-start gap-2.5"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label htmlFor="action-new-pwd" className="block text-xs font-medium mb-1.5">
                      {ea.newPassword}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                      <input
                        id="action-new-pwd"
                        type={showPwd ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={ea.pwdMin8}
                        autoComplete="new-password"
                        className={`${inputClass} ps-10 pe-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                        className="absolute end-1.5 top-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-neutral-400 hover:text-[#15803D]"
                      >
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {newPassword && (
                      <div className="mt-2 space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-[#24322A] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${strengthColor}`}
                            style={{ width: `${Math.max(12, Math.min(100, strength.score))}%` }}
                          />
                        </div>
                        <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                          {ea.strengthLabel}
                          <span className="font-semibold text-[#111915] dark:text-[#EEF4F0]">
                            {strengthLabel}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="action-confirm-pwd"
                      className="block text-xs font-medium mb-1.5"
                    >
                      {ea.confirmNewPassword}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                      <input
                        id="action-confirm-pwd"
                        type={showConfirmPwd ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={ea.reenterPassword}
                        autoComplete="new-password"
                        className={`${inputClass} ps-10 pe-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPwd((v) => !v)}
                        aria-label={showConfirmPwd ? 'Hide password' : 'Show password'}
                        className="absolute end-1.5 top-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-neutral-400 hover:text-[#15803D]"
                      >
                        {showConfirmPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  {submitting ? t.common.loading : ea.saveNewPassword}
                </button>
              </form>
            )}

            {stage === 'expired' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold pt-1">
                    {ea.expiredTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {ea.expiredBody}
                  </p>
                </div>

                {mode === 'resetPassword' && (
                  <form onSubmit={handleResendLink} className="space-y-3.5" noValidate>
                    {resendSent && (
                      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                        <span>{ea.resendSentNotice}</span>
                      </div>
                    )}

                    {errorMsg && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200"
                      >
                        {errorMsg}
                      </div>
                    )}

                    <div>
                      <label htmlFor="resend-email" className="block text-xs font-medium mb-1.5">
                        {ea.accountEmailLabel}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                        <input
                          id="resend-email"
                          type="email"
                          value={resendEmail}
                          onChange={(e) => setResendEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={`${inputClass} ps-10`}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={resendLoading || resendCooldown > 0}
                      className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <RefreshCw className={`w-4 h-4 ${resendLoading ? 'animate-spin' : ''}`} />
                      <span>
                        {resendCooldown > 0
                          ? fmt(ea.resendCountdown, { n: resendCooldown })
                          : ea.sendFreshLink}
                      </span>
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => onFinishToLogin()}
                  className="w-full min-h-[44px] rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{ea.backToLogin}</span>
                </button>
              </div>
            )}

            {stage === 'success' && (
              <div className="space-y-5 text-center py-2">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    PT Artha Digital Works
                  </p>
                  <h1 className="font-display text-2xl font-bold">
                    {mode === 'resetPassword' ? ea.resetSuccessTitle : ea.verifySuccessTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {mode === 'resetPassword' ? ea.resetSuccessBody : ea.verifySuccessBody}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onFinishToLogin({
                      type: 'success',
                      text: mode === 'resetPassword' ? ea.resetLoginNotice : ea.verifyLoginNotice,
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  {ea.goToApp}
                </button>
              </div>
            )}

            {stage === 'error' && (
              <div className="space-y-5 text-center py-2">
                <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-display text-xl font-bold">{ea.errorTitle}</h1>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
                    {errorMsg}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onFinishToLogin()}
                  className="w-full min-h-[44px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
                >
                  {ea.backToLogin}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 w-full max-w-[1040px] mx-auto px-4 sm:px-6 pt-5 pb-[max(env(safe-area-inset-bottom,0px),1.25rem)] border-t border-neutral-200/80 dark:border-[#1E2B24] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
        <span>{readSavedCmsText('copyright', t.copyright)}</span>
        <span>{readSavedCmsText('tagline', t.tagline)}</span>
      </footer>
    </div>
  );
};
