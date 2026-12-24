export type Language = 'en' | 'id' | 'ru' | 'zh' | 'ar';
export type ThemeMode = 'light' | 'dark';

export const VAULT_CATEGORIES = [
  'Banking',
  'E-Wallet',
  'Marketplace',
  'Social Media',
  'Email',
  'Gaming',
  'Website',
  'Hosting & Server',
  'Cryptocurrency',
  'Work & Business',
  'Government',
  'Other',
] as const;

export type VaultCategoryName = (typeof VAULT_CATEGORIES)[number];

export const ACCOUNT_TYPES = [
  'Login Account',
  'Email Account',
  'Banking Account',
  'Wi-Fi Password',
  'Server Access',
  'API Key',
  'Recovery Code',
  'Software License',
  'Secure Notes',
  'Custom Information',
] as const;

export type VaultAccountType = (typeof ACCOUNT_TYPES)[number];

export type StrengthCategory =
  | 'very_weak'
  | 'weak'
  | 'medium'
  | 'strong'
  | 'very_strong';

export interface CustomField {
  id: string;
  label: string;
  value: string;
  isSecret: boolean;
}

export interface DecryptedVaultPayload {
  username: string;
  email: string;
  phone: string;
  password: string;
  itemPin: string;
  notes: string;
  customFields: CustomField[];
}

export interface VaultItemRecord {
  id: string;
  uid: string;
  accountName: string;
  category: string;
  accountType: string;
  websiteUrl: string;
  favorite: boolean;
  folder: string;
  tags: string[];
  logoDataUrl: string;
  encryptedPayload: string;
  iv: string;
  strengthCategory: StrengthCategory;
  strengthScore: number;
  passwordFingerprint: string;
  passwordChangedAt: number;
  lastUsedAt: number;
  deletedAt: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DecryptedVaultItem {
  id: string;
  uid: string;
  accountName: string;
  category: string;
  accountType: string;
  websiteUrl: string;
  favorite: boolean;
  folder: string;
  tags: string[];
  logoDataUrl: string;
  strengthCategory: StrengthCategory;
  strengthScore: number;
  passwordFingerprint: string;
  passwordChangedAt: number;
  lastUsedAt: number;
  deletedAt: number;
  payload: DecryptedVaultPayload;
  decryptError?: boolean;
}

export interface VaultCategoryRecord {
  id: string;
  uid: string;
  name: string;
  icon: string;
  isSystem: boolean;
}

export interface SecureNoteRecord {
  id: string;
  uid: string;
  title: string;
  category: string;
  encryptedContent: string;
  iv: string;
  hasAttachment: boolean;
  attachmentName: string;
  requireReauth: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DecryptedSecureNotePayload {
  content: string;
  attachmentDataUrl?: string;
}

export interface DecryptedSecureNote {
  id: string;
  uid: string;
  title: string;
  category: string;
  hasAttachment: boolean;
  attachmentName: string;
  requireReauth: boolean;
  content: string;
  attachmentDataUrl?: string;
  decryptError?: boolean;
}

export interface PasswordHistoryRecord {
  id: string;
  uid: string;
  vaultItemId: string;
  accountName: string;
  version: number;
  encryptedPassword: string;
  iv: string;
  changedAt: number;
}

export interface DeviceSessionRecord {
  id: string;
  uid: string;
  deviceName: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  trusted: boolean;
  status: 'active' | 'revoked';
  lastActiveAt: number;
}

export type ActivityAction =
  | 'login'
  | 'logout'
  | 'add_item'
  | 'edit_item'
  | 'delete_item'
  | 'restore_item'
  | 'pin_change'
  | 'password_change'
  | 'backup'
  | 'device_login'
  | 'device_revoked'
  | 'settings_change'
  | 'emergency_change';

export interface ActivityLogRecord {
  id: string;
  uid: string;
  action: ActivityAction;
  targetLabel: string;
  deviceName: string;
  createdAtMs: number;
}

export interface BackupRecord {
  id: string;
  uid: string;
  backupType: 'manual' | 'scheduled';
  scheduleCadence: 'off' | 'daily' | 'weekly' | 'monthly';
  itemCount: number;
  noteCount: number;
  checksum: string;
  createdAtMs: number;
}

export interface EmergencyContactRecord {
  id: string;
  uid: string;
  contactName: string;
  contactEmail: string;
  waitingPeriodDays: number;
  status: 'invited' | 'accepted' | 'access_requested' | 'approved' | 'cancelled';
  accessLevel: 'read' | 'takeover';
  requestedAt: number;
  unlocksAt: number;
}

export interface SecurityQuestionRecord {
  question: string;
  answerHash: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  birthDate?: string;
  photoDataUrl: string;
  language: Language;
  theme: ThemeMode;
  autoLockMinutes: number;
  clipboardClearSeconds: number;
  notifyNewLogin: boolean;
  notifySecurityAlerts: boolean;
  notifyBackupReminder: boolean;
}

export interface UserSecurity {
  uid: string;
  kdfAlgorithm: 'argon2id';
  kdfSalt: string;
  kdfMemory: number;
  kdfIterations: number;
  kdfParallelism: number;
  wrappedDekCiphertext: string;
  wrappedDekIv: string;
  recoveryWrappedDekCiphertext: string;
  recoveryWrappedDekIv: string;
  recoveryKeyHint: string;
  recoveryKeyHash: string;
  pinEnabled: boolean;
  pinSalt: string;
  pinFailedAttempts: number;
  pinLockedUntil: number;
}

export interface SecurityItemFinding {
  itemId: string;
  accountName: string;
  category: string;
  score: number;
  strengthCategory: StrengthCategory;
  isReused: boolean;
  reuseGroupCount: number;
  ageDays: number;
  isAged: boolean;
  issues: string[];
  suggestions: string[];
}

export interface SecurityAnalysisSummary {
  overallScore: number;
  totalCount: number;
  counts: Record<StrengthCategory, number>;
  reusedCount: number;
  agedCount: number;
  weakOrVeryWeakCount: number;
  findings: SecurityItemFinding[];
  recommendations: string[];
}
