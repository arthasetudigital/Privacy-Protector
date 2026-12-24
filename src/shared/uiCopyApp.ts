import type { Language } from './types';

export interface AppUiCopy {
  appToasts: {
    loadAccountFailed: string;
    loadVaultFailed: string;
    autoLocked: string;
    clipboardBlocked: string;
    itemSavedCloud: string;
    actionView: string;
    auditSaved: string;
    accountDeleted: string;
    categoryAdded: string;
    categoryDeleted: string;
    movedToTrash: string;
    offlineNotice: string;
  };
  pwa: {
    installApp: string;
    installIosShort: string;
    installIosTitle: string;
    step1Prefix: string;
    step1Strong: string;
    step1Suffix: string;
    step2Prefix: string;
    step2Strong: string;
    step2Suffix: string;
    step3Prefix: string;
    step3Strong: string;
    step3Suffix: string;
    gotIt: string;
  };
  securityExt: {
    savedSnapshots: string;
    itemsUnit: string;
    weakUnit: string;
  };
  vaultExt: {
    enterPinToDelete: string;
    pinMismatchDelete: string;
    trashEmpty: string;
    actionView: string;
    actionCopyUser: string;
    actionCopyPass: string;
    actionFavorite: string;
    pinProtected: string;
    viewDetailsTitle: string;
    btnView: string;
    btnUser: string;
    btnPass: string;
    copyPasswordTitle: string;
    deleteTitle: string;
    confirmDeleteTitle: string;
    confirmPermanentDesc: string;
    confirmTrashDesc: string;
    pinRequiredToDelete: string;
    copyBtn: string;
    openWebsite: string;
    logoTooLarge: string;
    logoProcessFailed: string;
    uploadLogo: string;
    chooseLogo: string;
    removeLogo: string;
    accountNamePlaceholder: string;
    newCategory: string;
    deleteSelectedCategory: string;
    customCategoryPlaceholder: string;
    addCategoryBtn: string;
    itemPinPlaceholder: string;
    itemPinHint: string;
    tagsPlaceholder: string;
    itemPinEmptyErr: string;
    itemPinLockedErr: string;
    itemPinWrongRemaining: string;
    itemPinLockedCountdown: string;
    verifyItemPinTitle: string;
    enterItemPinLabel: string;
    verifyBtn: string;
  };
  settingsExt: {
    photoFailed: string;
    invalidDob: string;
    profileSavedSyncHint: string;
    profileSaved: string;
    sqInvalidProfile: string;
    sqIncomplete: string;
    sqSynced: string;
    masterPwdMinMismatch: string;
    requiresRecentLogin: string;
    masterPwdSynced: string;
    masterPwdUpdated: string;
    pin6: string;
    pinUpdated: string;
    backupPwdMin: string;
    backupDownloaded: string;
    backupFailed: string;
    backupFormatInvalid: string;
    backupCorrupted: string;
    backupRestored: string;
    backupRestoreFailed: string;
    deleteConfirmWord: string;
    uploadPhoto: string;
    fullName: string;
    dateOfBirth: string;
    minutesUnit: string;
    secondsUnit: string;
    cloudSyncTitle: string;
    cloudSyncDesc: string;
    localPinBadge: string;
    indexedDbBlocked: string;
    exportTitle: string;
    backupPwdPlaceholder: string;
    exportBtn: string;
    importTitle: string;
    fileSelected: string;
    chooseBackupFile: string;
    restorePwdPlaceholder: string;
    restoreNow: string;
    masterPwdSyncNote: string;
    newMasterPwdPlaceholder: string;
    recoveryKeyLabel: string;
    regenerateRecoveryKey: string;
    sqCardTitle: string;
    sqCardDesc: string;
    sqQuestionPlaceholder: string;
    sqAnswerPlaceholder: string;
    sqSaveBtn: string;
    deleteAccountBtn: string;
    privacyBody: string;
    termsBody: string;
    deleteAccountTitle: string;
    deleteAccountBody: string;
    deletePermanentlyBtn: string;
    deletePasswordLabel: string;
    deletePasswordPlaceholder: string;
    deletePasswordRequired: string;
    deleteReauthGoogleHint: string;
    deleteWrongPassword: string;
    deletePopupClosed: string;
    deleteFailed: string;
    deletingBtn: string;
  };
}

export const UI_COPY_APP: Record<Language, AppUiCopy> = {
  id: {
    appToasts: {
      loadAccountFailed: 'Gagal memuat akun cloud dari Firebase. Periksa koneksi Anda.',
      loadVaultFailed: 'Gagal memuat brankas cloud.',
      autoLocked: 'Brankas dikunci otomatis karena tidak aktif.',
      clipboardBlocked: 'Browser memblokir akses clipboard. Coba lagi melalui tombol Salin.',
      itemSavedCloud: 'Item brankas tersimpan ke cloud.',
      actionView: 'Lihat',
      auditSaved: 'Laporan audit tersimpan.',
      accountDeleted: 'Data akun & brankas cloud telah dihapus permanen.',
      categoryAdded: 'Kategori "{name}" ditambahkan.',
      categoryDeleted: 'Kategori dihapus.',
      movedToTrash: 'Item dipindahkan ke sampah.',
      offlineNotice: 'Mode offline aktif — seluruh data brankas tetap bisa diakses dari perangkat Anda.',
    },
    pwa: {
      installApp: 'Pasang Aplikasi',
      installIosShort: 'Pasang di iPhone/iPad',
      installIosTitle: 'Pasang di iPhone / iPad',
      step1Prefix: '1. Ketuk tombol ',
      step1Strong: 'Bagikan (Share)',
      step1Suffix: ' di Safari.',
      step2Prefix: '2. Gulir ke bawah lalu pilih ',
      step2Strong: 'Tambah ke Layar Utama',
      step2Suffix: '.',
      step3Prefix: '3. Ketuk ',
      step3Strong: 'Tambah',
      step3Suffix: ' untuk menjalankan seperti aplikasi native.',
      gotIt: 'Mengerti',
    },
    securityExt: {
      savedSnapshots: 'Riwayat Laporan Audit Tersimpan',
      itemsUnit: 'akun',
      weakUnit: 'lemah',
    },
    vaultExt: {
      enterPinToDelete: 'Masukkan PIN item untuk menghapus.',
      pinMismatchDelete: 'PIN tidak sesuai. Penghapusan dibatalkan.',
      trashEmpty: 'Tidak ada item di folder sampah.',
      actionView: 'Lihat',
      actionCopyUser: 'Salin User',
      actionCopyPass: 'Salin Pass',
      actionFavorite: 'Favorit',
      pinProtected: 'Dilindungi PIN',
      viewDetailsTitle: 'Lihat Detail',
      btnView: 'Lihat',
      btnUser: 'User',
      btnPass: 'Sandi',
      copyPasswordTitle: 'Salin Kata Sandi',
      deleteTitle: 'Hapus',
      confirmDeleteTitle: 'Konfirmasi Hapus Kata Sandi',
      confirmPermanentDesc: 'Hapus permanen "{name}"? Tindakan ini tidak dapat dibatalkan.',
      confirmTrashDesc: 'Apakah Anda yakin ingin menghapus "{name}" ke folder sampah?',
      pinRequiredToDelete: 'Akun ini dilindungi PIN. Masukkan PIN item untuk menghapus:',
      copyBtn: 'Salin',
      openWebsite: 'Buka website',
      logoTooLarge: 'Ukuran logo terlalu besar.',
      logoProcessFailed: 'Gagal memproses gambar.',
      uploadLogo: 'Unggah ikon logo',
      chooseLogo: 'Pilih gambar logo',
      removeLogo: 'Hapus logo',
      accountNamePlaceholder: 'Mis. Gmail, BCA, Instagram',
      newCategory: 'Kategori Baru',
      deleteSelectedCategory: 'Hapus kategori terpilih',
      customCategoryPlaceholder: 'Nama kategori custom...',
      addCategoryBtn: 'Simpan',
      itemPinPlaceholder: '4–12 digit (opsional)',
      itemPinHint: 'Jika diisi, melihat, menyalin, mengedit, dan menghapus wajib memasukkan PIN ini.',
      tagsPlaceholder: 'keuangan, kerja, pribadi',
      itemPinEmptyErr: 'Masukkan PIN item terlebih dahulu.',
      itemPinLockedErr: 'Terlalu banyak percobaan salah. Tunggu 30 detik sebelum mencoba lagi.',
      itemPinWrongRemaining: 'PIN tidak sesuai. Sisa percobaan: {n}.',
      itemPinLockedCountdown: 'Terlalu banyak percobaan salah. Coba lagi dalam {n} detik.',
      verifyItemPinTitle: 'Verifikasi PIN Item',
      enterItemPinLabel: 'Masukkan PIN item untuk melanjutkan',
      verifyBtn: 'Verifikasi',
    },
    settingsExt: {
      photoFailed: 'Gagal memproses foto profil.',
      invalidDob: 'Tanggal lahir tidak valid (tidak boleh di masa depan).',
      profileSavedSyncHint:
        'Profil disimpan. Perbarui juga kartu Pertanyaan Keamanan di bawah agar data Reset Password ikut sinkron.',
      profileSaved: 'Profil dan preferensi disimpan.',
      sqInvalidProfile: 'Pastikan Nama, No. Telepon, dan Tanggal Lahir pada profil sudah valid.',
      sqIncomplete: 'Isi ketiga pertanyaan (min. 4 huruf) dan semua jawaban keamanan.',
      sqSynced: 'Pertanyaan keamanan & data Reset Password berhasil disinkronkan.',
      masterPwdMinMismatch: 'Kata sandi baru minimal 8 karakter dan konfirmasi harus cocok.',
      requiresRecentLogin:
        'Demi keamanan, silakan keluar lalu masuk kembali terlebih dahulu sebelum mengubah kata sandi akun & brankas.',
      masterPwdSynced: 'Kata sandi akun utama & kata sandi brankas berhasil diperbarui dan disinkronkan.',
      masterPwdUpdated: 'Kata sandi utama brankas berhasil diubah.',
      pin6: 'PIN harus tepat 6 digit angka.',
      pinUpdated: 'PIN 6 digit berhasil diperbarui.',
      backupPwdMin: 'Kata sandi file cadangan minimal 8 karakter.',
      backupDownloaded: 'Cadangan terenkripsi ({n} akun) berhasil diunduh.',
      backupFailed: 'Gagal membuat cadangan.',
      backupFormatInvalid: 'Format file cadangan tidak dikenali.',
      backupCorrupted: 'File cadangan tidak valid atau rusak.',
      backupRestored: '{n} akun berhasil dipulihkan ke brankas Anda.',
      backupRestoreFailed: 'Kata sandi cadangan salah atau file rusak.',
      deleteConfirmWord: 'HAPUS',
      uploadPhoto: 'Unggah Foto Profil',
      fullName: 'Nama Lengkap',
      dateOfBirth: 'Tanggal Lahir',
      minutesUnit: 'menit',
      secondsUnit: 'detik',
      cloudSyncTitle: 'Sinkronisasi Cloud & Cadangan Terenkripsi',
      cloudSyncDesc:
        'Brankas Anda disinkronkan secara terenkripsi ke Firebase Firestore sehingga dapat login di perangkat mana saja (Android, iPhone, Tablet, Desktop, dan Vercel). Saat ini tersimpan {n} item. Anda juga dapat mengekspor/mengimpor cadangan terenkripsi (.json) kapan saja.',
      localPinBadge: ' + PIN Lokal',
      indexedDbBlocked:
        'Browser memblokir IndexedDB (mis. mode samaran ketat). Data hanya tersimpan sementara di memori tab ini — segera unduh file cadangan.',
      exportTitle: 'Ekspor Cadangan (.json)',
      backupPwdPlaceholder: 'Kata sandi file cadangan (min. 8)',
      exportBtn: 'Unduh Cadangan Terenkripsi',
      importTitle: 'Impor / Pulihkan Cadangan',
      fileSelected: 'File dipilih ({n} item)',
      chooseBackupFile: 'Pilih File Cadangan .json',
      restorePwdPlaceholder: 'Kata sandi file cadangan',
      restoreNow: 'Pulihkan Sekarang',
      masterPwdSyncNote: 'Otomatis menyinkronkan kata sandi login akun utama dan kunci pembuka brankas.',
      newMasterPwdPlaceholder: 'Kata sandi baru (min. 8 karakter)',
      recoveryKeyLabel: 'Kunci Pemulihan (Recovery Key)',
      regenerateRecoveryKey: 'Buat Ulang Recovery Key',
      sqCardTitle: 'Pertanyaan Keamanan & Sinkronisasi Reset Password',
      sqCardDesc:
        'Gunakan bagian ini untuk memperbarui 3 pertanyaan keamanan atau menyinkronkan perubahan Nama, Tanggal Lahir, dan Nomor Telepon Anda ke kunci Reset Password.',
      sqQuestionPlaceholder: 'Pertanyaan {n}',
      sqAnswerPlaceholder: 'Jawaban baru {n}',
      sqSaveBtn: 'Simpan & Sinkronkan Pemulihan',
      deleteAccountBtn: 'Hapus Akun & Data Cloud',
      privacyBody:
        'Privacy Protector bekerja dengan prinsip zero-knowledge penuh. Kredensial dan seluruh data sensitif dienkripsi di perangkat Anda menggunakan AES-256-GCM & Argon2id sebelum disinkronkan ke Firebase Cloud, sementara PIN cepat disimpan terenkripsi lokal di perangkat Anda.',
      termsBody:
        'Privacy Protector disediakan oleh PT Artha Digital Works. Karena kunci enkripsi brankas tetap di bawah kendali Anda (zero-knowledge), Anda bertanggung jawab menjaga Kata Sandi Utama, PIN lokal, jawaban pertanyaan keamanan, Recovery Key, dan file cadangan.',
      deleteAccountTitle: 'Hapus Akun & Data Cloud?',
      deleteAccountBody:
        'Tindakan ini akan menghapus akun "{email}" beserta seluruh {n} kata sandi di brankas cloud secara permanen. Ketik "{phrase}" untuk mengonfirmasi.',
      deletePermanentlyBtn: 'Hapus Permanen',
      deletePasswordLabel: 'Kata sandi akun saat ini (verifikasi hapus)',
      deletePasswordPlaceholder: 'Masukkan kata sandi akun Anda',
      deletePasswordRequired: 'Masukkan kata sandi akun untuk menghapus akun secara permanen.',
      deleteReauthGoogleHint:
        'Saat Anda menekan Hapus Permanen, jendela verifikasi Google akan terbuka untuk memastikan penghapusan penuh akun dan seluruh kata sandi.',
      deleteWrongPassword: 'Kata sandi tidak sesuai. Akun dan data brankas belum dihapus.',
      deletePopupClosed: 'Verifikasi Google dibatalkan. Akun dan data brankas belum dihapus.',
      deleteFailed: 'Gagal menghapus akun sepenuhnya. Silakan coba lagi.',
      deletingBtn: 'Menghapus...',
    },
  },

  en: {
    appToasts: {
      loadAccountFailed: 'Failed to load cloud account from Firebase.',
      loadVaultFailed: 'Failed to load vault.',
      autoLocked: 'Vault auto-locked due to inactivity.',
      clipboardBlocked: 'Browser blocked clipboard access.',
      itemSavedCloud: 'Vault item saved to cloud.',
      actionView: 'View',
      auditSaved: 'Security audit snapshot saved.',
      accountDeleted: 'Cloud vault data deleted permanently.',
      categoryAdded: 'Category "{name}" added.',
      categoryDeleted: 'Category deleted.',
      movedToTrash: 'Item moved to trash.',
      offlineNotice: 'Offline mode — your encrypted vault remains fully accessible locally.',
    },
    pwa: {
      installApp: 'Install App',
      installIosShort: 'Install on iOS',
      installIosTitle: 'Install on iPhone / iPad',
      step1Prefix: '1. Tap the ',
      step1Strong: 'Share',
      step1Suffix: ' button in Safari.',
      step2Prefix: '2. Scroll down and tap ',
      step2Strong: 'Add to Home Screen',
      step2Suffix: '.',
      step3Prefix: '3. Tap ',
      step3Strong: 'Add',
      step3Suffix: ' to launch in standalone mode.',
      gotIt: 'Got it',
    },
    securityExt: {
      savedSnapshots: 'Saved Audit Snapshots',
      itemsUnit: 'items',
      weakUnit: 'weak',
    },
    vaultExt: {
      enterPinToDelete: 'Enter the item PIN to delete.',
      pinMismatchDelete: 'Incorrect PIN. Deletion cancelled.',
      trashEmpty: 'No deleted items in trash.',
      actionView: 'View',
      actionCopyUser: 'Copy User',
      actionCopyPass: 'Copy Pass',
      actionFavorite: 'Favorite',
      pinProtected: 'PIN protected',
      viewDetailsTitle: 'View Details',
      btnView: 'View',
      btnUser: 'User',
      btnPass: 'Pass',
      copyPasswordTitle: 'Copy Password',
      deleteTitle: 'Delete',
      confirmDeleteTitle: 'Confirm Delete Password',
      confirmPermanentDesc: 'Permanently delete "{name}"? This action cannot be undone.',
      confirmTrashDesc: 'Are you sure you want to move "{name}" to trash?',
      pinRequiredToDelete: 'This item is PIN-protected. Enter item PIN to delete:',
      copyBtn: 'Copy',
      openWebsite: 'Open website',
      logoTooLarge: 'Logo image exceeds size limit.',
      logoProcessFailed: 'Failed to process logo image.',
      uploadLogo: 'Upload logo icon',
      chooseLogo: 'Choose logo image',
      removeLogo: 'Remove logo',
      accountNamePlaceholder: 'e.g. Gmail, Bank, GitHub',
      newCategory: 'New Category',
      deleteSelectedCategory: 'Delete selected category',
      customCategoryPlaceholder: 'Custom category name...',
      addCategoryBtn: 'Add',
      itemPinPlaceholder: '4–12 digits (optional)',
      itemPinHint: 'If set, viewing, copying, editing, and deleting require this PIN.',
      tagsPlaceholder: 'finance, work, personal',
      itemPinEmptyErr: 'Please enter the item PIN.',
      itemPinLockedErr: 'Too many failed attempts. Please wait 30 seconds.',
      itemPinWrongRemaining: 'Incorrect PIN. Attempts remaining: {n}.',
      itemPinLockedCountdown: 'Too many failed attempts. Retry in {n}s.',
      verifyItemPinTitle: 'Verify Item PIN',
      enterItemPinLabel: 'Enter the item PIN to continue',
      verifyBtn: 'Verify',
    },
    settingsExt: {
      photoFailed: 'Failed to process profile photo.',
      invalidDob: 'Invalid date of birth (cannot be in the future).',
      profileSavedSyncHint: 'Profile saved. Also update Security Questions below to keep Reset Password data synced.',
      profileSaved: 'Profile & settings saved.',
      sqInvalidProfile: 'Ensure Name, Phone, and Date of Birth in profile are valid.',
      sqIncomplete: 'Complete all 3 questions (min 4 chars) and all 3 answers.',
      sqSynced: 'Security questions & recovery data synced.',
      masterPwdMinMismatch: 'New Master Password must be at least 8 characters and match.',
      requiresRecentLogin:
        'For security, please sign out and sign back in before changing your account & vault password.',
      masterPwdSynced: 'Main account & vault passwords updated and synced.',
      masterPwdUpdated: 'Master Password updated.',
      pin6: 'PIN must be 6 digits.',
      pinUpdated: '6-digit PIN updated.',
      backupPwdMin: 'Backup password must be at least 8 characters.',
      backupDownloaded: 'Encrypted backup ({n} items) downloaded.',
      backupFailed: 'Failed to create backup.',
      backupFormatInvalid: 'Invalid backup format.',
      backupCorrupted: 'Corrupted backup file.',
      backupRestored: '{n} items restored to your vault.',
      backupRestoreFailed: 'Wrong backup password or corrupted file.',
      deleteConfirmWord: 'DELETE',
      uploadPhoto: 'Upload Profile Photo',
      fullName: 'Full Name',
      dateOfBirth: 'Date of Birth',
      minutesUnit: 'min',
      secondsUnit: 's',
      cloudSyncTitle: 'Cloud Sync & Encrypted Backup',
      cloudSyncDesc:
        'Your vault syncs end-to-end encrypted with Firebase Firestore so you can sign in from any device (including Vercel). Currently storing {n} items. Export or import encrypted .json backups anytime.',
      localPinBadge: ' + Local PIN',
      indexedDbBlocked: 'IndexedDB is blocked in this browser mode. Data is temporary — export a backup file now.',
      exportTitle: 'Export Backup (.json)',
      backupPwdPlaceholder: 'Backup file password (min 8)',
      exportBtn: 'Download Encrypted Backup',
      importTitle: 'Import / Restore Backup',
      fileSelected: 'Selected ({n} items)',
      chooseBackupFile: 'Choose .json Backup File',
      restorePwdPlaceholder: 'Backup file password',
      restoreNow: 'Restore Now',
      masterPwdSyncNote: 'Automatically syncs both your account sign-in password and vault unlock key.',
      newMasterPwdPlaceholder: 'New Master Password (min 8)',
      recoveryKeyLabel: 'Recovery Key',
      regenerateRecoveryKey: 'Regenerate Recovery Key',
      sqCardTitle: 'Security Questions & Reset Data Sync',
      sqCardDesc:
        'Use this section to update your 3 security questions or re-sync updated Name, Date of Birth, and Phone to your password reset key.',
      sqQuestionPlaceholder: 'Question {n}',
      sqAnswerPlaceholder: 'New answer {n}',
      sqSaveBtn: 'Save & Sync Recovery',
      deleteAccountBtn: 'Delete Cloud Account',
      privacyBody:
        'Privacy Protector operates under strict zero-knowledge principles. Your credentials and private details are encrypted on-device using AES-256-GCM and Argon2id before syncing to Firebase Cloud, while your quick PIN stays encrypted locally on your device.',
      termsBody:
        'Privacy Protector is provided by PT Artha Digital Works. Because vault encryption keys remain under your zero-knowledge control, you are responsible for safeguarding your Master Password, local PIN, security answers, Recovery Key, and encrypted backups.',
      deleteAccountTitle: 'Delete Cloud Account?',
      deleteAccountBody:
        'This permanently deletes "{email}" and all {n} vault items from your cloud vault. Type "{phrase}" to confirm.',
      deletePermanentlyBtn: 'Delete Permanently',
      deletePasswordLabel: 'Current account password (required to delete)',
      deletePasswordPlaceholder: 'Enter your account password',
      deletePasswordRequired: 'Enter your account password to permanently delete this account.',
      deleteReauthGoogleHint:
        'When you click Delete Permanently, a Google verification popup will confirm full removal of your account and all saved passwords.',
      deleteWrongPassword: 'Incorrect password. Your account and vault data were not deleted.',
      deletePopupClosed: 'Google verification canceled. Your account and vault data were not deleted.',
      deleteFailed: 'Failed to fully delete this account. Please try again.',
      deletingBtn: 'Deleting...',
    },
  },

  ru: {
    appToasts: {
      loadAccountFailed: 'Не удалось загрузить облачный аккаунт из Firebase.',
      loadVaultFailed: 'Не удалось загрузить хранилище.',
      autoLocked: 'Хранилище автоматически заблокировано из-за неактивности.',
      clipboardBlocked: 'Браузер заблокировал доступ к буферу обмена.',
      itemSavedCloud: 'Запись сохранена в облачное хранилище.',
      actionView: 'Просмотр',
      auditSaved: 'Снимок аудита безопасности сохранён.',
      accountDeleted: 'Данные облачного аккаунта и хранилища удалены навсегда.',
      categoryAdded: 'Категория «{name}» добавлена.',
      categoryDeleted: 'Категория удалена.',
      movedToTrash: 'Элемент перемещён в корзину.',
      offlineNotice: 'Офлайн-режим — зашифрованное хранилище доступно локально.',
    },
    pwa: {
      installApp: 'Установить приложение',
      installIosShort: 'Установить на iOS',
      installIosTitle: 'Установка на iPhone / iPad',
      step1Prefix: '1. Нажмите кнопку ',
      step1Strong: 'Поделиться (Share)',
      step1Suffix: ' в Safari.',
      step2Prefix: '2. Прокрутите вниз и выберите ',
      step2Strong: 'На экран «Домой»',
      step2Suffix: '.',
      step3Prefix: '3. Нажмите ',
      step3Strong: 'Добавить',
      step3Suffix: ', чтобы запускать как обычное приложение.',
      gotIt: 'Понятно',
    },
    securityExt: {
      savedSnapshots: 'Сохранённые снимки аудита',
      itemsUnit: 'зап.',
      weakUnit: 'слаб.',
    },
    vaultExt: {
      enterPinToDelete: 'Введите PIN записи для удаления.',
      pinMismatchDelete: 'Неверный PIN. Удаление отменено.',
      trashEmpty: 'В корзине нет удалённых записей.',
      actionView: 'Просмотр',
      actionCopyUser: 'Коп. логин',
      actionCopyPass: 'Коп. пароль',
      actionFavorite: 'Избранное',
      pinProtected: 'Защищено PIN',
      viewDetailsTitle: 'Открыть детали',
      btnView: 'Открыть',
      btnUser: 'Логин',
      btnPass: 'Пароль',
      copyPasswordTitle: 'Копировать пароль',
      deleteTitle: 'Удалить',
      confirmDeleteTitle: 'Подтвердить удаление пароля',
      confirmPermanentDesc: 'Удалить «{name}» навсегда? Это действие нельзя отменить.',
      confirmTrashDesc: 'Переместить «{name}» в корзину?',
      pinRequiredToDelete: 'Запись защищена PIN. Введите PIN для удаления:',
      copyBtn: 'Копировать',
      openWebsite: 'Открыть сайт',
      logoTooLarge: 'Размер логотипа превышает лимит.',
      logoProcessFailed: 'Не удалось обработать изображение логотипа.',
      uploadLogo: 'Загрузить логотип',
      chooseLogo: 'Выбрать изображение логотипа',
      removeLogo: 'Удалить логотип',
      accountNamePlaceholder: 'Напр.: Gmail, Банк, GitHub',
      newCategory: 'Новая категория',
      deleteSelectedCategory: 'Удалить выбранную категорию',
      customCategoryPlaceholder: 'Название своей категории...',
      addCategoryBtn: 'Добавить',
      itemPinPlaceholder: '4–12 цифр (необязательно)',
      itemPinHint: 'Если задан, просмотр, копирование, изменение и удаление требуют этот PIN.',
      tagsPlaceholder: 'финансы, работа, личное',
      itemPinEmptyErr: 'Сначала введите PIN записи.',
      itemPinLockedErr: 'Слишком много неверных попыток. Подождите 30 секунд.',
      itemPinWrongRemaining: 'Неверный PIN. Осталось попыток: {n}.',
      itemPinLockedCountdown: 'Слишком много попыток. Повторите через {n} с.',
      verifyItemPinTitle: 'Проверка PIN записи',
      enterItemPinLabel: 'Введите PIN записи для продолжения',
      verifyBtn: 'Проверить',
    },
    settingsExt: {
      photoFailed: 'Не удалось обработать фото профиля.',
      invalidDob: 'Неверная дата рождения (не может быть в будущем).',
      profileSavedSyncHint:
        'Профиль сохранён. Обновите также контрольные вопросы ниже для синхронизации сброса пароля.',
      profileSaved: 'Профиль и настройки сохранены.',
      sqInvalidProfile: 'Проверьте, что имя, телефон и дата рождения указаны верно.',
      sqIncomplete: 'Заполните все 3 вопроса (мин. 4 символа) и все 3 ответа.',
      sqSynced: 'Контрольные вопросы и данные восстановления синхронизированы.',
      masterPwdMinMismatch: 'Новый мастер-пароль должен быть не менее 8 символов и совпадать.',
      requiresRecentLogin:
        'В целях безопасности выйдите и войдите заново перед сменой пароля аккаунта и хранилища.',
      masterPwdSynced: 'Пароль основного аккаунта и хранилища обновлён и синхронизирован.',
      masterPwdUpdated: 'Мастер-пароль обновлён.',
      pin6: 'PIN должен состоять ровно из 6 цифр.',
      pinUpdated: '6-значный PIN обновлён.',
      backupPwdMin: 'Пароль резервной копии должен содержать минимум 8 символов.',
      backupDownloaded: 'Зашифрованная копия ({n} зап.) скачана.',
      backupFailed: 'Не удалось создать резервную копию.',
      backupFormatInvalid: 'Неизвестный формат файла резервной копии.',
      backupCorrupted: 'Файл резервной копии повреждён.',
      backupRestored: 'Восстановлено записей: {n}.',
      backupRestoreFailed: 'Неверный пароль копии или повреждённый файл.',
      deleteConfirmWord: 'УДАЛИТЬ',
      uploadPhoto: 'Загрузить фото профиля',
      fullName: 'Полное имя',
      dateOfBirth: 'Дата рождения',
      minutesUnit: 'мин',
      secondsUnit: 'с',
      cloudSyncTitle: 'Облачная синхронизация и резервное копирование',
      cloudSyncDesc:
        'Ваше хранилище синхронизируется со сквозным шифрованием в Firebase Firestore и доступно с любого устройства. Сейчас сохранено {n} записей. Вы можете в любой момент экспортировать или импортировать зашифрованную копию (.json).',
      localPinBadge: ' + Локальный PIN',
      indexedDbBlocked:
        'Браузер блокирует IndexedDB. Данные временны — немедленно скачайте резервную копию.',
      exportTitle: 'Экспорт копии (.json)',
      backupPwdPlaceholder: 'Пароль файла копии (мин. 8)',
      exportBtn: 'Скачать зашифрованную копию',
      importTitle: 'Импорт / восстановление копии',
      fileSelected: 'Выбран файл ({n} зап.)',
      chooseBackupFile: 'Выбрать файл .json',
      restorePwdPlaceholder: 'Пароль файла копии',
      restoreNow: 'Восстановить сейчас',
      masterPwdSyncNote: 'Автоматически синхронизирует пароль входа в аккаунт и ключ открытия хранилища.',
      newMasterPwdPlaceholder: 'Новый мастер-пароль (мин. 8)',
      recoveryKeyLabel: 'Ключ восстановления (Recovery Key)',
      regenerateRecoveryKey: 'Перевыпустить ключ восстановления',
      sqCardTitle: 'Контрольные вопросы и синхронизация сброса',
      sqCardDesc:
        'Используйте этот раздел, чтобы обновить 3 контрольных вопроса или синхронизировать изменённые имя, дату рождения и телефон с ключом сброса.',
      sqQuestionPlaceholder: 'Вопрос {n}',
      sqAnswerPlaceholder: 'Новый ответ {n}',
      sqSaveBtn: 'Сохранить и синхронизировать',
      deleteAccountBtn: 'Удалить облачный аккаунт',
      privacyBody:
        'Privacy Protector работает по принципу нулевого разглашения (zero-knowledge). Ваши данные шифруются на устройстве с помощью AES-256-GCM и Argon2id перед синхронизацией в Firebase Cloud, а быстрый PIN хранится локально в зашифрованном виде.',
      termsBody:
        'Privacy Protector предоставляется PT Artha Digital Works. Поскольку ключи шифрования остаются под вашим контролем, вы отвечаете за сохранность мастер-пароля, локального PIN, ответов на вопросы, ключа восстановления и резервных копий.',
      deleteAccountTitle: 'Удалить облачный аккаунт?',
      deleteAccountBody:
        'Аккаунт «{email}» и все {n} записей будут навсегда удалены из облачного хранилища. Введите «{phrase}» для подтверждения.',
      deletePermanentlyBtn: 'Удалить навсегда',
      deletePasswordLabel: 'Текущий пароль аккаунта (для подтверждения)',
      deletePasswordPlaceholder: 'Введите пароль аккаунта',
      deletePasswordRequired: 'Введите пароль аккаунта для полного удаления.',
      deleteReauthGoogleHint:
        'После нажатия «Удалить навсегда» откроется окно Google для подтверждения полного удаления аккаунта и всех паролей.',
      deleteWrongPassword: 'Неверный пароль. Аккаунт и данные хранилища не удалены.',
      deletePopupClosed: 'Проверка Google отменена. Аккаунт и данные хранилища не удалены.',
      deleteFailed: 'Не удалось полностью удалить аккаунт. Попробуйте ещё раз.',
      deletingBtn: 'Удаление...',
    },
  },

  zh: {
    appToasts: {
      loadAccountFailed: '无法从 Firebase 加载云端账号，请检查网络。',
      loadVaultFailed: '无法加载保险库。',
      autoLocked: '由于长时间未操作，保险库已自动锁定。',
      clipboardBlocked: '浏览器阻止了剪贴板访问，请通过复制按钮重试。',
      itemSavedCloud: '保险库条目已保存到云端。',
      actionView: '查看',
      auditSaved: '安全审计快照已保存。',
      accountDeleted: '云端账号及保险库数据已永久删除。',
      categoryAdded: '已添加分类“{name}”。',
      categoryDeleted: '已删除分类。',
      movedToTrash: '已移至回收站。',
      offlineNotice: '离线模式 — 您仍可在本地访问已加密的保险库。',
    },
    pwa: {
      installApp: '安装应用',
      installIosShort: '在 iOS 上安装',
      installIosTitle: '在 iPhone / iPad 上安装',
      step1Prefix: '1. 在 Safari 中点击',
      step1Strong: '分享 (Share)',
      step1Suffix: ' 按钮。',
      step2Prefix: '2. 向下滑动并选择',
      step2Strong: '添加到主屏幕',
      step2Suffix: '。',
      step3Prefix: '3. 点击',
      step3Strong: '添加',
      step3Suffix: '，即可以独立应用模式运行。',
      gotIt: '知道了',
    },
    securityExt: {
      savedSnapshots: '已保存的审计快照',
      itemsUnit: '项',
      weakUnit: '较弱',
    },
    vaultExt: {
      enterPinToDelete: '请输入条目 PIN 以删除。',
      pinMismatchDelete: 'PIN 不正确，已取消删除。',
      trashEmpty: '回收站中没有已删除的条目。',
      actionView: '查看',
      actionCopyUser: '复制账号',
      actionCopyPass: '复制密码',
      actionFavorite: '收藏',
      pinProtected: '已设 PIN 保护',
      viewDetailsTitle: '查看详情',
      btnView: '查看',
      btnUser: '账号',
      btnPass: '密码',
      copyPasswordTitle: '复制密码',
      deleteTitle: '删除',
      confirmDeleteTitle: '确认删除密码',
      confirmPermanentDesc: '确定永久删除“{name}”吗？此操作无法撤销。',
      confirmTrashDesc: '确定将“{name}”移至回收站吗？',
      pinRequiredToDelete: '此条目已受 PIN 保护，请输入条目 PIN 以删除：',
      copyBtn: '复制',
      openWebsite: '打开网站',
      logoTooLarge: '图标文件超出大小限制。',
      logoProcessFailed: '无法处理图标图片。',
      uploadLogo: '上传图标',
      chooseLogo: '选择图标图片',
      removeLogo: '移除图标',
      accountNamePlaceholder: '例如：Gmail、银行、GitHub',
      newCategory: '新建分类',
      deleteSelectedCategory: '删除当前分类',
      customCategoryPlaceholder: '输入自定义分类名称...',
      addCategoryBtn: '添加',
      itemPinPlaceholder: '4–12 位数字（可选）',
      itemPinHint: '设置后，查看、复制、编辑和删除都需要输入此 PIN。',
      tagsPlaceholder: '财务, 工作, 个人',
      itemPinEmptyErr: '请先输入条目 PIN。',
      itemPinLockedErr: '错误次数过多，请等待 30 秒后再试。',
      itemPinWrongRemaining: 'PIN 不正确，剩余尝试次数：{n}。',
      itemPinLockedCountdown: '错误次数过多，请在 {n} 秒后重试。',
      verifyItemPinTitle: '验证条目 PIN',
      enterItemPinLabel: '请输入条目 PIN 以继续',
      verifyBtn: '验证',
    },
    settingsExt: {
      photoFailed: '无法处理头像图片。',
      invalidDob: '出生日期无效（不能是未来日期）。',
      profileSavedSyncHint: '资料已保存。请同步更新下方安全问题卡片，以保持重置密码数据一致。',
      profileSaved: '个人资料和偏好已保存。',
      sqInvalidProfile: '请确认资料中的姓名、手机号和出生日期有效。',
      sqIncomplete: '请填写全部 3 个问题（至少 4 个字符）和全部 3 个答案。',
      sqSynced: '安全问题及恢复数据已同步。',
      masterPwdMinMismatch: '新主密码至少需要 8 个字符且两次输入须一致。',
      requiresRecentLogin: '为确保安全，请先退出并重新登录后再修改账号及保险库密码。',
      masterPwdSynced: '主账号密码与保险库密码已更新并同步。',
      masterPwdUpdated: '主密码已更新。',
      pin6: 'PIN 必须为 6 位数字。',
      pinUpdated: '6 位 PIN 已更新。',
      backupPwdMin: '备份文件密码至少需要 8 个字符。',
      backupDownloaded: '加密备份（{n} 项）已下载。',
      backupFailed: '创建备份失败。',
      backupFormatInvalid: '无法识别的备份文件格式。',
      backupCorrupted: '备份文件无效或已损坏。',
      backupRestored: '已恢复 {n} 项到您的保险库。',
      backupRestoreFailed: '备份密码错误或文件已损坏。',
      deleteConfirmWord: '删除',
      uploadPhoto: '上传头像照片',
      fullName: '姓名',
      dateOfBirth: '出生日期',
      minutesUnit: '分钟',
      secondsUnit: '秒',
      cloudSyncTitle: '云端同步与加密备份',
      cloudSyncDesc:
        '您的保险库通过端到端加密同步至 Firebase Firestore，可在任意设备登录访问。当前已存储 {n} 项，您随时可以导出或导入加密的 .json 备份文件。',
      localPinBadge: ' + 本地 PIN',
      indexedDbBlocked: '当前浏览器阻止了 IndexedDB，数据仅临时保存 — 请立即导出备份文件。',
      exportTitle: '导出备份 (.json)',
      backupPwdPlaceholder: '备份文件密码（至少 8 位）',
      exportBtn: '下载加密备份',
      importTitle: '导入 / 恢复备份',
      fileSelected: '已选择（{n} 项）',
      chooseBackupFile: '选择 .json 备份文件',
      restorePwdPlaceholder: '备份文件密码',
      restoreNow: '立即恢复',
      masterPwdSyncNote: '自动同步更新主账号登录密码与保险库解锁密钥。',
      newMasterPwdPlaceholder: '新主密码（至少 8 位）',
      recoveryKeyLabel: '恢复密钥 (Recovery Key)',
      regenerateRecoveryKey: '重新生成恢复密钥',
      sqCardTitle: '安全问题与重置数据同步',
      sqCardDesc: '在此更新 3 个安全问题，或将修改后的姓名、出生日期和手机号同步到密码重置密钥。',
      sqQuestionPlaceholder: '问题 {n}',
      sqAnswerPlaceholder: '新答案 {n}',
      sqSaveBtn: '保存并同步恢复信息',
      deleteAccountBtn: '删除云端账号',
      privacyBody:
        'Privacy Protector 坚持严格的零知识加密原则。您的凭据与隐私数据会先在设备上通过 AES-256-GCM 和 Argon2id 加密，再同步至 Firebase Cloud；快捷 PIN 仅加密保存在本地设备中。',
      termsBody:
        'Privacy Protector 由 PT Artha Digital Works 提供。由于保险库加密密钥始终由您本人掌控（零知识），请妥善保管主密码、本地 PIN、安全问题答案、恢复密钥及加密备份文件。',
      deleteAccountTitle: '删除云端账号？',
      deleteAccountBody:
        '此操作将永久删除账号“{email}”及其云端保险库中的全部 {n} 项数据。请输入“{phrase}”以确认。',
      deletePermanentlyBtn: '永久删除',
      deletePasswordLabel: '当前账号密码（删除前验证）',
      deletePasswordPlaceholder: '请输入当前账号密码',
      deletePasswordRequired: '请输入账号密码以永久删除此账号。',
      deleteReauthGoogleHint:
        '点击“永久删除”后将弹出 Google 验证窗口，以确认彻底删除账号及所有已保存的密码。',
      deleteWrongPassword: '密码不正确，账号和保险库数据未被删除。',
      deletePopupClosed: '已取消 Google 验证，账号和保险库数据未被删除。',
      deleteFailed: '无法彻底删除账号，请重试。',
      deletingBtn: '正在删除...',
    },
  },

  ar: {
    appToasts: {
      loadAccountFailed: 'فشل تحميل الحساب السحابي من Firebase. تحقق من الاتصال.',
      loadVaultFailed: 'فشل تحميل الخزنة.',
      autoLocked: 'تم قفل الخزنة تلقائياً بسبب عدم النشاط.',
      clipboardBlocked: 'منع المتصفح الوصول إلى الحافظة. حاول مجدداً عبر زر النسخ.',
      itemSavedCloud: 'تم حفظ العنصر في الخزنة السحابية.',
      actionView: 'عرض',
      auditSaved: 'تم حفظ لقطة تدقيق الأمان.',
      accountDeleted: 'تم حذف بيانات الحساب والخزنة السحابية نهائياً.',
      categoryAdded: 'تمت إضافة الفئة "{name}".',
      categoryDeleted: 'تم حذف الفئة.',
      movedToTrash: 'تم نقل العنصر إلى سلة المهملات.',
      offlineNotice: 'وضع عدم الاتصال — لا تزال خزنتك المشفرة متاحة محلياً.',
    },
    pwa: {
      installApp: 'تثبيت التطبيق',
      installIosShort: 'تثبيت على iOS',
      installIosTitle: 'التثبيت على iPhone / iPad',
      step1Prefix: '1. اضغط على زر ',
      step1Strong: 'المشاركة (Share)',
      step1Suffix: ' في Safari.',
      step2Prefix: '2. مرر لأسفل ثم اختر ',
      step2Strong: 'إضافة إلى الشاشة الرئيسية',
      step2Suffix: '.',
      step3Prefix: '3. اضغط على ',
      step3Strong: 'إضافة',
      step3Suffix: ' لتشغيله كتطبيق مستقل.',
      gotIt: 'حسناً',
    },
    securityExt: {
      savedSnapshots: 'لقطات التدقيق المحفوظة',
      itemsUnit: 'عنصر',
      weakUnit: 'ضعيف',
    },
    vaultExt: {
      enterPinToDelete: 'أدخل رمز PIN الخاص بالعنصر للحذف.',
      pinMismatchDelete: 'رمز PIN غير صحيح. تم إلغاء الحذف.',
      trashEmpty: 'لا توجد عناصر محذوفة في سلة المهملات.',
      actionView: 'عرض',
      actionCopyUser: 'نسخ المستخدم',
      actionCopyPass: 'نسخ كلمة المرور',
      actionFavorite: 'تفضيل',
      pinProtected: 'محمي بـ PIN',
      viewDetailsTitle: 'عرض التفاصيل',
      btnView: 'عرض',
      btnUser: 'حساب',
      btnPass: 'مرور',
      copyPasswordTitle: 'نسخ كلمة المرور',
      deleteTitle: 'حذف',
      confirmDeleteTitle: 'تأكيد حذف كلمة المرور',
      confirmPermanentDesc: 'هل تريد حذف "{name}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.',
      confirmTrashDesc: 'هل تريد نقل "{name}" إلى سلة المهملات؟',
      pinRequiredToDelete: 'هذا العنصر محمي بـ PIN. أدخل رمز PIN للحذف:',
      copyBtn: 'نسخ',
      openWebsite: 'فتح الموقع',
      logoTooLarge: 'حجم الشعار يتجاوز الحد المسموح.',
      logoProcessFailed: 'فشلت معالجة صورة الشعار.',
      uploadLogo: 'رفع شعار',
      chooseLogo: 'اختر صورة الشعار',
      removeLogo: 'إزالة الشعار',
      accountNamePlaceholder: 'مثال: Gmail أو البنك أو GitHub',
      newCategory: 'فئة جديدة',
      deleteSelectedCategory: 'حذف الفئة المحددة',
      customCategoryPlaceholder: 'اسم فئة مخصصة...',
      addCategoryBtn: 'إضافة',
      itemPinPlaceholder: '4–12 رقماً (اختياري)',
      itemPinHint: 'عند تعيينه، يتطلب العرض والنسخ والتعديل والحذف إدخال رمز PIN هذا.',
      tagsPlaceholder: 'مالية, عمل, شخصي',
      itemPinEmptyErr: 'يرجى إدخال رمز PIN الخاص بالعنصر أولاً.',
      itemPinLockedErr: 'محاولات خاطئة كثيرة. انتظر 30 ثانية قبل المحاولة مجدداً.',
      itemPinWrongRemaining: 'رمز PIN غير صحيح. المحاولات المتبقية: {n}.',
      itemPinLockedCountdown: 'محاولات خاطئة كثيرة. أعد المحاولة بعد {n}ث.',
      verifyItemPinTitle: 'التحقق من PIN العنصر',
      enterItemPinLabel: 'أدخل رمز PIN الخاص بالعنصر للمتابعة',
      verifyBtn: 'تحقق',
    },
    settingsExt: {
      photoFailed: 'فشلت معالجة صورة الملف الشخصي.',
      invalidDob: 'تاريخ ميلاد غير صالح (لا يمكن أن يكون في المستقبل).',
      profileSavedSyncHint:
        'تم حفظ الملف الشخصي. حدّث بطاقة أسئلة الأمان أدناه أيضاً لمزامنة بيانات إعادة تعيين كلمة المرور.',
      profileSaved: 'تم حفظ الملف الشخصي والتفضيلات.',
      sqInvalidProfile: 'تأكد من صحة الاسم ورقم الهاتف وتاريخ الميلاد في الملف الشخصي.',
      sqIncomplete: 'أكمل الأسئلة الثلاثة (4 أحرف على الأقل) وجميع الإجابات.',
      sqSynced: 'تمت مزامنة أسئلة الأمان وبيانات الاسترداد.',
      masterPwdMinMismatch: 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل وأن تكون متطابقة.',
      requiresRecentLogin:
        'لأمانك، يرجى تسجيل الخروج ثم تسجيل الدخول مجدداً قبل تغيير كلمة مرور الحساب والخزنة.',
      masterPwdSynced: 'تم تحديث ومزامنة كلمة مرور الحساب الرئيسي والخزنة.',
      masterPwdUpdated: 'تم تحديث كلمة المرور الرئيسية.',
      pin6: 'يجب أن يتكون رمز PIN من 6 أرقام.',
      pinUpdated: 'تم تحديث رمز PIN المكون من 6 أرقام.',
      backupPwdMin: 'يجب أن تتكون كلمة مرور النسخة الاحتياطية من 8 أحرف على الأقل.',
      backupDownloaded: 'تم تحميل النسخة المشفرة ({n} عنصر).',
      backupFailed: 'فشل إنشاء النسخة الاحتياطية.',
      backupFormatInvalid: 'صيغة ملف النسخة الاحتياطية غير معروفة.',
      backupCorrupted: 'ملف النسخة الاحتياطية تالف أو غير صالح.',
      backupRestored: 'تمت استعادة {n} عنصر إلى خزنتك.',
      backupRestoreFailed: 'كلمة مرور النسخة غير صحيحة أو الملف تالف.',
      deleteConfirmWord: 'حذف',
      uploadPhoto: 'رفع صورة الملف الشخصي',
      fullName: 'الاسم الكامل',
      dateOfBirth: 'تاريخ الميلاد',
      minutesUnit: 'د',
      secondsUnit: 'ث',
      cloudSyncTitle: 'المزامنة السحابية والنسخ الاحتياطي المشفر',
      cloudSyncDesc:
        'تتم مزامنة خزنتك بتشفير كامل عبر Firebase Firestore للوصول إليها من أي جهاز. يتم حالياً تخزين {n} عنصر. يمكنك تصدير أو استيراد نسخ .json المشفرة في أي وقت.',
      localPinBadge: ' + PIN محلي',
      indexedDbBlocked: 'يحظر المتصفح IndexedDB. البيانات مؤقتة — صدّر نسخة احتياطية الآن.',
      exportTitle: 'تصدير نسخة احتياطية (.json)',
      backupPwdPlaceholder: 'كلمة مرور ملف النسخة (8 أحرف على الأقل)',
      exportBtn: 'تحميل النسخة المشفرة',
      importTitle: 'استيراد / استعادة نسخة',
      fileSelected: 'تم اختيار ملف ({n} عنصر)',
      chooseBackupFile: 'اختر ملف .json',
      restorePwdPlaceholder: 'كلمة مرور ملف النسخة',
      restoreNow: 'استعادة الآن',
      masterPwdSyncNote: 'يزامن تلقائياً كلمة مرور تسجيل الدخول ومفتاح فتح الخزنة معاً.',
      newMasterPwdPlaceholder: 'كلمة مرور رئيسية جديدة (8 على الأقل)',
      recoveryKeyLabel: 'مفتاح الاسترداد (Recovery Key)',
      regenerateRecoveryKey: 'إعادة إنشاء مفتاح الاسترداد',
      sqCardTitle: 'أسئلة الأمان ومزامنة الاسترداد',
      sqCardDesc:
        'استخدم هذا القسم لتحديث أسئلة الأمان الثلاثة أو مزامنة الاسم وتاريخ الميلاد والهاتف مع مفتاح إعادة التعيين.',
      sqQuestionPlaceholder: 'السؤال {n}',
      sqAnswerPlaceholder: 'إجابة جديدة {n}',
      sqSaveBtn: 'حفظ ومزامنة الاسترداد',
      deleteAccountBtn: 'حذف الحساب السحابي',
      privacyBody:
        'يعمل Privacy Protector بمبدأ المعرفة الصفرية الصارم. يتم تشفير بياناتك على جهازك باستخدام AES-256-GCM وArgon2id قبل مزامنتها مع Firebase Cloud، بينما يُحفظ رمز PIN السريع مشفراً محلياً على جهازك.',
      termsBody:
        'تُقدّم خدمة Privacy Protector من PT Artha Digital Works. وبما أن مفاتيح تشفير الخزنة تبقى تحت سيطرتك، فإنك مسؤول عن حماية كلمة المرور الرئيسية ورمز PIN المحلي وإجابات الأمان ومفتاح الاسترداد والنسخ الاحتياطية.',
      deleteAccountTitle: 'حذف الحساب السحابي؟',
      deleteAccountBody:
        'سيؤدي هذا إلى حذف الحساب "{email}" وجميع {n} عنصر من خزنتك السحابية نهائياً. اكتب "{phrase}" للتأكيد.',
      deletePermanentlyBtn: 'حذف نهائي',
      deletePasswordLabel: 'كلمة مرور الحساب الحالية (للتحقق)',
      deletePasswordPlaceholder: 'أدخل كلمة مرور حسابك',
      deletePasswordRequired: 'أدخل كلمة مرور حسابك لحذف الحساب نهائيًا.',
      deleteReauthGoogleHint:
        'عند الضغط على «حذف نهائي»، ستفتح نافذة تحقق Google لتأكيد الحذف الكامل للحساب وجميع كلمات المرور.',
      deleteWrongPassword: 'كلمة المرور غير صحيحة. لم يتم حذف الحساب أو بيانات الخزنة.',
      deletePopupClosed: 'تم إلغاء تحقق Google. لم يتم حذف الحساب أو بيانات الخزنة.',
      deleteFailed: 'تعذر حذف الحساب بالكامل. يرجى المحاولة مرة أخرى.',
      deletingBtn: 'جارٍ الحذف...',
    },
  },
};
