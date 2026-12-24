import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getCopy } from '../shared/i18n';
import { getUiCopy } from '../shared/uiCopy';
import type { Language } from '../shared/types';

interface PWAInstallButtonProps {
  lang: Language;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = getCopy(lang);
  const pwa = getUiCopy(lang).pwa;

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-semibold transition-colors whitespace-nowrap ${
          compact ? 'min-h-[36px] px-3 text-xs' : 'min-h-[42px] px-4 text-xs sm:text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{pwa.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] font-semibold transition-colors whitespace-nowrap ${
            compact ? 'min-h-[36px] px-3 text-xs' : 'min-h-[42px] px-4 text-xs sm:text-sm'
          }`}
        >
          <Share className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
          <span>{pwa.installIosShort}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/55"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-bold">{pwa.installIosTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.common.close}
                  className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {pwa.step1Prefix}
                <strong>{pwa.step1Strong}</strong>
                {pwa.step1Suffix}
                <br />
                {pwa.step2Prefix}
                <strong>{pwa.step2Strong}</strong>
                {pwa.step2Suffix}
                <br />
                {pwa.step3Prefix}
                <strong>{pwa.step3Strong}</strong>
                {pwa.step3Suffix}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
              >
                {pwa.gotIt}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
