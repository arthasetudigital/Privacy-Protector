import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Mail,
  MailCheck,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {
  auth,
  sendBrandedPasswordResetEmail,
  sendBrandedVerificationEmail,
} from '../lib/firebase';
import {
  checkEmailDeletedInRegistry,
  checkEmailRegisteredInRegistry,
  finalizeOrphanedDeletedEmail,
} from '../lib/emailRegistry';
import {
  initializeCloudVaultAccount,
  loadCloudAccountAndSecurity,
  type CloudAccountRecord,
  type CloudAuthSession,
} from '../lib/cloudVaultStore';
import { readSavedCmsText } from '../lib/cmsStore';
import { evaluateSignInGate, shouldSelfHealDeletedAccount } from '../shared/authGate';
import { getCopy } from '../shared/i18n';
import { fmt, getUiCopy } from '../shared/uiCopy';
import type { Language, ThemeMode, UserProfile, UserSecurity } from '../shared/types';
import { validateExtendedRegistrationInput } from '../shared/validation';
import { BrandMark } from './BrandMark';
import { DiagonalWatermark } from './DiagonalWatermark';
import { LanguageSelector } from './LanguageSelector';

type AuthTab = 'login' | 'register' | 'reset';

interface AuthPortalProps {
  lang: Language;
  theme: ThemeMode;
  watermarkEnabled?: boolean;
  watermarkIntense?: boolean;
  onSelectLang: (lang: Language) => void;
  onToggleTheme: () => void;
  onAuthenticated: (payload: {
    session: CloudAuthSession;
    account: CloudAccountRecord;
    profile: UserProfile;
    security: UserSecurity;
    dek: Uint8Array<ArrayBuffer>;
    recoveryKey?: string;
  }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  onLoginPasswordCaptured?: (password: string) => void;
  onBeginAuthFlow?: () => void;
  onFinishAuthFlow?: () => void;
  onLoginVerified?: (payload: {
    session: CloudAuthSession;
    account: CloudAccountRecord;
    profile: UserProfile;
    security: UserSecurity;
    password: string | null;
  }) => void;
  initialNotice?: { type: 'success' | 'info'; text: string } | null;
  onClearInitialNotice?: () => void;
}

const DEFAULT_QUESTION_SUGGESTIONS: Record<Language, [string, string, string]> = {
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

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function emailNotRegisteredMsg(lang: Language): string {
  const map: Record<Language, string> = {
    id: 'Email tidak terdaftar. Periksa kembali alamat email Anda atau daftar akun baru.',
    en: 'This email is not registered. Please check your email address or create a new account.',
    ru: 'Этот email не зарегистрирован. Проверьте адрес или создайте новый аккаунт.',
    zh: '该邮箱尚未注册，请检查邮箱地址或注册新账号。',
    ar: 'هذا البريد الإلكتروني غير مسجل. يرجى التحقق من العنوان أو إنشاء حساب جديد.',
  };
  return map[lang];
}

function resetCopy(lang: Language) {
  const copy = {
    id: {
      descStep1:
        'Masukkan email terdaftar Anda. Kami akan mengirimkan tautan reset kata sandi dari Firebase langsung ke alamat email Anda.',
      sentHeading: 'Cek Email & Folder Spam Anda',
      sentSubtitle: 'Kami telah mengirim tautan reset kata sandi ke:',
      sentBullet1:
        'Buka email terbaru dari noreply@gen-lang-client-0847174859.firebaseapp.com lalu klik tautan di dalamnya.',
      sentBullet2:
        'Jika tidak terlihat di kotak masuk utama, periksa folder Spam, Promosi, atau Update (tunggu 1–2 menit).',
      sentBullet3:
        'Setelah membuat kata sandi baru lewat tautan tersebut, masuk kembali — kata sandi brankas akan otomatis disinkronkan saat Anda membuka brankas sekali.',
      backToLogin: 'Kembali ke Halaman Masuk',
      changeEmail: 'Gunakan Email Lain',
      resendBtn: 'Kirim Ulang Tautan Reset',
      sendBtn: 'Kirim Tautan Reset ke Email',
      codeInvalid:
        'Tautan reset tidak valid atau sudah kedaluwarsa. Silakan kirim ulang tautan terbaru.',
      sentToast:
        'Tautan reset telah dikirim. Silakan cek kotak masuk dan folder Spam email Anda.',
      invalidEmailErr: 'Masukkan alamat email terdaftar yang valid.',
      emailNotRegisteredErr: emailNotRegisteredMsg('id'),
    },
    en: {
      descStep1:
        'Enter your registered email. We will send a Firebase password reset link directly to your inbox.',
      sentHeading: 'Check Your Email & Spam Folder',
      sentSubtitle: 'We sent a password reset link to:',
      sentBullet1:
        'Open the latest email from noreply@gen-lang-client-0847174859.firebaseapp.com and click the reset link.',
      sentBullet2:
        'If it is not in your main inbox, check your Spam, Promotions, or Updates folder (wait 1–2 minutes).',
      sentBullet3:
        'After setting your new password via that link, sign in again — your vault password will sync automatically once unlocked.',
      backToLogin: 'Back to Sign In',
      changeEmail: 'Use Another Email',
      resendBtn: 'Resend Reset Link',
      sendBtn: 'Send Reset Link to Email',
      codeInvalid: 'This reset link is invalid or expired. Please request a fresh link.',
      sentToast: 'Reset link sent. Please check your inbox and Spam folder.',
      invalidEmailErr: 'Enter a valid registered email address.',
      emailNotRegisteredErr: emailNotRegisteredMsg('en'),
    },
    ru: {
      descStep1:
        'Введите зарегистрированный email. Мы отправим ссылку для сброса пароля Firebase на вашу почту.',
      sentHeading: 'Проверьте почту и папку «Спам»',
      sentSubtitle: 'Мы отправили ссылку для сброса пароля на:',
      sentBullet1:
        'Откройте последнее письмо от noreply@gen-lang-client-0847174859.firebaseapp.com и перейдите по ссылке.',
      sentBullet2:
        'Если письма нет во входящих, проверьте папки «Спам», «Промоакции» или «Обновления» (подождите 1–2 минуты).',
      sentBullet3:
        'После смены пароля по ссылке войдите снова — пароль хранилища автоматически синхронизируется при первой разблокировке.',
      backToLogin: 'Вернуться ко входу',
      changeEmail: 'Указать другой email',
      resendBtn: 'Отправить ссылку повторно',
      sendBtn: 'Отправить ссылку сброса на email',
      codeInvalid: 'Ссылка недействительна или истекла. Запросите новую.',
      sentToast: 'Ссылка отправлена. Проверьте входящие и папку «Спам».',
      invalidEmailErr: 'Введите корректный зарегистрированный email.',
      emailNotRegisteredErr: emailNotRegisteredMsg('ru'),
    },
    zh: {
      descStep1: '请输入已注册的邮箱地址，我们将通过 Firebase 向您的邮箱发送密码重置链接。',
      sentHeading: '请检查邮箱和垃圾邮件文件夹',
      sentSubtitle: '我们已将密码重置链接发送至：',
      sentBullet1:
        '请打开来自 noreply@gen-lang-client-0847174859.firebaseapp.com 的最新邮件并点击链接。',
      sentBullet2:
        '如果收件箱中没有找到，请检查垃圾邮件、推广邮件或更新文件夹（请等待 1–2 分钟）。',
      sentBullet3: '通过链接设置新密码后重新登录，首次解锁保险库时将自动同步保险库密码。',
      backToLogin: '返回登录页面',
      changeEmail: '更换其他邮箱',
      resendBtn: '重新发送重置链接',
      sendBtn: '发送重置链接到邮箱',
      codeInvalid: '重置链接无效或已过期，请重新获取。',
      sentToast: '重置链接已发送，请检查收件箱和垃圾邮件文件夹。',
      invalidEmailErr: '请输入有效的已注册邮箱地址。',
      emailNotRegisteredErr: emailNotRegisteredMsg('zh'),
    },
    ar: {
      descStep1:
        'أدخل بريدك الإلكتروني المسجل وسنرسل رابط إعادة تعيين كلمة المرور من Firebase مباشرة إلى بريدك.',
      sentHeading: 'تحقق من بريدك الإلكتروني ومجلد الرسائل العشوائية',
      sentSubtitle: 'لقد أرسلنا رابط إعادة تعيين كلمة المرور إلى:',
      sentBullet1:
        'افتح أحدث رسالة من noreply@gen-lang-client-0847174859.firebaseapp.com واضغط على الرابط.',
      sentBullet2:
        'إذا لم تجدها في صندوق الوارد، تحقق من مجلد البريد العشوائي (Spam) أو الرسائل الترويجية (انتظر 1–2 دقيقة).',
      sentBullet3:
        'بعد تعيين كلمة المرور الجديدة عبر الرابط، سجل الدخول مجدداً — ستتم مزامنة كلمة مرور الخزنة تلقائياً عند فتحها مرة واحدة.',
      backToLogin: 'العودة إلى تسجيل الدخول',
      changeEmail: 'استخدام بريد آخر',
      resendBtn: 'إعادة إرسال الرابط',
      sendBtn: 'إرسال رابط إعادة التعيين إلى البريد',
      codeInvalid: 'الرابط غير صالح أو منتهي الصلاحية. اطلب رابطاً جديداً.',
      sentToast: 'تم إرسال الرابط. يرجى التحقق من صندوق الوارد ومجلد Spam.',
      invalidEmailErr: 'أدخل بريداً إلكترونياً مسجلاً وصالحاً.',
      emailNotRegisteredErr: emailNotRegisteredMsg('ar'),
    },
  };
  return copy[lang];
}

function mapFirebaseAuthError(
  err: unknown,
  lang: Language,
  context: 'auth' | 'reset' = 'auth',
): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  if (context === 'reset' && code === 'auth/user-not-found') {
    return emailNotRegisteredMsg(lang);
  }
  if (
    context === 'reset' &&
    (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code')
  ) {
    return resetCopy(lang).codeInvalid;
  }
  const ae = getUiCopy(lang).authExt;
  if (code === 'auth/operation-not-allowed') return ae.errOperationNotAllowed;
  if (code === 'auth/email-already-in-use') return ae.errEmailAlreadyInUse;
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return ae.errInvalidCredential;
  }
  if (code === 'auth/invalid-email') return ae.errInvalidEmail;
  if (code === 'auth/weak-password') return ae.errWeakPassword;
  if (code === 'auth/too-many-requests') return ae.errTooManyRequests;
  if (code === 'auth/popup-closed-by-user') return ae.errPopupClosed;
  if (code === 'auth/popup-blocked') return ae.errPopupBlocked;
  if (code === 'auth/account-exists-with-different-credential') return ae.errAccountDifferentCred;
  if (code === 'auth/unauthorized-domain') return ae.errUnauthorizedDomain;
  if (code === 'auth/network-request-failed') return ae.errNetwork;
  return ae.errGeneric;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  lang,
  theme,
  watermarkEnabled = true,
  watermarkIntense = false,
  onSelectLang,
  onToggleTheme,
  onAuthenticated,
  onToast,
  onLoginPasswordCaptured,
  onBeginAuthFlow,
  onFinishAuthFlow,
  onLoginVerified,
  initialNotice,
  onClearInitialNotice,
}) => {
  const t = getCopy(lang);
  const brandName = readSavedCmsText('brandName', t.brandName);
  const taglineText = readSavedCmsText('tagline', t.tagline);
  const copyrightText = readSavedCmsText('copyright', t.copyright);
  const heroHeadline = readSavedCmsText('heroHeadline', t.auth.heroHeadline);
  const heroSubtitle = readSavedCmsText('heroSubtitle', t.auth.heroSubtitle);
  const ae = getUiCopy(lang).authExt;
  const loginTitle = readSavedCmsText('loginTitle', t.auth.loginTitle);
  const loginSubtitle = readSavedCmsText('loginSubtitle', t.auth.loginSubtitle);
  const registerTitle = readSavedCmsText('registerTitle', t.auth.registerTitle);
  const registerSubtitle = readSavedCmsText('registerSubtitle', t.auth.registerSubtitle);
  const registerWarning = readSavedCmsText('registerWarning', t.auth.rememberWarning);
  const [tab, setTab] = useState<AuthTab>('login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBirthDate, setRegBirthDate] = useState('');
  const [regPhotoDataUrl, setRegPhotoDataUrl] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPin, setRegPin] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regQuestions, setRegQuestions] = useState<[string, string, string]>(() => [
    ...DEFAULT_QUESTION_SUGGESTIONS[lang],
  ] as [string, string, string]);
  const [regAnswers, setRegAnswers] = useState<[string, string, string]>(['', '', '']);

  // Reset Password state (send reset link -> check email & spam folder)
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<'email' | 'sent'>('email');
  const [resetCooldown, setResetCooldown] = useState(0);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState('');
  const [rejectedNeedsRegister, setRejectedNeedsRegister] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const rc = resetCopy(lang);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const timer = window.setTimeout(() => setResetCooldown((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resetCooldown]);

  const switchTab = (next: AuthTab) => {
    if (next === 'reset' && !resetEmail.trim() && loginEmail.trim().includes('@')) {
      setResetEmail(loginEmail.trim());
    }
    setTab(next);
    setFormErrors({});
    setBannerError('');
    setRejectedNeedsRegister(false);
    setResetStep('email');
    if (initialNotice) onClearInitialNotice?.();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('error', ae.invalidImageFile);
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setRegPhotoDataUrl(dataUrl);
    } catch {
      onToast('error', ae.photoProcessFailed);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      errors.loginEmail = ae.loginInvalidEmail;
    }
    if (!loginPassword) {
      errors.loginPassword = ae.loginPasswordRequired;
    }
    setFormErrors(errors);
    setBannerError('');
    setRejectedNeedsRegister(false);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    onBeginAuthFlow?.();
    try {
      const isDeleted = await checkEmailDeletedInRegistry(cleanEmail);
      if (isDeleted === true) {
        onFinishAuthFlow?.();
        setBannerError(ae.accountPermanentlyDeletedLogin);
        setRejectedNeedsRegister(false);
        onToast('error', ae.accountPermanentlyDeletedLogin);
        return;
      }

      const cred = await signInWithEmailAndPassword(auth, cleanEmail, loginPassword);
      const loaded = await loadCloudAccountAndSecurity(cred.user.uid);
      const decision = evaluateSignInGate({
        intent: 'login',
        presence: {
          hasAccountDoc: Boolean(loaded.account && loaded.profile),
          hasSecurityDoc: Boolean(loaded.security),
        },
        isNewAuthUser: false,
        allowSetupForUid: false,
      });

      if (decision.action !== 'allow-app' || !loaded.account || !loaded.profile || !loaded.security) {
        const [deletedAfter, hasRegistryEntry] = await Promise.all([
          checkEmailDeletedInRegistry(cleanEmail),
          checkEmailRegisteredInRegistry(cleanEmail),
        ]);
        const shouldHeal = shouldSelfHealDeletedAccount({
          intent: 'login',
          presence: {
            hasAccountDoc: Boolean(loaded.account || loaded.profile),
            hasSecurityDoc: Boolean(loaded.security),
          },
          hasEmailRegistryEntry: hasRegistryEntry,
          allowSetupForUid: false,
        });
        let permanentlyBlocked = deletedAfter === true;
        if (shouldHeal) {
          permanentlyBlocked = (await finalizeOrphanedDeletedEmail(cleanEmail)) || permanentlyBlocked;
          await deleteUser(cred.user).catch(() => {});
        }
        await signOut(auth).catch(() => {});
        onFinishAuthFlow?.();
        const errMsg = permanentlyBlocked
          ? ae.accountPermanentlyDeletedLogin
          : ae.accountDeletedOrNotRegistered;
        setBannerError(errMsg);
        setRejectedNeedsRegister(!permanentlyBlocked);
        onToast('error', errMsg);
        return;
      }

      // Keep password strictly in memory for automatic vault unlock & post-reset sync.
      onLoginPasswordCaptured?.(loginPassword);
      onToast('success', ae.loginSuccess);
      const nextSession: CloudAuthSession = {
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName: cred.user.displayName || cred.user.email || 'User',
        emailVerified: cred.user.emailVerified,
      };
      if (onLoginVerified) {
        onLoginVerified({
          session: nextSession,
          account: loaded.account,
          profile: loaded.profile,
          security: loaded.security,
          password: loginPassword,
        });
      } else {
        onFinishAuthFlow?.();
      }
    } catch (err) {
      onFinishAuthFlow?.();
      const msg = mapFirebaseAuthError(err, lang);
      setBannerError(msg);
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateExtendedRegistrationInput({
      fullName: regName,
      email: regEmail,
      phone: regPhone,
      birthDate: regBirthDate,
      password: regPassword,
      pin: regPin,
      questions: regQuestions,
      answers: regAnswers,
    });
    if (!validation.valid) {
      const mapped: Record<string, string> = {};
      if (validation.errors.fullName) mapped.regName = ae.regNameRequired;
      if (validation.errors.email) mapped.regEmail = ae.regEmailInvalid;
      if (validation.errors.phone) mapped.regPhone = ae.regPhoneInvalid;
      if (validation.errors.birthDate) mapped.regBirthDate = ae.regDobInvalid;
      if (validation.errors.password) mapped.regPassword = ae.regPasswordMin;
      if (validation.errors.pin) mapped.regPin = ae.regPin6;
      for (let i = 0; i < 3; i += 1) {
        if (validation.errors[`question${i}`])
          mapped[`regQ${i}`] = fmt(ae.regQuestionRequired, { n: i + 1 });
        if (validation.errors[`answer${i}`])
          mapped[`regA${i}`] = fmt(ae.regAnswerRequired, { n: i + 1 });
      }
      setFormErrors(mapped);
      setBannerError(ae.regCompleteRequired);
      return;
    }

    setFormErrors({});
    setBannerError('');
    setRejectedNeedsRegister(false);
    setSubmitting(true);
    onBeginAuthFlow?.();
    try {
      const cleanEmail = regEmail.trim().toLowerCase();
      const isDeleted = await checkEmailDeletedInRegistry(cleanEmail);
      if (isDeleted !== false) {
        onFinishAuthFlow?.();
        const msg =
          isDeleted === true ? ae.accountPermanentlyDeletedRegister : ae.errNetwork;
        setFormErrors({ regEmail: msg });
        setBannerError(msg);
        onToast('error', msg);
        return;
      }

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, regPassword);
      await updateProfile(cred.user, { displayName: regName.trim() }).catch(() => {});
      void sendBrandedVerificationEmail(cred.user, lang).catch(() => {});

      const initialized = await initializeCloudVaultAccount({
        uid: cred.user.uid,
        email: cred.user.email || regEmail.trim().toLowerCase(),
        fullName: regName.trim(),
        phone: regPhone.trim(),
        birthDate: regBirthDate.trim(),
        photoDataUrl: regPhotoDataUrl,
        masterPassword: regPassword,
        pin: regPin,
        questions: regQuestions,
        answers: regAnswers,
        language: lang,
        theme,
        purgeOrphaned: true,
      });

      onToast('success', ae.regCloudSuccess);

      onAuthenticated({
        session: {
          uid: cred.user.uid,
          email: cred.user.email || regEmail.trim().toLowerCase(),
          displayName: regName.trim(),
          emailVerified: cred.user.emailVerified,
        },
        account: initialized.account,
        profile: initialized.profile,
        security: initialized.security,
        dek: initialized.dek,
        recoveryKey: initialized.recoveryKey,
      });
    } catch (err) {
      onFinishAuthFlow?.();
      const msg = mapFirebaseAuthError(err, lang);
      setBannerError(msg);
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const sendResetCodeToEmail = async () => {
    if (resetCooldown > 0) return;
    setBannerError('');
    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormErrors({ resetEmail: rc.invalidEmailErr });
      return;
    }
    setFormErrors({});
    setSubmitting(true);
    try {
      // Permanently deleted accounts can never reset passwords (fail closed if check errors).
      const isDeleted = await checkEmailDeletedInRegistry(cleanEmail);
      if (isDeleted !== false) {
        setResetStep('email');
        const msg =
          isDeleted === true ? ae.accountDeletedResetBlocked : ae.errNetwork;
        setFormErrors({ resetEmail: msg });
        setBannerError(msg);
        onToast('error', msg);
        return;
      }

      // Strictly require an active entry in the privacy-preserving hash registry.
      const registryResult = await checkEmailRegisteredInRegistry(cleanEmail);
      if (registryResult !== true) {
        setResetStep('email');
        setFormErrors({ resetEmail: rc.emailNotRegisteredErr });
        setBannerError(rc.emailNotRegisteredErr);
        onToast('error', rc.emailNotRegisteredErr);
        return;
      }

      await sendBrandedPasswordResetEmail(cleanEmail, lang);
      setResetStep('sent');
      setResetCooldown(60);
      onToast('success', rc.sentToast);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      const msg = mapFirebaseAuthError(err, lang, 'reset');
      if (code === 'auth/user-not-found') {
        setResetStep('email');
      }
      setFormErrors({ resetEmail: msg });
      setBannerError(msg);
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetCodeToEmail();
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F6F9F7]/90 dark:bg-[#0E1411]/90 text-[15px] sm:text-sm text-[#111915] dark:text-[#EEF4F0] placeholder:text-neutral-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 transition-all';

  return (
    <div className="relative min-h-screen bg-transparent text-[#111915] dark:text-[#EEF4F0] flex flex-col overflow-x-clip">
      {/* Subtle compositor-only emerald background ambience */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-emerald-drift absolute -top-24 -left-24 w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full bg-emerald-500/10 dark:bg-emerald-500/12 blur-3xl" />
        <div className="animate-emerald-drift-alt absolute -bottom-24 -right-24 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] rounded-full bg-green-600/10 dark:bg-green-500/10 blur-3xl" />
      </div>

      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] pb-3.5 sm:pt-[max(env(safe-area-inset-top,0px),1rem)] sm:pb-4 flex items-center justify-between gap-3 border-b border-neutral-200/80 dark:border-[#1E2B24]">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0 min-w-0">
          <BrandMark size={34} />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
            {brandName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSelector lang={lang} onSelectLang={onSelectLang} />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white/95 dark:bg-[#151D19]/95 flex items-center justify-center hover:border-[#15803D] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#4ADE80]" />
            ) : (
              <Moon className="w-4 h-4 text-[#15803D]" />
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start lg:items-center">
        {/* Left Hero Pitch */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="order-2 lg:order-1 lg:col-span-5 space-y-6 lg:sticky lg:top-24"
        >
          <div className="space-y-3.5">
            <p className="text-xs sm:text-sm font-semibold text-[#15803D] dark:text-[#4ADE80]">
              PT Artha Digital Works · {taglineText}
            </p>
            <h1
              data-testid="hero-headline"
              className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-balance leading-[1.16]"
            >
              {heroHeadline}
            </h1>
            <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-lg">
              {heroSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-5 pt-5 border-t border-neutral-200 dark:border-[#1E2B24] max-w-lg">
            <div>
              <p className="font-display text-sm font-bold text-[#15803D] dark:text-[#4ADE80]">
                {t.auth.featureSyncTitle}
              </p>
              <p className="mt-1 text-xs leading-snug text-neutral-500 dark:text-neutral-400">
                {t.auth.featureSyncDesc}
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#15803D] dark:text-[#4ADE80]">
                {t.auth.featureEncTitle}
              </p>
              <p className="mt-1 text-xs leading-snug text-neutral-500 dark:text-neutral-400">
                {t.auth.featureEncDesc}
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#15803D] dark:text-[#4ADE80]">
                {t.auth.featureShieldTitle}
              </p>
              <p className="mt-1 text-xs leading-snug text-neutral-500 dark:text-neutral-400">
                {t.auth.featureShieldDesc}
              </p>
            </div>
          </div>
        </motion.section>

        {/* Right Auth Card with Diagonal Watermark */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
          className="order-1 lg:order-2 lg:col-span-7 flex justify-center lg:justify-end"
        >
          <div className="relative overflow-hidden w-full max-w-[540px] rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white/92 dark:bg-[#151D19]/92 p-5 sm:p-7 md:p-8 shadow-sm">
            <DiagonalWatermark
              variant="card"
              enabled={watermarkEnabled}
              intense={watermarkIntense}
            />

            <div className="relative z-10">
              {/* Segmented Tab Bar */}
              <div
                role="tablist"
                aria-label={`${t.auth.tabLogin} / ${t.auth.tabRegister} / ${t.auth.tabForgot}`}
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF3F0]/95 dark:bg-[#0E1411]/95 mb-6"
              >
                {(
                  [
                    ['login', t.auth.tabLogin],
                    ['register', t.auth.tabRegister],
                    ['reset', t.auth.tabForgot],
                  ] as const
                ).map(([key, label]) => {
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchTab(key)}
                      className={`relative min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap px-2 ${
                        active
                          ? 'text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111915] dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-tab-indicator"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#15803D] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                {initialNotice && (
                  <motion.div
                    key="auth-return-notice"
                    role="status"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="mb-4 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>{initialNotice.text}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {bannerError && (
                  <motion.div
                    key="auth-error-banner"
                    role="alert"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="mb-4 rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200 leading-relaxed flex items-start gap-2.5"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1.5 min-w-0">
                      <p>{bannerError}</p>
                      {rejectedNeedsRegister && tab === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchTab('register')}
                          className="font-semibold text-[#15803D] dark:text-[#4ADE80] underline underline-offset-2"
                        >
                          {ae.goToRegisterBtn}
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {tab === 'login' && (
                  <motion.form
                    key="tab-login"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleLoginSubmit}
                    className="space-y-4"
                    noValidate
                  >
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold">{loginTitle}</h2>
                      <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                        {loginSubtitle}
                      </p>
                    </div>

                    <div>
                      <label htmlFor="login-email" className="block text-xs font-medium mb-1.5">
                        {t.auth.email}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={`${inputClass} ps-10`}
                        />
                      </div>
                      {formErrors.loginEmail && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {formErrors.loginEmail}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="login-password" className="block text-xs font-medium mb-1.5">
                        {t.auth.password}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                        <input
                          id="login-password"
                          type={showLoginPwd ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`${inputClass} ps-10 pe-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPwd((v) => !v)}
                          aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                          className="absolute end-1.5 top-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-neutral-400 hover:text-[#15803D] transition-colors"
                        >
                          {showLoginPwd ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {formErrors.loginPassword && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {formErrors.loginPassword}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => switchTab('reset')}
                        className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] hover:underline whitespace-nowrap"
                      >
                        {t.auth.forgotLink}
                      </button>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
                    >
                      {submitting ? t.common.loading : t.auth.signInBtn}
                    </motion.button>
                  </motion.form>
                )}

                {tab === 'register' && (
                  <motion.form
                    key="tab-register"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleRegisterSubmit}
                    className="space-y-4"
                    noValidate
                  >
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold">{registerTitle}</h2>
                      <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                        {registerSubtitle}
                      </p>
                    </div>

                    {/* Required reminder warning */}
                    <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <p className="text-xs font-semibold leading-relaxed">{registerWarning}</p>
                    </div>

                    {/* Profile Photo Upload */}
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl border border-neutral-200 dark:border-[#24322A] bg-[#EEF3F0] dark:bg-[#0E1411] overflow-hidden flex items-center justify-center shrink-0">
                        {regPhotoDataUrl ? (
                          <img
                            src={regPhotoDataUrl}
                            alt="Foto Profil"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <UserIcon className="w-7 h-7 text-[#15803D] dark:text-[#4ADE80]" />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="min-h-[40px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors">
                          <Camera className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                          <span>{ae.uploadPhoto}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="hidden"
                          />
                        </label>
                        {regPhotoDataUrl && (
                          <button
                            type="button"
                            onClick={() => setRegPhotoDataUrl('')}
                            aria-label={ae.removePhoto}
                            className="min-h-[40px] min-w-[40px] rounded-xl border border-neutral-200 dark:border-[#24322A] flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <p className="w-full text-[11px] text-neutral-500 dark:text-neutral-400">
                          {ae.optionalJpgPng}
                        </p>
                      </div>
                    </div>

                    {/* Personal Identity Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label htmlFor="reg-name" className="block text-xs font-medium mb-1">
                          {ae.fullName}
                        </label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                          <input
                            id="reg-name"
                            type="text"
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder={ae.namePlaceholder}
                            className={`${inputClass} ps-10`}
                          />
                        </div>
                        {formErrors.regName && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {formErrors.regName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="reg-email" className="block text-xs font-medium mb-1">
                          {t.auth.email}
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={inputClass}
                        />
                        {formErrors.regEmail && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {formErrors.regEmail}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="reg-phone" className="block text-xs font-medium mb-1">
                          {t.auth.phone}
                        </label>
                        <input
                          id="reg-phone"
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="081234567890"
                          className={inputClass}
                        />
                        {formErrors.regPhone && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {formErrors.regPhone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="reg-dob" className="block text-xs font-medium mb-1">
                          {ae.dateOfBirth}
                        </label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                          <input
                            id="reg-dob"
                            type="date"
                            max={new Date().toISOString().slice(0, 10)}
                            value={regBirthDate}
                            onChange={(e) => setRegBirthDate(e.target.value)}
                            className={`${inputClass} ps-10`}
                          />
                        </div>
                        {formErrors.regBirthDate && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {formErrors.regBirthDate}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="reg-pin" className="block text-xs font-medium mb-1">
                          {t.auth.pin6}
                        </label>
                        <input
                          id="reg-pin"
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={regPin}
                          onChange={(e) => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="••••••"
                          className={`${inputClass} font-mono tracking-widest`}
                        />
                        {formErrors.regPin && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {formErrors.regPin}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="reg-password" className="block text-xs font-medium mb-1">
                          {t.auth.password}
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                          <input
                            id="reg-password"
                            type={showRegPwd ? 'text' : 'password'}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder={ae.min8Chars}
                            className={`${inputClass} ps-10 pe-11`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPwd((v) => !v)}
                            aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                            className="absolute end-1.5 top-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-neutral-400 hover:text-[#15803D]"
                          >
                            {showRegPwd ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        {formErrors.regPassword && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {formErrors.regPassword}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 3 Custom Security Questions */}
                    <div className="pt-3 border-t border-neutral-200 dark:border-[#1E2B24] space-y-3">
                      <div className="flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                        <h3 className="text-xs font-bold text-[#111915] dark:text-[#EEF4F0]">
                          {ae.customQuestionsTitle}
                        </h3>
                      </div>

                      {[0, 1, 2].map((idx) => (
                        <div key={idx} className="space-y-1.5">
                          <label
                            htmlFor={`reg-q-${idx}`}
                            className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
                          >
                            {fmt(ae.questionLabel, { n: idx + 1 })}
                          </label>
                          <input
                            id={`reg-q-${idx}`}
                            type="text"
                            value={regQuestions[idx]}
                            onChange={(e) => {
                              const next = [...regQuestions] as [string, string, string];
                              next[idx] = e.target.value;
                              setRegQuestions(next);
                            }}
                            placeholder={ae.customQuestionPlaceholder}
                            className={inputClass}
                          />
                          {formErrors[`regQ${idx}`] && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                              {formErrors[`regQ${idx}`]}
                            </p>
                          )}
                          <input
                            id={`reg-a-${idx}`}
                            type="text"
                            value={regAnswers[idx]}
                            onChange={(e) => {
                              const next = [...regAnswers] as [string, string, string];
                              next[idx] = e.target.value;
                              setRegAnswers(next);
                            }}
                            placeholder={fmt(ae.answerLabel, { n: idx + 1 })}
                            aria-label={fmt(ae.answerLabel, { n: idx + 1 })}
                            className={inputClass}
                          />
                          {formErrors[`regA${idx}`] && (
                            <p className="text-xs text-red-600 dark:text-red-400">
                              {formErrors[`regA${idx}`]}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
                    >
                      {submitting ? t.common.loading : t.auth.registerBtn}
                    </motion.button>
                  </motion.form>
                )}

                {tab === 'reset' && (
                  <motion.div
                    key={`tab-reset-${resetStep}`}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    {resetStep === 'email' ? (
                      <form onSubmit={handleResetRequestSubmit} className="space-y-4" noValidate>
                        <div>
                          <h2 className="font-display text-xl sm:text-2xl font-bold">
                            {t.auth.forgotTitle}
                          </h2>
                          <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                            {rc.descStep1}
                          </p>
                        </div>

                        <div>
                          <label htmlFor="reset-email" className="block text-xs font-medium mb-1.5">
                            {t.auth.email}
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-neutral-400 absolute start-3.5 top-3.5 pointer-events-none" />
                            <input
                              id="reset-email"
                              type="email"
                              value={resetEmail}
                              onChange={(e) => {
                                setResetEmail(e.target.value);
                                if (formErrors.resetEmail) {
                                  setFormErrors((prev) => ({ ...prev, resetEmail: '' }));
                                }
                                if (bannerError) setBannerError('');
                              }}
                              placeholder="you@example.com"
                              className={`${inputClass} ps-10`}
                            />
                          </div>
                          {formErrors.resetEmail && (
                            <p
                              role="alert"
                              data-testid="reset-email-error"
                              className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                            >
                              {formErrors.resetEmail}
                            </p>
                          )}
                        </div>

                        <motion.button
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.985 }}
                          type="submit"
                          disabled={submitting || resetCooldown > 0}
                          className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                        >
                          {submitting
                            ? t.common.loading
                            : resetCooldown > 0
                              ? `${rc.resendBtn} (${resetCooldown}s)`
                              : rc.sendBtn}
                        </motion.button>
                      </form>
                    ) : (
                      <div className="space-y-4" data-testid="reset-sent-card">
                        <div className="text-center space-y-2 pt-1">
                          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center mx-auto">
                            <MailCheck className="w-7 h-7" />
                          </div>
                          <h2 className="font-display text-xl sm:text-2xl font-bold">
                            {rc.sentHeading}
                          </h2>
                          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                            {rc.sentSubtitle}
                          </p>
                          <p className="text-sm font-semibold text-[#111915] dark:text-[#EEF4F0] break-all">
                            {resetEmail.trim().toLowerCase()}
                          </p>
                        </div>

                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3.5 text-xs text-emerald-950 dark:text-emerald-100 space-y-2">
                          <div className="flex items-center gap-2 font-semibold text-[#15803D] dark:text-[#4ADE80]">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Privacy Protector</span>
                          </div>
                          <ul className="list-disc ps-5 space-y-1.5 leading-relaxed text-emerald-900/90 dark:text-emerald-100/90">
                            <li>{rc.sentBullet1}</li>
                            <li>{rc.sentBullet2}</li>
                            <li>{rc.sentBullet3}</li>
                          </ul>
                        </div>

                        <div className="space-y-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => switchTab('login')}
                            className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>{rc.backToLogin}</span>
                          </button>

                          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1">
                            <button
                              type="button"
                              disabled={submitting || resetCooldown > 0}
                              onClick={() => void sendResetCodeToEmail()}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] hover:underline disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${submitting ? 'animate-spin' : ''}`} />
                              <span>
                                {resetCooldown > 0
                                  ? `${rc.resendBtn} (${resetCooldown}s)`
                                  : rc.resendBtn}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetStep('email');
                                setBannerError('');
                                setFormErrors({});
                              }}
                              className="text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-[#111915] dark:hover:text-white hover:underline"
                            >
                              {rc.changeEmail}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.section>
      </main>

      <footer className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-[max(env(safe-area-inset-bottom,0px),1.25rem)] border-t border-neutral-200/80 dark:border-[#1E2B24] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
        <span>{copyrightText}</span>
        <span>{taglineText}</span>
      </footer>
    </div>
  );
};
