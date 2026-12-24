export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 254;
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  if (!trimmed) return false;
  return /^\+?[0-9\s\-()]{8,20}$/.test(trimmed);
}

export function isValidPin6(pin: string): boolean {
  return /^[0-9]{6}$/.test(pin);
}

export function isValidWebsiteUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 512) return false;
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalized);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateRegistrationInput(input: {
  email: string;
  phone: string;
  password: string;
  pin: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!isValidEmail(input.email)) errors.email = 'invalid_email';
  if (!isValidPhone(input.phone)) errors.phone = 'invalid_phone';
  if (input.password.length < 10) errors.password = 'password_min_10';
  if (!isValidPin6(input.pin)) errors.pin = 'pin_6_digits';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function isValidBirthDate(value: string, todayIso?: string): boolean {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const year = Number(trimmed.slice(0, 4));
  const month = Number(trimmed.slice(5, 7));
  const day = Number(trimmed.slice(8, 10));
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }
  const maxIso = todayIso ?? new Date().toISOString().slice(0, 10);
  return trimmed <= maxIso;
}

export function validateExtendedRegistrationInput(input: {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  password: string;
  pin: string;
  questions: [string, string, string];
  answers: [string, string, string];
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.fullName.trim().length < 2) errors.fullName = 'name_required';
  if (!isValidEmail(input.email)) errors.email = 'invalid_email';
  if (!isValidPhone(input.phone)) errors.phone = 'invalid_phone';
  if (!isValidBirthDate(input.birthDate)) errors.birthDate = 'birth_date_invalid';
  if (input.password.length < 8) errors.password = 'password_min_8';
  if (!isValidPin6(input.pin)) errors.pin = 'pin_6_digits';
  for (let i = 0; i < 3; i += 1) {
    if (input.questions[i].trim().length < 4) errors[`question${i}`] = 'question_required';
    if (input.answers[i].trim().length < 1) errors[`answer${i}`] = 'answer_required';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validatePasswordResetIdentityInput(input: {
  fullName: string;
  birthDate: string;
  phone: string;
  answers: [string, string, string];
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.fullName.trim().length < 2) errors.fullName = 'name_required';
  if (!isValidBirthDate(input.birthDate)) errors.birthDate = 'birth_date_invalid';
  if (!isValidPhone(input.phone)) errors.phone = 'invalid_phone';
  for (let i = 0; i < 3; i += 1) {
    if (input.answers[i].trim().length < 1) errors[`answer${i}`] = 'answer_required';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateVaultItemInput(input: {
  accountName: string;
  category: string;
  accountType: string;
  websiteUrl: string;
  password: string;
  itemPin: string;
  tags: string[];
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.accountName.trim() || input.accountName.trim().length > 160) {
    errors.accountName = 'account_name_required';
  }
  if (!input.category.trim()) errors.category = 'category_required';
  if (!input.accountType.trim()) errors.accountType = 'account_type_required';
  if (!isValidWebsiteUrl(input.websiteUrl)) errors.websiteUrl = 'invalid_url';
  if (!input.password) errors.password = 'password_required';
  if (input.itemPin && !/^[0-9]{4,12}$/.test(input.itemPin)) {
    errors.itemPin = 'invalid_item_pin';
  }
  if (input.tags.length > 10) errors.tags = 'max_10_tags';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSecureNoteInput(input: {
  title: string;
  category: string;
  content: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.title.trim() || input.title.trim().length > 160) errors.title = 'note_title_required';
  if (!input.category.trim()) errors.category = 'category_required';
  if (!input.content.trim()) errors.content = 'note_content_required';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateEmergencyContactInput(input: {
  contactName: string;
  contactEmail: string;
  waitingPeriodDays: number;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.contactName.trim() || input.contactName.trim().length > 120) {
    errors.contactName = 'contact_name_required';
  }
  if (!isValidEmail(input.contactEmail)) errors.contactEmail = 'invalid_email';
  if (input.waitingPeriodDays < 1 || input.waitingPeriodDays > 30) {
    errors.waitingPeriodDays = 'waiting_days_range';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
