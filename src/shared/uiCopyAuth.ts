import type { Language } from './types';

export interface AuthUiCopy {
  authExt: {
    errOperationNotAllowed: string;
    errEmailAlreadyInUse: string;
    errInvalidCredential: string;
    errInvalidEmail: string;
    errWeakPassword: string;
    errTooManyRequests: string;
    errPopupClosed: string;
    errPopupBlocked: string;
    errAccountDifferentCred: string;
    errUnauthorizedDomain: string;
    errNetwork: string;
    errGeneric: string;
    invalidImageFile: string;
    photoProcessFailed: string;
    googleConnectedSetup: string;
    googleSignedIn: string;
    loginInvalidEmail: string;
    loginPasswordRequired: string;
    loginSuccess: string;
    regNameRequired: string;
    regEmailInvalid: string;
    regPhoneInvalid: string;
    regDobInvalid: string;
    regPasswordMin: string;
    regPin6: string;
    regQuestionRequired: string;
    regAnswerRequired: string;
    regCompleteRequired: string;
    regCloudSuccess: string;
    uploadPhoto: string;
    removePhoto: string;
    optionalJpgPng: string;
    fullName: string;
    namePlaceholder: string;
    dateOfBirth: string;
    min8Chars: string;
    customQuestionsTitle: string;
    questionLabel: string;
    customQuestionPlaceholder: string;
    answerLabel: string;
    accountDeletedOrNotRegistered: string;
    goToRegisterBtn: string;
    accountPermanentlyDeletedRegister: string;
    accountPermanentlyDeletedLogin: string;
    accountDeletedResetBlocked: string;
  };
  emailAction: {
    accountSecurityLabel: string;
    emailLoginDisabled: string;
    linkProcessFailed: string;
    pwdMin8: string;
    pwdMismatch: string;
    pwdUpdatedToast: string;
    pwdWeak: string;
    pwdSaveFailed: string;
    enterValidEmail: string;
    freshLinkSentToast: string;
    tooManyRequests: string;
    resendFailed: string;
    strengthVeryStrong: string;
    strengthStrong: string;
    strengthFair: string;
    strengthWeak: string;
    strengthLabel: string;
    verifyingTitle: string;
    verifyingSubtitle: string;
    resetTitle: string;
    resetForPrefix: string;
    resetForSuffix: string;
    newPassword: string;
    confirmNewPassword: string;
    reenterPassword: string;
    saveNewPassword: string;
    expiredTitle: string;
    expiredBody: string;
    resendSentNotice: string;
    accountEmailLabel: string;
    resendCountdown: string;
    sendFreshLink: string;
    backToLogin: string;
    resetSuccessTitle: string;
    verifySuccessTitle: string;
    resetSuccessBody: string;
    verifySuccessBody: string;
    resetLoginNotice: string;
    verifyLoginNotice: string;
    goToApp: string;
    errorTitle: string;
    accountDeletedResetBlocked: string;
  };
  vaultGate: {
    nameRequired: string;
    phoneInvalid: string;
    dobInvalid: string;
    masterPwdMin: string;
    pin6: string;
    completeQuestions: string;
    setupReadyToast: string;
    firestoreDenied: string;
    setupFailed: string;
    setupTitle: string;
    setupSubtitle: string;
    vaultMasterPassword: string;
    customQuestionsTitle: string;
    activateVault: string;
    syncSuccessToast: string;
    syncFailedToast: string;
    unlockPwdMismatch: string;
    pinMustBe6: string;
    localPinMissing: string;
    pinWiped: string;
    pinWrongRemaining: string;
    identityVerified: string;
    identityMismatch: string;
    vaultRecovered: string;
    invalidRecoveryKey: string;
    unlockSubtitle: string;
    syncBannerTitle: string;
    syncBannerBody: string;
    tabPin: string;
    tabPass: string;
    tabOld: string;
    tabQa: string;
    tabKey: string;
    oldPwdPlaceholder: string;
    masterPwdPlaceholder: string;
    regNamePlaceholder: string;
    verifyAndUnlock: string;
    questionPlaceholder: string;
    answerPlaceholder: string;
  };
  recoveryModal: {
    copiedToast: string;
    copyFailedToast: string;
    downloadedToast: string;
    title: string;
    subtitle: string;
    warning: string;
    copied: string;
    copyKey: string;
    downloadTxt: string;
    acknowledge: string;
    continueToVault: string;
  };
}

export const UI_COPY_AUTH: Record<Language, AuthUiCopy> = {
  id: {
    authExt: {
      errOperationNotAllowed:
        'Metode login Email/Password belum diaktifkan di Firebase Console. Aktifkan Email/Password di Authentication → Sign-in method.',
      errEmailAlreadyInUse: 'Email tersebut sudah terdaftar. Silakan masuk di tab Masuk.',
      errInvalidCredential: 'Email atau kata sandi tidak sesuai.',
      errInvalidEmail: 'Format email tidak valid.',
      errWeakPassword: 'Kata sandi minimal 8 karakter.',
      errTooManyRequests: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
      errPopupClosed: 'Jendela login Google ditutup sebelum selesai.',
      errPopupBlocked:
        'Pop-up login Google diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.',
      errAccountDifferentCred:
        'Email ini sudah terdaftar dengan metode Email/Password. Silakan masuk menggunakan email dan kata sandi.',
      errUnauthorizedDomain:
        'Domain ini belum diizinkan di Firebase Console. Tambahkan domain Anda di Authentication → Settings → Authorized domains.',
      errNetwork: 'Koneksi internet bermasalah. Periksa jaringan Anda.',
      errGeneric: 'Autentikasi gagal. Periksa data dan koneksi Anda.',
      invalidImageFile: 'Pilih file gambar yang valid.',
      photoProcessFailed: 'Gagal memproses foto profil.',
      googleConnectedSetup: 'Berhasil terhubung dengan Google. Lanjutkan menyiapkan brankas Anda.',
      googleSignedIn: 'Berhasil masuk dengan akun Google.',
      loginInvalidEmail: 'Masukkan alamat email terdaftar yang valid.',
      loginPasswordRequired: 'Kata sandi wajib diisi.',
      loginSuccess: 'Berhasil masuk ke akun Anda.',
      regNameRequired: 'Nama lengkap wajib diisi.',
      regEmailInvalid: 'Format email tidak valid.',
      regPhoneInvalid: 'Nomor telepon tidak valid.',
      regDobInvalid: 'Masukkan tanggal lahir yang valid (bukan di masa depan).',
      regPasswordMin: 'Kata sandi minimal 8 karakter.',
      regPin6: 'PIN harus tepat 6 digit angka.',
      regQuestionRequired: 'Pertanyaan {n} wajib diisi.',
      regAnswerRequired: 'Jawaban {n} wajib diisi.',
      regCompleteRequired: 'Mohon lengkapi semua kolom wajib pendaftaran.',
      regCloudSuccess: 'Akun cloud berhasil dibuat! Simpan Recovery Key Anda.',
      uploadPhoto: 'Unggah Foto Profil',
      removePhoto: 'Hapus foto',
      optionalJpgPng: 'Opsional · JPG/PNG',
      fullName: 'Nama Lengkap',
      namePlaceholder: 'Contoh: Budi Santoso',
      dateOfBirth: 'Tanggal Lahir',
      min8Chars: 'Minimal 8 karakter',
      customQuestionsTitle: '3 Pertanyaan Keamanan (Bisa Custom)',
      questionLabel: 'Pertanyaan Keamanan {n}',
      customQuestionPlaceholder: 'Tulis pertanyaan custom Anda...',
      answerLabel: 'Jawaban {n}',
      accountDeletedOrNotRegistered:
        'Akun ini belum terdaftar atau sudah dihapus. Silakan buat akun baru melalui tab Daftar.',
      goToRegisterBtn: 'Buka Tab Daftar',
      accountPermanentlyDeletedRegister:
        'Email ini berasal dari akun yang sudah dihapus permanen dan tidak dapat digunakan untuk mendaftar lagi.',
      accountPermanentlyDeletedLogin:
        'Akun ini telah dihapus secara permanen dan tidak dapat digunakan untuk masuk lagi.',
      accountDeletedResetBlocked:
        'Akun dengan email ini telah dihapus secara permanen dan tidak dapat mengatur ulang kata sandi.',
    },
    emailAction: {
      accountSecurityLabel: 'PT Artha Digital Works · Keamanan Akun',
      emailLoginDisabled:
        'Metode Email/Password belum diaktifkan di Firebase Console. Buka Build → Authentication → Sign-in method → Email/Password lalu aktifkan terlebih dahulu.',
      linkProcessFailed:
        'Tidak dapat memproses tautan saat ini. Periksa koneksi internet Anda lalu coba kembali.',
      pwdMin8: 'Kata sandi baru minimal harus 8 karakter.',
      pwdMismatch: 'Konfirmasi kata sandi tidak cocok.',
      pwdUpdatedToast: 'Kata sandi login berhasil diperbarui.',
      pwdWeak: 'Kata sandi terlalu lemah. Gunakan kombinasi huruf besar, angka, dan simbol.',
      pwdSaveFailed: 'Gagal menyimpan kata sandi baru. Silakan coba lagi atau minta tautan baru.',
      enterValidEmail: 'Masukkan alamat email terdaftar yang valid.',
      freshLinkSentToast: 'Tautan reset baru telah dikirim. Buka email terbaru Anda.',
      tooManyRequests: 'Terlalu banyak permintaan. Tunggu beberapa menit sebelum mencoba lagi.',
      resendFailed: 'Gagal mengirim ulang tautan. Pastikan email benar dan koneksi stabil.',
      strengthVeryStrong: 'Sangat Kuat',
      strengthStrong: 'Kuat',
      strengthFair: 'Cukup',
      strengthWeak: 'Lemah',
      strengthLabel: 'Kekuatan sandi: ',
      verifyingTitle: 'Memverifikasi Tautan Aman...',
      verifyingSubtitle:
        'Mohon tunggu sebentar, PT Artha Digital Works sedang memeriksa keaslian tautan Anda.',
      resetTitle: 'Atur Ulang Kata Sandi Baru',
      resetForPrefix: 'Tautan terverifikasi untuk akun ',
      resetForSuffix: '. Silakan buat kata sandi login baru yang kuat.',
      newPassword: 'Kata Sandi Baru',
      confirmNewPassword: 'Konfirmasi Kata Sandi Baru',
      reenterPassword: 'Ulangi kata sandi baru',
      saveNewPassword: 'Simpan Kata Sandi Baru',
      expiredTitle: 'Tautan Sudah Kedaluwarsa atau Pernah Dipakai',
      expiredBody:
        'Demi keamanan akun Anda, setiap tautan verifikasi PT Artha Digital Works hanya berlaku 1 kali pakai dan kedaluwarsa setelah 1 jam. Jika Anda meminta lebih dari 1 kali, tautan sebelumnya otomatis tidak aktif.',
      resendSentNotice:
        'Tautan reset baru berhasil dikirim! Buka hanya email terbaru, atau salin link lalu buka langsung di Chrome/Safari.',
      accountEmailLabel: 'Email Akun Anda',
      resendCountdown: 'Kirim Ulang ({n}d)',
      sendFreshLink: 'Kirim Ulang Link Reset Baru',
      backToLogin: 'Kembali ke Halaman Masuk',
      resetSuccessTitle: 'Kata Sandi Berhasil Diperbarui!',
      verifySuccessTitle: 'Email Berhasil Diverifikasi!',
      resetSuccessBody:
        'Kata sandi akun utama Anda sudah diperbarui. Saat masuk kembali dengan kata sandi baru, cukup buka brankas sekali (lewat PIN, Pertanyaan Keamanan, Recovery Key, atau sandi lama) dan kata sandi brankas akan otomatis disinkronkan dengan kata sandi baru Anda.',
      verifySuccessBody:
        'Alamat email Anda telah terkonfirmasi resmi di sistem Privacy Protector by PT Artha Digital Works.',
      resetLoginNotice: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.',
      verifyLoginNotice: 'Email berhasil diverifikasi. Selamat datang di Privacy Protector.',
      goToApp: 'Masuk ke Privacy Protector',
      errorTitle: 'Tautan Tidak Dapat Diproses',
      accountDeletedResetBlocked:
        'Akun dengan email ini telah dihapus secara permanen sehingga reset kata sandi tidak dapat dilakukan.',
    },
    vaultGate: {
      nameRequired: 'Nama lengkap wajib diisi.',
      phoneInvalid: 'Nomor telepon tidak valid.',
      dobInvalid: 'Masukkan tanggal lahir yang valid (bukan di masa depan).',
      masterPwdMin: 'Master Password brankas minimal 8 karakter.',
      pin6: 'PIN harus tepat 6 digit angka.',
      completeQuestions: 'Lengkapi 3 pertanyaan keamanan beserta jawabannya.',
      setupReadyToast: 'Brankas cloud siap digunakan! Simpan Recovery Key Anda.',
      firestoreDenied:
        'Izin penyimpanan brankas ditolak oleh aturan Firestore. Silakan coba muat ulang halaman lalu ulangi.',
      setupFailed: 'Gagal menyiapkan brankas di Firebase. Periksa koneksi Anda lalu coba lagi.',
      setupTitle: 'Siapkan Kunci Brankas Cloud',
      setupSubtitle:
        'Buat Master Password & PIN 6 digit untuk mengenkripsi seluruh kata sandi Anda di Firebase Firestore.',
      vaultMasterPassword: 'Master Password Brankas',
      customQuestionsTitle: '3 Pertanyaan Keamanan (Bisa Custom)',
      activateVault: 'Aktifkan Brankas Cloud',
      syncSuccessToast:
        'Brankas terbuka & kata sandi brankas berhasil disinkronkan dengan kata sandi akun baru Anda!',
      syncFailedToast:
        'Brankas terbuka, tetapi sinkronisasi otomatis kata sandi brankas gagal. Silakan perbarui di Pengaturan.',
      unlockPwdMismatch:
        'Kata sandi brankas tidak cocok. Jika Anda baru saja mereset kata sandi lewat email, buka brankas sekali lewat PIN, Tanya, atau Recovery Key (atau sandi lama) agar otomatis tersinkron.',
      pinMustBe6: 'Masukkan tepat 6 digit angka PIN.',
      localPinMissing: 'PIN cepat belum tersedia di perangkat ini. Masuk dengan Sandi.',
      pinWiped:
        'PIN salah 5 kali — kunci PIN perangkat dihapus. Masuk dengan Sandi lalu atur ulang PIN di Pengaturan.',
      pinWrongRemaining: 'PIN salah. Sisa percobaan: {n}.',
      identityVerified: 'Identitas terverifikasi! Brankas berhasil dibuka.',
      identityMismatch: 'Informasi tidak sesuai (Nama, Tanggal Lahir, No HP, atau Jawaban salah).',
      vaultRecovered: 'Brankas berhasil dipulihkan.',
      invalidRecoveryKey: 'Recovery Key tidak valid.',
      unlockSubtitle:
        'Buka kunci brankas cloud Anda menggunakan PIN, Sandi, Pertanyaan, atau Recovery Key.',
      syncBannerTitle: 'Sinkronkan Kata Sandi Brankas',
      syncBannerBody:
        'Kata sandi akun utama Anda baru berubah. Buka brankas sekali lewat PIN, Tanya, Recovery Key, atau Sandi Lama — setelah terbuka, kata sandi brankas akan otomatis disamakan dengan kata sandi akun baru Anda.',
      tabPin: 'PIN',
      tabPass: 'Sandi',
      tabOld: 'Lama',
      tabQa: 'Tanya',
      tabKey: 'Key',
      oldPwdPlaceholder: 'Masukkan kata sandi brankas sebelumnya',
      masterPwdPlaceholder: 'Masukkan Master Password brankas',
      regNamePlaceholder: 'Nama lengkap terdaftar',
      verifyAndUnlock: 'Verifikasi & Buka Brankas',
      questionPlaceholder: 'Pertanyaan {n}',
      answerPlaceholder: 'Jawaban {n}',
    },
    recoveryModal: {
      copiedToast: 'Recovery Key disalin ke clipboard.',
      copyFailedToast: 'Gagal menyalin otomatis. Gunakan tombol Unduh.',
      downloadedToast: 'File Recovery Key diunduh.',
      title: 'Simpan Recovery Key Anda',
      subtitle:
        'Kunci ini hanya ditampilkan satu kali. Gunakan di tab Recovery jika Anda lupa kata sandi dan PIN.',
      warning:
        'Jangan bagikan kunci ini kepada siapa pun. Unduh atau salin ke tempat aman sebelum melanjutkan.',
      copied: 'Disalin',
      copyKey: 'Salin Kunci',
      downloadTxt: 'Unduh File .txt',
      acknowledge: 'Saya sudah menyimpan Recovery Key ini di tempat yang aman.',
      continueToVault: 'Lanjutkan ke Brankas',
    },
  },

  en: {
    authExt: {
      errOperationNotAllowed:
        'Email/Password sign-in is disabled in Firebase Console. Enable Email/Password under Authentication → Sign-in method.',
      errEmailAlreadyInUse: 'This email is already registered. Please sign in.',
      errInvalidCredential: 'Incorrect email or password.',
      errInvalidEmail: 'Invalid email format.',
      errWeakPassword: 'Password must be at least 8 characters.',
      errTooManyRequests: 'Too many attempts. Please wait and try again.',
      errPopupClosed: 'Google sign-in window was closed before completing.',
      errPopupBlocked:
        'Google sign-in popup was blocked by your browser. Please allow popups and try again.',
      errAccountDifferentCred:
        'This email is already registered with Email/Password. Please sign in using your email and password.',
      errUnauthorizedDomain:
        'This domain is not authorized in Firebase Console. Add it under Authentication → Settings → Authorized domains.',
      errNetwork: 'Network error. Please check your internet connection.',
      errGeneric: 'Authentication failed. Please check your details and connection.',
      invalidImageFile: 'Please choose a valid image file.',
      photoProcessFailed: 'Unable to process profile photo.',
      googleConnectedSetup: 'Connected with Google. Please complete your vault setup.',
      googleSignedIn: 'Signed in with Google.',
      loginInvalidEmail: 'Enter a valid email address.',
      loginPasswordRequired: 'Password is required.',
      loginSuccess: 'Signed in successfully.',
      regNameRequired: 'Full name is required.',
      regEmailInvalid: 'Valid email is required.',
      regPhoneInvalid: 'Valid phone number is required.',
      regDobInvalid: 'Enter a valid date of birth (not in the future).',
      regPasswordMin: 'Minimum 8 characters required.',
      regPin6: 'PIN must be 6 digits.',
      regQuestionRequired: 'Question {n} required.',
      regAnswerRequired: 'Answer {n} required.',
      regCompleteRequired: 'Please complete all required registration fields.',
      regCloudSuccess: 'Cloud account created! Please save your Recovery Key.',
      uploadPhoto: 'Upload Photo',
      removePhoto: 'Remove photo',
      optionalJpgPng: 'Optional · JPG/PNG',
      fullName: 'Full Name',
      namePlaceholder: 'e.g. Alex Morgan',
      dateOfBirth: 'Date of Birth',
      min8Chars: 'Minimum 8 characters',
      customQuestionsTitle: '3 Custom Security Questions',
      questionLabel: 'Security Question {n}',
      customQuestionPlaceholder: 'Write your custom question...',
      answerLabel: 'Answer {n}',
      accountDeletedOrNotRegistered:
        'This account is not registered or has been deleted. Please sign up using the Register tab.',
      goToRegisterBtn: 'Go to Register Tab',
      accountPermanentlyDeletedRegister:
        'This email belonged to a permanently deleted account and cannot be used to register again.',
      accountPermanentlyDeletedLogin:
        'This account has been permanently deleted and can no longer be used to sign in.',
      accountDeletedResetBlocked:
        'This email belonged to a permanently deleted account and cannot reset its password.',
    },
    emailAction: {
      accountSecurityLabel: 'PT Artha Digital Works · Account Security',
      emailLoginDisabled:
        'Email/Password sign-in is disabled in Firebase Console. Enable it under Build → Authentication → Sign-in method → Email/Password.',
      linkProcessFailed: 'Unable to process this link right now. Please check your connection and try again.',
      pwdMin8: 'New password must be at least 8 characters.',
      pwdMismatch: 'Password confirmation does not match.',
      pwdUpdatedToast: 'Login password updated successfully.',
      pwdWeak: 'Password is too weak. Mix uppercase, numbers, and symbols.',
      pwdSaveFailed: 'Failed to update password. Please try again or request a new link.',
      enterValidEmail: 'Enter a valid registered email address.',
      freshLinkSentToast: 'A fresh reset link has been sent. Open your latest email.',
      tooManyRequests: 'Too many requests. Please wait a few minutes before trying again.',
      resendFailed: 'Failed to resend reset link. Please verify the email and try again.',
      strengthVeryStrong: 'Very Strong',
      strengthStrong: 'Strong',
      strengthFair: 'Fair',
      strengthWeak: 'Weak',
      strengthLabel: 'Strength: ',
      verifyingTitle: 'Verifying Secure Link...',
      verifyingSubtitle: 'Please wait while PT Artha Digital Works validates your security link.',
      resetTitle: 'Create a New Password',
      resetForPrefix: 'Verified link for ',
      resetForSuffix: '. Please choose a strong new login password.',
      newPassword: 'New Password',
      confirmNewPassword: 'Confirm New Password',
      reenterPassword: 'Re-enter password',
      saveNewPassword: 'Save New Password',
      expiredTitle: 'Link Expired or Already Used',
      expiredBody:
        'For your security, every PT Artha Digital Works verification link is single-use and expires after 1 hour. Newer requests invalidate older links.',
      resendSentNotice:
        'Fresh reset link sent! Open only your latest email, or paste the link directly in your browser.',
      accountEmailLabel: 'Your Account Email',
      resendCountdown: 'Resend ({n}s)',
      sendFreshLink: 'Send a Fresh Reset Link',
      backToLogin: 'Back to Sign In',
      resetSuccessTitle: 'Password Updated!',
      verifySuccessTitle: 'Email Verified!',
      resetSuccessBody:
        'Your main account password has been updated. When you sign in with your new password, unlock the vault once (via PIN, Security Questions, Recovery Key, or your old password) and your vault password will automatically sync.',
      verifySuccessBody: 'Your email address is now verified on Privacy Protector by PT Artha Digital Works.',
      resetLoginNotice: 'Password updated. Please sign in with your new password.',
      verifyLoginNotice: 'Email verified. Welcome to Privacy Protector.',
      goToApp: 'Go to Privacy Protector',
      errorTitle: 'Unable to Process Link',
      accountDeletedResetBlocked:
        'This email belonged to a permanently deleted account, so password reset is blocked.',
    },
    vaultGate: {
      nameRequired: 'Full name is required.',
      phoneInvalid: 'Valid phone number required.',
      dobInvalid: 'Enter a valid date of birth.',
      masterPwdMin: 'Master password must be at least 8 characters.',
      pin6: 'PIN must be exactly 6 digits.',
      completeQuestions: 'Complete all 3 security questions and answers.',
      setupReadyToast: 'Cloud vault ready! Save your Recovery Key.',
      firestoreDenied: 'Vault write permission was denied by Firestore rules. Please refresh and try again.',
      setupFailed: 'Failed to initialize cloud vault. Check your connection and try again.',
      setupTitle: 'Set Up Cloud Vault Key',
      setupSubtitle: 'Create your Master Password & 6-digit PIN to encrypt your Firestore vault.',
      vaultMasterPassword: 'Vault Master Password',
      customQuestionsTitle: '3 Security Questions',
      activateVault: 'Activate Cloud Vault',
      syncSuccessToast: 'Vault unlocked & master password synced with your new account password!',
      syncFailedToast: 'Vault unlocked, but automatic master password sync failed. Please update it in Settings.',
      unlockPwdMismatch:
        'Vault password does not match. If you just reset your account password via email, unlock once with PIN, Q&A, or Recovery Key (or your old password) to sync automatically.',
      pinMustBe6: 'Enter a valid 6-digit PIN.',
      localPinMissing: 'Quick PIN not set on this device. Use Password.',
      pinWiped: '5 failed PIN attempts — local PIN cleared. Sign in with Password.',
      pinWrongRemaining: 'Incorrect PIN. Attempts remaining: {n}.',
      identityVerified: 'Identity verified! Vault unlocked.',
      identityMismatch: 'Identity details or security answers do not match.',
      vaultRecovered: 'Vault recovered.',
      invalidRecoveryKey: 'Invalid Recovery Key.',
      unlockSubtitle: 'Unlock your cloud vault with PIN, Password, Security Questions, or Recovery Key.',
      syncBannerTitle: 'Sync Your Vault Password',
      syncBannerBody:
        'Your main account password changed. Unlock once using PIN, Q&A, Recovery Key, or your old password — your vault password will automatically sync to your new account password.',
      tabPin: 'PIN',
      tabPass: 'Pass',
      tabOld: 'Old',
      tabQa: 'Q&A',
      tabKey: 'Key',
      oldPwdPlaceholder: 'Enter previous vault password',
      masterPwdPlaceholder: 'Enter vault master password',
      regNamePlaceholder: 'Registered full name',
      verifyAndUnlock: 'Verify & Unlock Vault',
      questionPlaceholder: 'Question {n}',
      answerPlaceholder: 'Answer {n}',
    },
    recoveryModal: {
      copiedToast: 'Recovery Key copied to clipboard.',
      copyFailedToast: 'Copy failed. Please download the file.',
      downloadedToast: 'Recovery Key file downloaded.',
      title: 'Save Your Recovery Key',
      subtitle: 'This key is shown only once. Use it on the Recovery tab if you forget your password and PIN.',
      warning: 'Never share this key with anyone. Download or copy it somewhere safe before continuing.',
      copied: 'Copied',
      copyKey: 'Copy Key',
      downloadTxt: 'Download .txt',
      acknowledge: 'I have saved this Recovery Key in a safe place.',
      continueToVault: 'Continue to Vault',
    },
  },

  ru: {
    authExt: {
      errOperationNotAllowed:
        'Вход по Email/Password отключён в Firebase Console. Включите Email/Password в разделе Authentication → Sign-in method.',
      errEmailAlreadyInUse: 'Этот email уже зарегистрирован. Войдите во вкладке «Вход».',
      errInvalidCredential: 'Неверный email или пароль.',
      errInvalidEmail: 'Неверный формат email.',
      errWeakPassword: 'Пароль должен содержать минимум 8 символов.',
      errTooManyRequests: 'Слишком много попыток. Подождите немного и повторите.',
      errPopupClosed: 'Окно входа через Google было закрыто до завершения.',
      errPopupBlocked: 'Браузер заблокировал всплывающее окно Google. Разрешите всплывающие окна и повторите.',
      errAccountDifferentCred:
        'Этот email уже зарегистрирован через Email/пароль. Войдите с помощью email и пароля.',
      errUnauthorizedDomain:
        'Этот домен не разрешён в Firebase Console. Добавьте его в Authentication → Settings → Authorized domains.',
      errNetwork: 'Ошибка сети. Проверьте подключение к интернету.',
      errGeneric: 'Не удалось выполнить вход. Проверьте данные и соединение.',
      invalidImageFile: 'Выберите корректный файл изображения.',
      photoProcessFailed: 'Не удалось обработать фото профиля.',
      googleConnectedSetup: 'Аккаунт Google подключён. Завершите настройку хранилища.',
      googleSignedIn: 'Вход через Google выполнен.',
      loginInvalidEmail: 'Введите корректный зарегистрированный email.',
      loginPasswordRequired: 'Введите пароль.',
      loginSuccess: 'Вы успешно вошли в аккаунт.',
      regNameRequired: 'Введите полное имя.',
      regEmailInvalid: 'Введите корректный email.',
      regPhoneInvalid: 'Введите корректный номер телефона.',
      regDobInvalid: 'Введите корректную дату рождения (не в будущем).',
      regPasswordMin: 'Минимум 8 символов.',
      regPin6: 'PIN должен состоять ровно из 6 цифр.',
      regQuestionRequired: 'Заполните вопрос {n}.',
      regAnswerRequired: 'Заполните ответ {n}.',
      regCompleteRequired: 'Заполните все обязательные поля регистрации.',
      regCloudSuccess: 'Облачный аккаунт создан! Сохраните ключ восстановления.',
      uploadPhoto: 'Загрузить фото',
      removePhoto: 'Удалить фото',
      optionalJpgPng: 'Необязательно · JPG/PNG',
      fullName: 'Полное имя',
      namePlaceholder: 'Например: Алексей Смирнов',
      dateOfBirth: 'Дата рождения',
      min8Chars: 'Минимум 8 символов',
      customQuestionsTitle: '3 контрольных вопроса (можно свои)',
      questionLabel: 'Контрольный вопрос {n}',
      customQuestionPlaceholder: 'Введите свой вопрос...',
      answerLabel: 'Ответ {n}',
      accountDeletedOrNotRegistered:
        'Этот аккаунт не зарегистрирован или был удалён. Пожалуйста, зарегистрируйтесь на вкладке «Регистрация».',
      goToRegisterBtn: 'Перейти к регистрации',
      accountPermanentlyDeletedRegister:
        'Этот email принадлежит навсегда удалённому аккаунту и не может использоваться для повторной регистрации.',
      accountPermanentlyDeletedLogin:
        'Этот аккаунт был навсегда удалён и больше не может использоваться для входа.',
      accountDeletedResetBlocked:
        'Аккаунт с этим email был навсегда удалён — сброс пароля невозможен.',
    },
    emailAction: {
      accountSecurityLabel: 'PT Artha Digital Works · Безопасность аккаунта',
      emailLoginDisabled:
        'Вход по Email/паролю отключён в Firebase Console. Включите его в Build → Authentication → Sign-in method → Email/Password.',
      linkProcessFailed: 'Не удалось обработать ссылку. Проверьте интернет и повторите попытку.',
      pwdMin8: 'Новый пароль должен содержать минимум 8 символов.',
      pwdMismatch: 'Пароли не совпадают.',
      pwdUpdatedToast: 'Пароль для входа успешно обновлён.',
      pwdWeak: 'Слишком слабый пароль. Добавьте заглавные буквы, цифры и символы.',
      pwdSaveFailed: 'Не удалось сохранить новый пароль. Повторите или запросите новую ссылку.',
      enterValidEmail: 'Введите корректный зарегистрированный email.',
      freshLinkSentToast: 'Новая ссылка для сброса отправлена. Откройте последнее письмо.',
      tooManyRequests: 'Слишком много запросов. Подождите несколько минут.',
      resendFailed: 'Не удалось отправить ссылку повторно. Проверьте email и сеть.',
      strengthVeryStrong: 'Очень надёжный',
      strengthStrong: 'Надёжный',
      strengthFair: 'Средний',
      strengthWeak: 'Слабый',
      strengthLabel: 'Надёжность: ',
      verifyingTitle: 'Проверка защищённой ссылки...',
      verifyingSubtitle: 'Пожалуйста, подождите, PT Artha Digital Works проверяет вашу ссылку.',
      resetTitle: 'Создайте новый пароль',
      resetForPrefix: 'Ссылка подтверждена для ',
      resetForSuffix: '. Задайте новый надёжный пароль для входа.',
      newPassword: 'Новый пароль',
      confirmNewPassword: 'Подтвердите новый пароль',
      reenterPassword: 'Повторите пароль',
      saveNewPassword: 'Сохранить новый пароль',
      expiredTitle: 'Ссылка устарела или уже использована',
      expiredBody:
        'Для безопасности каждая ссылка PT Artha Digital Works одноразовая и действует 1 час. Новые запросы отменяют предыдущие ссылки.',
      resendSentNotice:
        'Новая ссылка отправлена! Откройте только последнее письмо или вставьте ссылку прямо в браузер.',
      accountEmailLabel: 'Email вашего аккаунта',
      resendCountdown: 'Повторить ({n}с)',
      sendFreshLink: 'Отправить новую ссылку',
      backToLogin: 'Вернуться ко входу',
      resetSuccessTitle: 'Пароль обновлён!',
      verifySuccessTitle: 'Email подтверждён!',
      resetSuccessBody:
        'Пароль основного аккаунта обновлён. При входе с новым паролем один раз откройте хранилище (по PIN, вопросам, ключу восстановления или старому паролю), и пароль хранилища синхронизируется автоматически.',
      verifySuccessBody: 'Ваш адрес email успешно подтверждён в Privacy Protector от PT Artha Digital Works.',
      resetLoginNotice: 'Пароль обновлён. Войдите с новым паролем.',
      verifyLoginNotice: 'Email подтверждён. Добро пожаловать в Privacy Protector.',
      goToApp: 'Перейти в Privacy Protector',
      errorTitle: 'Не удалось обработать ссылку',
      accountDeletedResetBlocked:
        'Аккаунт с этим email был навсегда удалён, поэтому сброс пароля заблокирован.',
    },
    vaultGate: {
      nameRequired: 'Введите полное имя.',
      phoneInvalid: 'Введите корректный номер телефона.',
      dobInvalid: 'Введите корректную дату рождения.',
      masterPwdMin: 'Мастер-пароль должен содержать минимум 8 символов.',
      pin6: 'PIN должен состоять ровно из 6 цифр.',
      completeQuestions: 'Заполните все 3 контрольных вопроса и ответа.',
      setupReadyToast: 'Облачное хранилище готово! Сохраните ключ восстановления.',
      firestoreDenied: 'Доступ к записи отклонён правилами Firestore. Обновите страницу и повторите.',
      setupFailed: 'Не удалось инициализировать хранилище. Проверьте интернет и повторите.',
      setupTitle: 'Настройка ключа облачного хранилища',
      setupSubtitle: 'Создайте мастер-пароль и 6-значный PIN для шифрования хранилища в Firebase Firestore.',
      vaultMasterPassword: 'Мастер-пароль хранилища',
      customQuestionsTitle: '3 контрольных вопроса',
      activateVault: 'Активировать хранилище',
      syncSuccessToast: 'Хранилище открыто, мастер-пароль синхронизирован с новым паролем аккаунта!',
      syncFailedToast: 'Хранилище открыто, но автосинхронизация пароля не удалась. Обновите его в настройках.',
      unlockPwdMismatch:
        'Пароль хранилища не подходит. Если вы только что сбросили пароль через email, один раз откройте хранилище по PIN, вопросам, ключу восстановления или старому паролю для автосинхронизации.',
      pinMustBe6: 'Введите корректный 6-значный PIN.',
      localPinMissing: 'Быстрый PIN не настроен на этом устройстве. Используйте пароль.',
      pinWiped: '5 неверных попыток PIN — локальный PIN удалён. Войдите по паролю.',
      pinWrongRemaining: 'Неверный PIN. Осталось попыток: {n}.',
      identityVerified: 'Личность подтверждена! Хранилище открыто.',
      identityMismatch: 'Данные личности или ответы не совпадают.',
      vaultRecovered: 'Хранилище восстановлено.',
      invalidRecoveryKey: 'Неверный ключ восстановления.',
      unlockSubtitle: 'Откройте хранилище с помощью PIN, пароля, вопросов или ключа восстановления.',
      syncBannerTitle: 'Синхронизируйте пароль хранилища',
      syncBannerBody:
        'Пароль основного аккаунта изменился. Откройте хранилище один раз с помощью PIN, вопросов, ключа восстановления или старого пароля — после этого пароль хранилища обновится автоматически.',
      tabPin: 'PIN',
      tabPass: 'Пароль',
      tabOld: 'Старый',
      tabQa: 'Вопросы',
      tabKey: 'Ключ',
      oldPwdPlaceholder: 'Введите прежний пароль хранилища',
      masterPwdPlaceholder: 'Введите мастер-пароль хранилища',
      regNamePlaceholder: 'Зарегистрированное полное имя',
      verifyAndUnlock: 'Подтвердить и открыть',
      questionPlaceholder: 'Вопрос {n}',
      answerPlaceholder: 'Ответ {n}',
    },
    recoveryModal: {
      copiedToast: 'Ключ восстановления скопирован в буфер обмена.',
      copyFailedToast: 'Не удалось скопировать. Скачайте файл.',
      downloadedToast: 'Файл ключа восстановления скачан.',
      title: 'Сохраните ключ восстановления',
      subtitle: 'Этот ключ показывается только один раз. Он нужен на вкладке восстановления, если вы забудете пароль и PIN.',
      warning: 'Никому не передавайте этот ключ. Скачайте или сохраните его в надёжном месте перед продолжением.',
      copied: 'Скопировано',
      copyKey: 'Копировать ключ',
      downloadTxt: 'Скачать .txt',
      acknowledge: 'Я сохранил(а) этот ключ восстановления в безопасном месте.',
      continueToVault: 'Перейти в хранилище',
    },
  },

  zh: {
    authExt: {
      errOperationNotAllowed:
        'Firebase 控制台中未启用 Email/Password 登录。请在 Authentication → Sign-in method 中启用 Email/Password。',
      errEmailAlreadyInUse: '该邮箱已注册，请前往“登录”选项卡登录。',
      errInvalidCredential: '邮箱或密码不正确。',
      errInvalidEmail: '邮箱格式无效。',
      errWeakPassword: '密码至少需要 8 个字符。',
      errTooManyRequests: '尝试次数过多，请稍后再试。',
      errPopupClosed: 'Google 登录窗口在完成前已关闭。',
      errPopupBlocked: '浏览器拦截了 Google 登录弹窗，请允许弹窗后重试。',
      errAccountDifferentCred: '该邮箱已通过邮箱/密码注册，请使用邮箱和密码登录。',
      errUnauthorizedDomain:
        '此域名尚未在 Firebase 控制台中授权。请在 Authentication → Settings → Authorized domains 中添加。',
      errNetwork: '网络错误，请检查您的网络连接。',
      errGeneric: '身份验证失败，请检查您的信息和网络。',
      invalidImageFile: '请选择有效的图片文件。',
      photoProcessFailed: '无法处理头像图片。',
      googleConnectedSetup: '已连接 Google 账号，请继续完成保险库设置。',
      googleSignedIn: '已使用 Google 账号登录。',
      loginInvalidEmail: '请输入有效的已注册邮箱地址。',
      loginPasswordRequired: '请输入密码。',
      loginSuccess: '登录成功。',
      regNameRequired: '请输入您的全名。',
      regEmailInvalid: '请输入有效的邮箱地址。',
      regPhoneInvalid: '请输入有效的手机号码。',
      regDobInvalid: '请输入有效的出生日期（不能是未来日期）。',
      regPasswordMin: '密码至少需要 8 个字符。',
      regPin6: 'PIN 必须为 6 位数字。',
      regQuestionRequired: '请填写问题 {n}。',
      regAnswerRequired: '请填写答案 {n}。',
      regCompleteRequired: '请填写所有必填的注册信息。',
      regCloudSuccess: '云端账号创建成功！请妥善保存您的恢复密钥。',
      uploadPhoto: '上传头像',
      removePhoto: '移除头像',
      optionalJpgPng: '可选 · JPG/PNG',
      fullName: '姓名',
      namePlaceholder: '例如：张伟',
      dateOfBirth: '出生日期',
      min8Chars: '至少 8 个字符',
      customQuestionsTitle: '3 个自定义安全问题',
      questionLabel: '安全问题 {n}',
      customQuestionPlaceholder: '输入您的自定义问题...',
      answerLabel: '答案 {n}',
      accountDeletedOrNotRegistered:
        '该账号尚未注册或已被删除，请前往“注册”标签页重新注册。',
      goToRegisterBtn: '前往注册',
      accountPermanentlyDeletedRegister:
        '该邮箱属于已永久删除的账号，无法再次用于注册。',
      accountPermanentlyDeletedLogin:
        '该账号已被永久删除，无法再用于登录。',
      accountDeletedResetBlocked:
        '该邮箱对应的账号已被永久删除，无法重置密码。',
    },
    emailAction: {
      accountSecurityLabel: 'PT Artha Digital Works · 账号安全',
      emailLoginDisabled:
        'Firebase 控制台中未启用邮箱/密码登录。请在 Build → Authentication → Sign-in method → Email/Password 中启用。',
      linkProcessFailed: '目前无法处理此链接，请检查网络连接后重试。',
      pwdMin8: '新密码至少需要 8 个字符。',
      pwdMismatch: '两次输入的密码不一致。',
      pwdUpdatedToast: '登录密码已成功更新。',
      pwdWeak: '密码太弱，请组合使用大写字母、数字和符号。',
      pwdSaveFailed: '保存新密码失败，请重试或重新申请链接。',
      enterValidEmail: '请输入有效的已注册邮箱地址。',
      freshLinkSentToast: '新的重置链接已发送，请打开最新邮件。',
      tooManyRequests: '请求过于频繁，请几分钟后再试。',
      resendFailed: '重新发送链接失败，请确认邮箱正确且网络正常。',
      strengthVeryStrong: '非常强',
      strengthStrong: '强',
      strengthFair: '一般',
      strengthWeak: '弱',
      strengthLabel: '密码强度：',
      verifyingTitle: '正在验证安全链接...',
      verifyingSubtitle: '请稍候，PT Artha Digital Works 正在验证您的链接真伪。',
      resetTitle: '设置新密码',
      resetForPrefix: '已验证账号 ',
      resetForSuffix: ' 的链接。请设置一个强登录密码。',
      newPassword: '新密码',
      confirmNewPassword: '确认新密码',
      reenterPassword: '再次输入新密码',
      saveNewPassword: '保存新密码',
      expiredTitle: '链接已过期或已使用',
      expiredBody:
        '为保护您的账号安全，PT Artha Digital Works 的每个验证链接仅可使用一次，且 1 小时后失效。新请求会自动使旧链接失效。',
      resendSentNotice: '新的重置链接已发送！请仅打开最新邮件，或直接复制链接在浏览器中打开。',
      accountEmailLabel: '您的账号邮箱',
      resendCountdown: '重新发送（{n}秒）',
      sendFreshLink: '重新发送重置链接',
      backToLogin: '返回登录页',
      resetSuccessTitle: '密码已更新！',
      verifySuccessTitle: '邮箱已验证！',
      resetSuccessBody:
        '您的主账号密码已更新。使用新密码重新登录后，只需通过 PIN、安全问题、恢复密钥或旧密码解锁一次保险库，保险库密码就会自动同步。',
      verifySuccessBody: '您的邮箱已在 PT Artha Digital Works 的 Privacy Protector 中成功验证。',
      resetLoginNotice: '密码已更新，请使用新密码登录。',
      verifyLoginNotice: '邮箱验证成功，欢迎使用 Privacy Protector。',
      goToApp: '进入 Privacy Protector',
      errorTitle: '无法处理链接',
      accountDeletedResetBlocked:
        '该邮箱对应的账号已被永久删除，密码重置已被阻止。',
    },
    vaultGate: {
      nameRequired: '请输入全名。',
      phoneInvalid: '请输入有效的手机号码。',
      dobInvalid: '请输入有效的出生日期。',
      masterPwdMin: '保险库主密码至少需要 8 个字符。',
      pin6: 'PIN 必须为 6 位数字。',
      completeQuestions: '请填写全部 3 个安全问题及答案。',
      setupReadyToast: '云端保险库已就绪！请保存您的恢复密钥。',
      firestoreDenied: 'Firestore 安全规则拒绝写入保险库，请刷新页面后重试。',
      setupFailed: '初始化云端保险库失败，请检查网络连接后重试。',
      setupTitle: '设置云端保险库密钥',
      setupSubtitle: '创建主密码和 6 位 PIN，用于加密您在 Firebase Firestore 中的全部密码。',
      vaultMasterPassword: '保险库主密码',
      customQuestionsTitle: '3 个安全问题',
      activateVault: '启用云端保险库',
      syncSuccessToast: '保险库已解锁，主密码已与您的新账号密码同步！',
      syncFailedToast: '保险库已解锁，但自动同步主密码失败，请在设置中更新。',
      unlockPwdMismatch:
        '保险库密码不匹配。如果您刚通过邮箱重置了账号密码，请使用 PIN、问答、恢复密钥或旧密码解锁一次以自动同步。',
      pinMustBe6: '请输入有效的 6 位 PIN。',
      localPinMissing: '此设备尚未设置快捷 PIN，请使用密码解锁。',
      pinWiped: 'PIN 连续错误 5 次，本机 PIN 已清除。请使用密码登录。',
      pinWrongRemaining: 'PIN 错误，剩余尝试次数：{n}。',
      identityVerified: '身份验证成功！保险库已解锁。',
      identityMismatch: '身份信息或安全问题答案不匹配。',
      vaultRecovered: '保险库已恢复。',
      invalidRecoveryKey: '恢复密钥无效。',
      unlockSubtitle: '请使用 PIN、密码、安全问题或恢复密钥解锁您的云端保险库。',
      syncBannerTitle: '同步您的保险库密码',
      syncBannerBody:
        '您的主账号密码已更改。请使用 PIN、问答、恢复密钥或旧密码解锁一次——解锁后保险库密码将自动与新账号密码保持一致。',
      tabPin: 'PIN',
      tabPass: '密码',
      tabOld: '旧密码',
      tabQa: '问答',
      tabKey: '密钥',
      oldPwdPlaceholder: '输入之前的保险库密码',
      masterPwdPlaceholder: '输入保险库主密码',
      regNamePlaceholder: '已注册的全名',
      verifyAndUnlock: '验证并解锁',
      questionPlaceholder: '问题 {n}',
      answerPlaceholder: '答案 {n}',
    },
    recoveryModal: {
      copiedToast: '恢复密钥已复制到剪贴板。',
      copyFailedToast: '自动复制失败，请使用下载按钮。',
      downloadedToast: '恢复密钥文件已下载。',
      title: '保存您的恢复密钥',
      subtitle: '此密钥仅显示一次。若忘记密码和 PIN，可在恢复选项卡中使用它解锁。',
      warning: '切勿将此密钥分享给任何人。继续之前请先下载或保存到安全的地方。',
      copied: '已复制',
      copyKey: '复制密钥',
      downloadTxt: '下载 .txt 文件',
      acknowledge: '我已将此恢复密钥妥善保存在安全的地方。',
      continueToVault: '继续前往保险库',
    },
  },

  ar: {
    authExt: {
      errOperationNotAllowed:
        'تسجيل الدخول عبر Email/Password معطّل في Firebase Console. فعّل Email/Password من Authentication → Sign-in method.',
      errEmailAlreadyInUse: 'هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول.',
      errInvalidCredential: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      errInvalidEmail: 'صيغة البريد الإلكتروني غير صالحة.',
      errWeakPassword: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
      errTooManyRequests: 'محاولات كثيرة جداً. يرجى الانتظار والمحاولة مجدداً.',
      errPopupClosed: 'تم إغلاق نافذة تسجيل الدخول عبر Google قبل الإكمال.',
      errPopupBlocked: 'حظر المتصفح نافذة Google المنبثقة. اسمح بالنوافذ المنبثقة وحاول مجدداً.',
      errAccountDifferentCred:
        'هذا البريد مسجل بالفعل باستخدام البريد وكلمة المرور. يرجى تسجيل الدخول بهما.',
      errUnauthorizedDomain:
        'هذا النطاق غير مصرّح به في Firebase Console. أضفه من Authentication → Settings → Authorized domains.',
      errNetwork: 'خطأ في الاتصال بالإنترنت. يرجى التحقق من الشبكة.',
      errGeneric: 'فشلت المصادقة. تحقق من بياناتك واتصالك.',
      invalidImageFile: 'يرجى اختيار ملف صورة صالح.',
      photoProcessFailed: 'تعذرت معالجة صورة الملف الشخصي.',
      googleConnectedSetup: 'تم الاتصال بحساب Google. أكمل إعداد خزنتك.',
      googleSignedIn: 'تم تسجيل الدخول عبر Google.',
      loginInvalidEmail: 'أدخل بريداً إلكترونياً مسجلاً وصالحاً.',
      loginPasswordRequired: 'كلمة المرور مطلوبة.',
      loginSuccess: 'تم تسجيل الدخول بنجاح.',
      regNameRequired: 'الاسم الكامل مطلوب.',
      regEmailInvalid: 'يرجى إدخال بريد إلكتروني صالح.',
      regPhoneInvalid: 'يرجى إدخال رقم هاتف صالح.',
      regDobInvalid: 'أدخل تاريخ ميلاد صالحاً (ليس في المستقبل).',
      regPasswordMin: 'يجب أن لا تقل عن 8 أحرف.',
      regPin6: 'يجب أن يتكون رمز PIN من 6 أرقام تماماً.',
      regQuestionRequired: 'السؤال {n} مطلوب.',
      regAnswerRequired: 'الإجابة {n} مطلوبة.',
      regCompleteRequired: 'يرجى إكمال جميع حقول التسجيل المطلوبة.',
      regCloudSuccess: 'تم إنشاء الحساب السحابي! احتفظ بمفتاح الاسترداد.',
      uploadPhoto: 'رفع صورة',
      removePhoto: 'حذف الصورة',
      optionalJpgPng: 'اختياري · JPG/PNG',
      fullName: 'الاسم الكامل',
      namePlaceholder: 'مثال: أحمد علي',
      dateOfBirth: 'تاريخ الميلاد',
      min8Chars: '8 أحرف على الأقل',
      customQuestionsTitle: '3 أسئلة أمان مخصصة',
      questionLabel: 'سؤال الأمان {n}',
      customQuestionPlaceholder: 'اكتب سؤالك المخصص...',
      answerLabel: 'الإجابة {n}',
      accountDeletedOrNotRegistered:
        'هذا الحساب غير مسجل أو تم حذفه. يرجى إنشاء حساب جديد من تبويب «تسجيل».',
      goToRegisterBtn: 'الانتقال إلى التسجيل',
      accountPermanentlyDeletedRegister:
        'هذا البريد الإلكتروني يعود إلى حساب محذوف نهائياً ولا يمكن استخدامه للتسجيل مرة أخرى.',
      accountPermanentlyDeletedLogin:
        'تم حذف هذا الحساب نهائياً ولا يمكن استخدامه لتسجيل الدخول بعد الآن.',
      accountDeletedResetBlocked:
        'تم حذف الحساب المرتبط بهذا البريد نهائياً ولا يمكن إعادة تعيين كلمة المرور.',
    },
    emailAction: {
      accountSecurityLabel: 'PT Artha Digital Works · أمان الحساب',
      emailLoginDisabled:
        'تسجيل الدخول بالبريد وكلمة المرور معطّل في Firebase Console. فعّله من Build → Authentication → Sign-in method → Email/Password.',
      linkProcessFailed: 'تعذرت معالجة الرابط الآن. تحقق من الاتصال وحاول مجدداً.',
      pwdMin8: 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.',
      pwdMismatch: 'تأكيد كلمة المرور غير متطابق.',
      pwdUpdatedToast: 'تم تحديث كلمة مرور الدخول بنجاح.',
      pwdWeak: 'كلمة المرور ضعيفة. امزج بين الأحرف الكبيرة والأرقام والرموز.',
      pwdSaveFailed: 'فشل حفظ كلمة المرور الجديدة. حاول مجدداً أو اطلب رابطاً جديداً.',
      enterValidEmail: 'أدخل بريداً إلكترونياً مسجلاً وصالحاً.',
      freshLinkSentToast: 'تم إرسال رابط إعادة تعيين جديد. افتح أحدث رسالة.',
      tooManyRequests: 'طلبات كثيرة جداً. يرجى الانتظار بضع دقائق.',
      resendFailed: 'فشلت إعادة إرسال الرابط. تحقق من البريد والاتصال.',
      strengthVeryStrong: 'قوية جداً',
      strengthStrong: 'قوية',
      strengthFair: 'متوسطة',
      strengthWeak: 'ضعيفة',
      strengthLabel: 'القوة: ',
      verifyingTitle: 'جارٍ التحقق من الرابط الآمن...',
      verifyingSubtitle: 'يرجى الانتظار بينما تتحقق PT Artha Digital Works من صحة الرابط.',
      resetTitle: 'إنشاء كلمة مرور جديدة',
      resetForPrefix: 'تم التحقق من الرابط للحساب ',
      resetForSuffix: '. يرجى اختيار كلمة مرور دخول قوية وجديدة.',
      newPassword: 'كلمة المرور الجديدة',
      confirmNewPassword: 'تأكيد كلمة المرور الجديدة',
      reenterPassword: 'أعد إدخال كلمة المرور',
      saveNewPassword: 'حفظ كلمة المرور الجديدة',
      expiredTitle: 'انتهت صلاحية الرابط أو تم استخدامه',
      expiredBody:
        'لأمان حسابك، كل رابط تحقق من PT Artha Digital Works يُستخدم مرة واحدة فقط وتنتهي صلاحيته بعد ساعة. الطلبات الأحدث تلغي الروابط القديمة.',
      resendSentNotice:
        'تم إرسال رابط إعادة تعيين جديد! افتح أحدث رسالة فقط، أو انسخ الرابط مباشرة إلى المتصفح.',
      accountEmailLabel: 'بريد حسابك الإلكتروني',
      resendCountdown: 'إعادة الإرسال ({n}ث)',
      sendFreshLink: 'إرسال رابط إعادة تعيين جديد',
      backToLogin: 'العودة إلى تسجيل الدخول',
      resetSuccessTitle: 'تم تحديث كلمة المرور!',
      verifySuccessTitle: 'تم توثيق البريد!',
      resetSuccessBody:
        'تم تحديث كلمة مرور حسابك الرئيسي. عند الدخول بالكلمة الجديدة، افتح الخزنة مرة واحدة (بـ PIN أو الأسئلة أو مفتاح الاسترداد أو الكلمة القديمة) وستتم مزامنة كلمة مرور الخزنة تلقائياً.',
      verifySuccessBody: 'تم تأكيد بريدك الإلكتروني رسمياً في Privacy Protector من PT Artha Digital Works.',
      resetLoginNotice: 'تم تحديث كلمة المرور. يرجى تسجيل الدخول بكلمتك الجديدة.',
      verifyLoginNotice: 'تم توثيق البريد. مرحباً بك في Privacy Protector.',
      goToApp: 'الانتقال إلى Privacy Protector',
      errorTitle: 'تعذرت معالجة الرابط',
      accountDeletedResetBlocked:
        'تم حذف الحساب المرتبط بهذا البريد نهائياً، لذا تم حظر إعادة تعيين كلمة المرور.',
    },
    vaultGate: {
      nameRequired: 'الاسم الكامل مطلوب.',
      phoneInvalid: 'يرجى إدخال رقم هاتف صالح.',
      dobInvalid: 'أدخل تاريخ ميلاد صالحاً.',
      masterPwdMin: 'يجب أن تتكون كلمة المرور الرئيسية للخزنة من 8 أحرف على الأقل.',
      pin6: 'يجب أن يتكون رمز PIN من 6 أرقام تماماً.',
      completeQuestions: 'أكمل أسئلة الأمان الثلاثة وإجاباتها.',
      setupReadyToast: 'الخزنة السحابية جاهزة! احتفظ بمفتاح الاسترداد.',
      firestoreDenied: 'تم رفض الكتابة إلى الخزنة بواسطة قواعد Firestore. حدّث الصفحة وحاول مجدداً.',
      setupFailed: 'فشل إعداد الخزنة السحابية. تحقق من الاتصال وحاول مجدداً.',
      setupTitle: 'إعداد مفتاح الخزنة السحابية',
      setupSubtitle: 'أنشئ كلمة مرور رئيسية ورمز PIN من 6 أرقام لتشفير خزنتك في Firebase Firestore.',
      vaultMasterPassword: 'كلمة المرور الرئيسية للخزنة',
      customQuestionsTitle: '3 أسئلة أمان',
      activateVault: 'تفعيل الخزنة السحابية',
      syncSuccessToast: 'تم فتح الخزنة ومزامنة كلمة مرورها مع كلمة مرور حسابك الجديدة!',
      syncFailedToast: 'تم فتح الخزنة، لكن فشلت المزامنة التلقائية لكلمة المرور. حدّثها من الإعدادات.',
      unlockPwdMismatch:
        'كلمة مرور الخزنة غير مطابقة. إذا أعدت تعيين كلمة مرور حسابك عبر البريد، افتح الخزنة مرة واحدة بـ PIN أو الأسئلة أو مفتاح الاسترداد أو الكلمة القديمة للمزامنة تلقائياً.',
      pinMustBe6: 'أدخل رمز PIN صحيحاً من 6 أرقام.',
      localPinMissing: 'رمز PIN السريع غير مضبوط على هذا الجهاز. استخدم كلمة المرور.',
      pinWiped: '5 محاولات PIN خاطئة — تم مسح PIN المحلي. سجّل الدخول بكلمة المرور.',
      pinWrongRemaining: 'رمز PIN خاطئ. المحاولات المتبقية: {n}.',
      identityVerified: 'تم التحقق من الهوية! تم فتح الخزنة.',
      identityMismatch: 'بيانات الهوية أو إجابات الأمان غير متطابقة.',
      vaultRecovered: 'تم استرداد الخزنة بنجاح.',
      invalidRecoveryKey: 'مفتاح الاسترداد غير صالح.',
      unlockSubtitle: 'افتح خزنتك السحابية باستخدام PIN أو كلمة المرور أو الأسئلة أو مفتاح الاسترداد.',
      syncBannerTitle: 'مزامنة كلمة مرور الخزنة',
      syncBannerBody:
        'تم تغيير كلمة مرور حسابك الرئيسي. افتح الخزنة مرة واحدة باستخدام PIN أو الأسئلة أو مفتاح الاسترداد أو الكلمة القديمة — وستتم مزامنة كلمة مرور الخزنة تلقائياً.',
      tabPin: 'PIN',
      tabPass: 'كلمة',
      tabOld: 'قديمة',
      tabQa: 'أسئلة',
      tabKey: 'مفتاح',
      oldPwdPlaceholder: 'أدخل كلمة مرور الخزنة السابقة',
      masterPwdPlaceholder: 'أدخل كلمة المرور الرئيسية للخزنة',
      regNamePlaceholder: 'الاسم الكامل المسجل',
      verifyAndUnlock: 'تحقق وافتح الخزنة',
      questionPlaceholder: 'السؤال {n}',
      answerPlaceholder: 'الإجابة {n}',
    },
    recoveryModal: {
      copiedToast: 'تم نسخ مفتاح الاسترداد إلى الحافظة.',
      copyFailedToast: 'فشل النسخ التلقائي. استخدم زر التحميل.',
      downloadedToast: 'تم تحميل ملف مفتاح الاسترداد.',
      title: 'احفظ مفتاح الاسترداد',
      subtitle: 'يظهر هذا المفتاح مرة واحدة فقط. استخدمه في تبويب الاسترداد إذا نسيت كلمة المرور وPIN.',
      warning: 'لا تشارك هذا المفتاح مع أي شخص. قم بتحميله أو نسخه إلى مكان آمن قبل المتابعة.',
      copied: 'تم النسخ',
      copyKey: 'نسخ المفتاح',
      downloadTxt: 'تحميل ملف .txt',
      acknowledge: 'لقد حفظت مفتاح الاسترداد هذا في مكان آمن.',
      continueToVault: 'المتابعة إلى الخزنة',
    },
  },
};
