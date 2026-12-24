export const CMS_STORAGE_KEY = 'pp_cms_overrides_v1';

export type CmsFieldKey =
  | 'brandName'
  | 'tagline'
  | 'copyright'
  | 'watermarkText'
  | 'heroHeadline'
  | 'heroSubtitle'
  | 'loginTitle'
  | 'loginSubtitle'
  | 'registerTitle'
  | 'registerSubtitle'
  | 'registerWarning'
  | 'securityBannerTitle'
  | 'securityBannerSubtitle'
  | 'screenshotCurtainTitle'
  | 'screenshotCurtainBody';

export type CmsOverrides = Partial<Record<CmsFieldKey, string>>;

const FIELD_LIMITS: Record<CmsFieldKey, { maxLength: number; multiline?: boolean }> = {
  brandName: { maxLength: 60 },
  tagline: { maxLength: 100 },
  copyright: { maxLength: 140 },
  watermarkText: { maxLength: 64 },
  heroHeadline: { maxLength: 140, multiline: true },
  heroSubtitle: { maxLength: 320, multiline: true },
  loginTitle: { maxLength: 80 },
  loginSubtitle: { maxLength: 220, multiline: true },
  registerTitle: { maxLength: 80 },
  registerSubtitle: { maxLength: 220, multiline: true },
  registerWarning: { maxLength: 180 },
  securityBannerTitle: { maxLength: 80 },
  securityBannerSubtitle: { maxLength: 220, multiline: true },
  screenshotCurtainTitle: { maxLength: 100 },
  screenshotCurtainBody: { maxLength: 280, multiline: true },
};

const FIELD_KEYS = Object.keys(FIELD_LIMITS) as CmsFieldKey[];

export function sanitizeCmsValue(key: CmsFieldKey, raw: unknown): string {
  const def = FIELD_LIMITS[key];
  if (!def || typeof raw !== 'string') return '';
  const cleaned = def.multiline
    ? raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : raw.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return cleaned.trim().slice(0, def.maxLength);
}

export function sanitizeCmsOverrides(input: unknown): CmsOverrides {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const result: CmsOverrides = {};
  for (const key of FIELD_KEYS) {
    const raw = (input as Record<string, unknown>)[key];
    if (typeof raw === 'string') {
      const cleaned = sanitizeCmsValue(key, raw);
      if (cleaned) {
        result[key] = cleaned;
      }
    }
  }
  return result;
}

export function resolveCmsText(
  overrides: CmsOverrides,
  key: CmsFieldKey,
  fallback: string,
): string {
  const value = overrides[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

let cachedOverrides: CmsOverrides | null = null;
let listenerBound = false;

export function clearSavedCmsCache(): void {
  cachedOverrides = null;
}

export function loadCmsOverrides(): CmsOverrides {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeCmsOverrides(JSON.parse(raw));
  } catch {
    return {};
  }
}

/**
 * Read-only accessor so any text edits previously saved in localStorage
 * under `pp_cms_overrides_v1` remain preserved without exposing any CMS UI.
 */
export function readSavedCmsText(key: CmsFieldKey, fallback: string): string {
  if (typeof window !== 'undefined' && !listenerBound) {
    listenerBound = true;
    window.addEventListener('storage', (e) => {
      if (e.key === CMS_STORAGE_KEY || e.key === null) {
        cachedOverrides = null;
      }
    });
  }
  if (cachedOverrides === null) {
    cachedOverrides = loadCmsOverrides();
  }
  return resolveCmsText(cachedOverrides, key, fallback);
}
