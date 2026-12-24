import type { Language } from './types';
import { UI_COPY_APP, type AppUiCopy } from './uiCopyApp';
import { UI_COPY_AUTH, type AuthUiCopy } from './uiCopyAuth';

export type UiCopy = AuthUiCopy & AppUiCopy;

export const LOCALE_BY_LANG: Record<Language, string> = {
  id: 'id-ID',
  en: 'en-US',
  ru: 'ru-RU',
  zh: 'zh-CN',
  ar: 'ar-SA',
};

export function getUiCopy(lang: Language): UiCopy {
  return {
    ...(UI_COPY_AUTH[lang] ?? UI_COPY_AUTH.id),
    ...(UI_COPY_APP[lang] ?? UI_COPY_APP.id),
  };
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : `{${key}}`,
  );
}
