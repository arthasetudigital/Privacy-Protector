export const SECURITY_SHIELD_STORAGE_KEY = 'pp_security_shield_v1';

export interface SecurityShieldSettings {
  antiScreenshotCurtain: boolean;
  blurOnFocusLoss: boolean;
  blockCopyAndContextMenu: boolean;
  blockDevToolsShortcuts: boolean;
  watermarkOverlay: boolean;
  strongerWatermark: boolean;
  doubleEscPanicLock: boolean;
}

export type SecurityShieldKey = keyof SecurityShieldSettings;

export const DEFAULT_SECURITY_SHIELD_SETTINGS: SecurityShieldSettings = {
  antiScreenshotCurtain: true,
  blurOnFocusLoss: true,
  blockCopyAndContextMenu: true,
  blockDevToolsShortcuts: true,
  watermarkOverlay: true,
  strongerWatermark: false,
  doubleEscPanicLock: true,
};

export function sanitizeShieldSettings(_input?: unknown): SecurityShieldSettings {
  return { ...DEFAULT_SECURITY_SHIELD_SETTINGS };
}

export function loadSecurityShieldSettings(): SecurityShieldSettings {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(SECURITY_SHIELD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return { ...DEFAULT_SECURITY_SHIELD_SETTINGS };
}

export function countActiveShieldLayers(settings: SecurityShieldSettings): number {
  return (Object.keys(settings) as SecurityShieldKey[]).reduce(
    (sum, key) => sum + (settings[key] ? 1 : 0),
    0,
  );
}
