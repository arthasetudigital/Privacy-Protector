import type {
  DecryptedVaultItem,
  SecurityAnalysisSummary,
  SecurityItemFinding,
  StrengthCategory,
} from './types';

const COMMON_FRAGMENTS = [
  'password',
  '123456',
  'qwerty',
  'admin',
  'letmein',
  'welcome',
  'iloveyou',
  'indonesia',
  'jakarta',
  'rahasia',
  'abc123',
  'pass123',
  '000000',
  '111111',
];

export interface PasswordStrengthEvaluation {
  score: number;
  category: StrengthCategory;
  entropyBits: number;
  issues: string[];
  suggestions: string[];
}

export function evaluatePasswordStrengthLocal(
  password: string,
  accountName = '',
): PasswordStrengthEvaluation {
  if (!password) {
    return {
      score: 0,
      category: 'very_weak',
      entropyBits: 0,
      issues: ['missing_password'],
      suggestions: ['use_generator_16'],
    };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigits = /[0-9]/.test(password);
  const hasSymbols = /[^a-zA-Z0-9]/.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigits) poolSize += 10;
  if (hasSymbols) poolSize += 32;
  if (poolSize === 0) poolSize = 26;

  const uniqueChars = new Set(password).size;
  const entropyBits = Math.round(password.length * Math.log2(poolSize));

  let score = 0;
  // Length contribution (up to 40)
  if (password.length >= 20) score += 40;
  else if (password.length >= 16) score += 35;
  else if (password.length >= 12) score += 26;
  else if (password.length >= 8) score += 16;
  else score += Math.max(4, password.length * 2);

  // Character class diversity (up to 32)
  const classCount = [hasLower, hasUpper, hasDigits, hasSymbols].filter(Boolean).length;
  score += classCount * 8;

  // Uniqueness / entropy bonus (up to 28)
  const uniqueRatio = uniqueChars / password.length;
  score += Math.round(uniqueRatio * 18);
  if (entropyBits >= 80) score += 10;
  else if (entropyBits >= 60) score += 6;

  const issues: string[] = [];
  const suggestions: string[] = [];

  const lower = password.toLowerCase();
  if (COMMON_FRAGMENTS.some((frag) => lower.includes(frag))) {
    score -= 32;
    issues.push('common_pattern');
    suggestions.push('avoid_dictionary_words');
  }

  if (accountName && accountName.trim().length >= 3) {
    const cleanAcc = accountName.trim().toLowerCase().replace(/\s+/g, '');
    if (cleanAcc.length >= 3 && lower.includes(cleanAcc)) {
      score -= 20;
      issues.push('contains_account_name');
      suggestions.push('remove_account_name');
    }
  }

  if (/(.)\1{2,}/.test(password)) {
    score -= 12;
    issues.push('repeated_characters');
    suggestions.push('avoid_repeats');
  }

  if (/0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf/i.test(password)) {
    score -= 15;
    issues.push('sequential_characters');
    suggestions.push('avoid_sequences');
  }

  if (password.length < 12) {
    issues.push('short_length');
    suggestions.push('increase_length_14');
  }

  if (classCount < 3) {
    issues.push('low_diversity');
    suggestions.push('mix_char_classes');
  }

  score = Math.max(0, Math.min(100, score));

  let category: StrengthCategory;
  if (score < 25) category = 'very_weak';
  else if (score < 45) category = 'weak';
  else if (score < 70) category = 'medium';
  else if (score < 88) category = 'strong';
  else category = 'very_strong';

  if (suggestions.length === 0 && category !== 'very_strong') {
    suggestions.push('upgrade_to_20_chars');
  }

  return {
    score,
    category,
    entropyBits,
    issues,
    suggestions,
  };
}

/**
 * Runs 100% local security posture analysis across decrypted vault items.
 * Never transmits plaintext passwords over the network.
 */
export function analyzeVaultSecurityLocal(
  items: DecryptedVaultItem[],
  nowMs: number = Date.now(),
): SecurityAnalysisSummary {
  const activeItems = items.filter((item) => item.deletedAt === 0 && !item.decryptError);
  const counts: Record<StrengthCategory, number> = {
    very_weak: 0,
    weak: 0,
    medium: 0,
    strong: 0,
    very_strong: 0,
  };

  const reuseMap = new Map<string, number>();
  for (const item of activeItems) {
    const pwd = item.payload.password;
    if (pwd) {
      reuseMap.set(pwd, (reuseMap.get(pwd) ?? 0) + 1);
    }
  }

  const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
  let totalScore = 0;
  let reusedCount = 0;
  let agedCount = 0;

  const findings: SecurityItemFinding[] = activeItems.map((item) => {
    const evalRes = evaluatePasswordStrengthLocal(item.payload.password, item.accountName);
    counts[evalRes.category] += 1;

    const reuseGroupCount = item.payload.password ? reuseMap.get(item.payload.password) ?? 1 : 1;
    const isReused = reuseGroupCount > 1;
    if (isReused) reusedCount += 1;

    const ageMs = Math.max(0, nowMs - (item.passwordChangedAt || nowMs));
    const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
    const isAged = ageMs > NINETY_DAYS_MS;
    if (isAged) agedCount += 1;

    const itemIssues = [...evalRes.issues];
    const itemSuggestions = [...evalRes.suggestions];
    if (isReused) {
      itemIssues.push('reused_password');
      itemSuggestions.push('unique_password_per_account');
    }
    if (isAged) {
      itemIssues.push('aged_password');
      itemSuggestions.push('rotate_every_90_days');
    }

    let adjustedScore = evalRes.score;
    if (isReused) adjustedScore = Math.max(0, adjustedScore - 22);
    if (isAged) adjustedScore = Math.max(0, adjustedScore - 10);
    totalScore += adjustedScore;

    return {
      itemId: item.id,
      accountName: item.accountName,
      category: item.category,
      score: adjustedScore,
      strengthCategory: evalRes.category,
      isReused,
      reuseGroupCount,
      ageDays,
      isAged,
      issues: itemIssues,
      suggestions: itemSuggestions,
    };
  });

  const overallScore =
    activeItems.length === 0 ? 100 : Math.round(totalScore / activeItems.length);
  const weakOrVeryWeakCount = counts.very_weak + counts.weak;

  const recommendations: string[] = [];
  if (weakOrVeryWeakCount > 0) recommendations.push('fix_weak_passwords');
  if (reusedCount > 0) recommendations.push('eliminate_password_reuse');
  if (agedCount > 0) recommendations.push('rotate_aged_passwords');
  if (counts.medium > 0) recommendations.push('upgrade_medium_passwords');
  if (recommendations.length === 0 && activeItems.length > 0) {
    recommendations.push('vault_healthy_maintain');
  }

  return {
    overallScore,
    totalCount: activeItems.length,
    counts,
    reusedCount,
    agedCount,
    weakOrVeryWeakCount,
    findings: findings.sort((a, b) => a.score - b.score),
    recommendations,
  };
}
