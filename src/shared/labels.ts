import type { Language, StrengthCategory } from './types';

type LocalizedMap = Record<Language, string>;

export const STRENGTH_LABELS: Record<StrengthCategory, LocalizedMap> = {
  very_weak: { en: 'Very Weak', id: 'Sangat Lemah', ru: 'Очень слабый', zh: '极弱', ar: 'ضعيفة جداً' },
  weak: { en: 'Weak', id: 'Lemah', ru: 'Слабый', zh: '弱', ar: 'ضعيفة' },
  medium: { en: 'Medium', id: 'Sedang', ru: 'Средний', zh: '中等', ar: 'متوسطة' },
  strong: { en: 'Strong', id: 'Kuat', ru: 'Сильный', zh: '强', ar: 'قوية' },
  very_strong: { en: 'Very Strong', id: 'Sangat Kuat', ru: 'Очень сильный', zh: '极强', ar: 'قوية جداً' },
};

export const ISSUE_LABELS: Record<string, LocalizedMap> = {
  missing_password: {
    en: 'No password set',
    id: 'Kata sandi kosong',
    ru: 'Пароль не задан',
    zh: '未设置密码',
    ar: 'لا توجد كلمة مرور',
  },
  common_pattern: {
    en: 'Contains common word/pattern',
    id: 'Mengandung pola kata umum',
    ru: 'Содержит распространённый шаблон',
    zh: '包含常见词或模式',
    ar: 'تحتوي على نمط شائع',
  },
  contains_account_name: {
    en: 'Contains account name',
    id: 'Mengandung nama akun',
    ru: 'Содержит имя аккаунта',
    zh: '包含账号名称',
    ar: 'تحتوي على اسم الحساب',
  },
  repeated_characters: {
    en: 'Repeated character runs',
    id: 'Pengulangan karakter berlebih',
    ru: 'Повторяющиеся символы',
    zh: '存在连续重复字符',
    ar: 'أحرف مكررة متتالية',
  },
  sequential_characters: {
    en: 'Sequential keyboard/number pattern',
    id: 'Pola karakter berurutan',
    ru: 'Последовательность символов или цифр',
    zh: '存在连续键盘或数字序列',
    ar: 'تسلسل أرقام أو لوحة مفاتيح',
  },
  short_length: {
    en: 'Shorter than 12 characters',
    id: 'Kurang dari 12 karakter',
    ru: 'Короче 12 символов',
    zh: '少于 12 个字符',
    ar: 'أقصر من 12 حرفاً',
  },
  low_diversity: {
    en: 'Low character variety',
    id: 'Variasi karakter kurang',
    ru: 'Низкое разнообразие символов',
    zh: '字符种类单一',
    ar: 'تنوع الأحرف منخفض',
  },
  reused_password: {
    en: 'Password reused across accounts',
    id: 'Kata sandi dipakai ulang',
    ru: 'Пароль используется повторно',
    zh: '密码在多个账号重复使用',
    ar: 'كلمة المرور مكررة في حسابات أخرى',
  },
  aged_password: {
    en: 'Older than 90 days',
    id: 'Usia lebih dari 90 hari',
    ru: 'Старше 90 дней',
    zh: '超过 90 天未更改',
    ar: 'أقدم من 90 يوماً',
  },
};

export const SUGGESTION_LABELS: Record<string, LocalizedMap> = {
  use_generator_16: {
    en: 'Generate a 16+ character random password.',
    id: 'Buat kata sandi acak minimal 16 karakter.',
    ru: 'Создайте случайный пароль от 16 символов.',
    zh: '生成至少 16 位的随机密码。',
    ar: 'ولّد كلمة مرور عشوائية من 16 حرفاً على الأقل.',
  },
  avoid_dictionary_words: {
    en: 'Remove dictionary words or predictable phrases.',
    id: 'Hindari kata kamus atau frasa umum.',
    ru: 'Уберите словарные слова и предсказуемые фразы.',
    zh: '避免使用字典词或常见短语。',
    ar: 'تجنب الكلمات الشائعة والعبارات المتوقعة.',
  },
  remove_account_name: {
    en: 'Do not include the service or account name.',
    id: 'Jangan sertakan nama layanan atau akun.',
    ru: 'Не включайте название сервиса или аккаунта.',
    zh: '不要包含服务或账号名称。',
    ar: 'لا تضمّن اسم الخدمة أو الحساب.',
  },
  avoid_repeats: {
    en: 'Avoid repeating the same character consecutively.',
    id: 'Hindari pengulangan karakter berturut-turut.',
    ru: 'Избегайте повторов одних и тех же символов подряд.',
    zh: '避免连续重复相同字符。',
    ar: 'تجنب تكرار نفس الحرف بشكل متتالٍ.',
  },
  avoid_sequences: {
    en: 'Avoid sequential digits or keyboard rows.',
    id: 'Hindari urutan angka atau baris keyboard.',
    ru: 'Избегайте последовательных цифр и рядов клавиатуры.',
    zh: '避免连续数字或键盘排列。',
    ar: 'تجنب الأرقام المتسلسلة أو صفوف لوحة المفاتيح.',
  },
  increase_length_14: {
    en: 'Increase length to at least 14–20 characters.',
    id: 'Perpanjang minimal 14–20 karakter.',
    ru: 'Увеличьте длину хотя бы до 14–20 символов.',
    zh: '将长度增加至至少 14–20 个字符。',
    ar: 'زد الطول إلى 14–20 حرفاً على الأقل.',
  },
  mix_char_classes: {
    en: 'Mix uppercase, lowercase, numbers, and symbols.',
    id: 'Gabungkan huruf besar, kecil, angka, dan simbol.',
    ru: 'Комбинируйте заглавные, строчные буквы, цифры и символы.',
    zh: '混合使用大小写字母、数字和符号。',
    ar: 'امزج الأحرف الكبيرة والصغيرة والأرقام والرموز.',
  },
  upgrade_to_20_chars: {
    en: 'Consider rotating to a 20+ character generated password.',
    id: 'Pertimbangkan rotasi ke sandi acak 20+ karakter.',
    ru: 'Рассмотрите переход на пароль из 20+ символов.',
    zh: '建议更换为 20 位以上的随机密码。',
    ar: 'فكّر في الترقية إلى كلمة مرور من 20 حرفاً فأكثر.',
  },
  unique_password_per_account: {
    en: 'Assign a unique password exclusively to this account.',
    id: 'Gunakan kata sandi unik khusus akun ini.',
    ru: 'Используйте уникальный пароль только для этого аккаунта.',
    zh: '为该账号分配唯一独立的密码。',
    ar: 'خصّص كلمة مرور فريدة لهذا الحساب فقط.',
  },
  rotate_every_90_days: {
    en: 'Rotate sensitive credentials every 90 days.',
    id: 'Ganti kredensial sensitif setiap 90 hari.',
    ru: 'Меняйте важные пароли каждые 90 дней.',
    zh: '每 90 天更换一次敏感凭据。',
    ar: 'غيّر بيانات الدخول الحساسة كل 90 يوماً.',
  },
  fix_weak_passwords: {
    en: 'Replace all Very Weak and Weak passwords immediately.',
    id: 'Segera ganti seluruh kata sandi Sangat Lemah dan Lemah.',
    ru: 'Немедленно замените все слабые пароли.',
    zh: '立即更换所有极弱和弱密码。',
    ar: 'استبدل جميع كلمات المرور الضعيفة فوراً.',
  },
  eliminate_password_reuse: {
    en: 'Replace reused passwords so one breach cannot cascade.',
    id: 'Hapus penggunaan ulang kata sandi antar akun.',
    ru: 'Устраните повторное использование паролей.',
    zh: '消除重复密码以防连锁泄露。',
    ar: 'تجنب إعادة استخدام كلمات المرور بين الحسابات.',
  },
  rotate_aged_passwords: {
    en: 'Refresh credentials older than 90 days.',
    id: 'Perbarui kata sandi yang berusia di atas 90 hari.',
    ru: 'Обновите пароли старше 90 дней.',
    zh: '更新超过 90 天未更换的密码。',
    ar: 'جدّد كلمات المرور الأقدم من 90 يوماً.',
  },
  upgrade_medium_passwords: {
    en: 'Upgrade Medium passwords to 16+ characters for maximum resilience.',
    id: 'Tingkatkan kata sandi Sedang ke minimal 16 karakter.',
    ru: 'Усильте средние пароли до 16+ символов.',
    zh: '将中等强度密码提升至 16 位以上。',
    ar: 'ارفع كلمات المرور المتوسطة إلى 16 حرفاً فأكثر.',
  },
  vault_healthy_maintain: {
    en: 'All inspected passwords are strong, unique, and up to date.',
    id: 'Seluruh kata sandi kuat, unik, dan terkini.',
    ru: 'Все проверенные пароли надёжны, уникальны и актуальны.',
    zh: '所有已检测密码均强健、唯一且保持更新。',
    ar: 'جميع كلمات المرور قوية وفريدة ومحدّثة.',
  },
};

export const VALIDATION_ERROR_LABELS: Record<string, LocalizedMap> = {
  account_name_required: {
    en: 'Account name is required (max 160 characters).',
    id: 'Nama akun wajib diisi (maksimal 160 karakter).',
    ru: 'Укажите название аккаунта (до 160 символов).',
    zh: '账号名称为必填项（最多 160 字符）。',
    ar: 'اسم الحساب مطلوب (بحد أقصى 160 حرفاً).',
  },
  category_required: {
    en: 'Please choose or add a category.',
    id: 'Pilih atau tambahkan kategori terlebih dahulu.',
    ru: 'Выберите или добавьте категорию.',
    zh: '请选择或添加分类。',
    ar: 'يرجى اختيار أو إضافة فئة.',
  },
  account_type_required: {
    en: 'Account type is required.',
    id: 'Jenis akun wajib diisi.',
    ru: 'Укажите тип аккаунта.',
    zh: '账号类型为必填项。',
    ar: 'نوع الحساب مطلوب.',
  },
  invalid_url: {
    en: 'Website URL must be a valid http(s) address.',
    id: 'Alamat website harus berupa URL http/https yang valid.',
    ru: 'URL должен начинаться с http:// или https://.',
    zh: '网站地址必须是有效的 http(s) 链接。',
    ar: 'يجب أن يكون الرابط بصيغة http/https صحيحة.',
  },
  password_required: {
    en: 'Password is required.',
    id: 'Kata sandi wajib diisi.',
    ru: 'Пароль обязателен.',
    zh: '密码为必填项。',
    ar: 'كلمة المرور مطلوبة.',
  },
  invalid_item_pin: {
    en: 'Item PIN must be 4–12 numeric digits.',
    id: 'PIN item harus terdiri dari 4–12 digit angka.',
    ru: 'PIN записи должен содержать 4–12 цифр.',
    zh: '项目 PIN 必须为 4–12 位数字。',
    ar: 'يجب أن يتكون رمز PIN من 4–12 رقماً.',
  },
  max_10_tags: {
    en: 'Maximum 10 tags allowed.',
    id: 'Maksimal 10 tag diperbolehkan.',
    ru: 'Максимум 10 тегов.',
    zh: '最多允许 10 个标签。',
    ar: 'الحد الأقصى 10 وسوم.',
  },
  birth_date_invalid: {
    en: 'Please enter a valid date of birth (not in the future).',
    id: 'Masukkan tanggal lahir yang valid (bukan di masa depan).',
    ru: 'Введите корректную дату рождения.',
    zh: '请输入有效的出生日期。',
    ar: 'يرجى إدخال تاريخ ميلاد صالح.',
  },
};

export function getStrengthLabel(category: StrengthCategory, lang: Language): string {
  return STRENGTH_LABELS[category]?.[lang] ?? STRENGTH_LABELS[category]?.en ?? category;
}

export function getIssueLabel(issueKey: string, lang: Language): string {
  return ISSUE_LABELS[issueKey]?.[lang] ?? ISSUE_LABELS[issueKey]?.en ?? issueKey;
}

export function getSuggestionLabel(key: string, lang: Language): string {
  return SUGGESTION_LABELS[key]?.[lang] ?? SUGGESTION_LABELS[key]?.en ?? key;
}

export function getValidationErrorLabel(code: string, lang: Language): string {
  return VALIDATION_ERROR_LABELS[code]?.[lang] ?? VALIDATION_ERROR_LABELS[code]?.en ?? code;
}

export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
