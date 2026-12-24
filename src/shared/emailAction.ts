export type EmailActionMode = 'resetPassword' | 'verifyEmail' | 'recoverEmail';

export type ParsedEmailAction =
  | {
      kind: 'action';
      mode: EmailActionMode;
      oobCode: string;
      lang?: string;
    }
  | {
      kind: 'return';
      outcome: 'reset-done' | 'verify-done';
    }
  | {
      kind: 'none';
    };

export function parseEmailActionFromUrl(pathname: string, search: string): ParsedEmailAction {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawMode = params.get('mode')?.trim() ?? '';
  const oobCode = params.get('oobCode')?.trim() ?? '';
  const lang = params.get('lang')?.trim() || undefined;

  if (
    oobCode &&
    (rawMode === 'resetPassword' || rawMode === 'verifyEmail' || rawMode === 'recoverEmail')
  ) {
    return {
      kind: 'action',
      mode: rawMode,
      oobCode,
      lang,
    };
  }

  const normalizedPath = pathname.toLowerCase().replace(/\/+$/, '');
  if (normalizedPath.endsWith('/pt-artha-digital-works/reset-berhasil')) {
    return { kind: 'return', outcome: 'reset-done' };
  }
  if (normalizedPath.endsWith('/pt-artha-digital-works/verifikasi-berhasil')) {
    return { kind: 'return', outcome: 'verify-done' };
  }

  return { kind: 'none' };
}

/**
 * Extracts a Firebase password reset action code (`oobCode`) from either a
 * plain pasted code or a full action URL copied from the reset email.
 */
export function extractResetCodeFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const tryExtractFromSearch = (search: string): string => {
    const cleaned = search.startsWith('?') ? search.slice(1) : search;
    const params = new URLSearchParams(cleaned);
    const code = params.get('oobCode')?.trim() ?? '';
    return code.length >= 6 && /^[A-Za-z0-9_-]+$/.test(code) ? code : '';
  };

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const direct = tryExtractFromSearch(url.search);
      if (direct) return direct;
      const nestedLink = url.searchParams.get('link') || url.searchParams.get('continueUrl');
      if (nestedLink) {
        const nestedUrl = new URL(nestedLink);
        const nestedCode = tryExtractFromSearch(nestedUrl.search);
        if (nestedCode) return nestedCode;
      }
      return '';
    } catch {
      return '';
    }
  }

  if (trimmed.includes('oobCode=')) {
    const queryPart = trimmed.includes('?') ? trimmed.slice(trimmed.indexOf('?') + 1) : trimmed;
    const fromQuery = tryExtractFromSearch(queryPart);
    if (fromQuery) return fromQuery;
  }

  return trimmed.length >= 6 && /^[A-Za-z0-9_-]+$/.test(trimmed) ? trimmed : '';
}
