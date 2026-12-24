import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CameraOff, EyeOff, Lock, ShieldAlert, X } from 'lucide-react';
import { readSavedCmsText } from '../lib/cmsStore';
import { safeCopyText } from '../lib/safeActions';
import type { SecurityShieldSettings } from '../lib/securityShieldStore';
import { getCopy } from '../shared/i18n';
import type { Language } from '../shared/types';

interface CopyProtectionGuardProps {
  vaultUnlocked?: boolean;
  lang: Language;
  settings: SecurityShieldSettings;
  manualCurtain?: boolean;
  onDismissManualCurtain?: () => void;
  testCurtainSignal?: number;
  onPanicLock?: () => void;
}

type WarningMode = 'copy' | 'code' | 'screenshot';

export const CopyProtectionGuard: React.FC<CopyProtectionGuardProps> = ({
  vaultUnlocked = false,
  lang,
  settings,
  manualCurtain = false,
  onDismissManualCurtain,
  testCurtainSignal = 0,
  onPanicLock,
}) => {
  const t = getCopy(lang);

  const [bannerVisible, setBannerVisible] = useState(false);
  const [warningMode, setWarningMode] = useState<WarningMode>('copy');
  const [triggerCount, setTriggerCount] = useState(0);
  const [screenshotShield, setScreenshotShield] = useState(false);
  const [privacyVeil, setPrivacyVeil] = useState(false);
  const timerRef = useRef<number | null>(null);
  const lastEscRef = useRef<number>(0);

  const brandName = readSavedCmsText('brandName', t.brandName);
  const copyrightText = readSavedCmsText('copyright', t.copyright);

  const showWarning = useCallback((mode: WarningMode = 'copy') => {
    setWarningMode(mode);
    setBannerVisible(true);
    setTriggerCount((c) => c + 1);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setBannerVisible(false);
    }, 3600);
  }, []);

  const triggerScreenshotShield = useCallback(() => {
    void safeCopyText('');
    setScreenshotShield(true);
    showWarning('screenshot');
  }, [showWarning]);

  useEffect(() => {
    if (testCurtainSignal > 0) {
      triggerScreenshotShield();
    }
  }, [testCurtainSignal, triggerScreenshotShield]);

  useEffect(() => {
    const isEditableField = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (!settings.blockCopyAndContextMenu || isEditableField(e.target)) return;
      e.preventDefault();
      if (e.clipboardData) {
        e.clipboardData.setData('text/plain', '');
      }
      showWarning('copy');
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (!settings.blockCopyAndContextMenu || isEditableField(e.target)) return;
      e.preventDefault();
      showWarning('code');
    };

    const handleDragStart = (e: DragEvent) => {
      if (!settings.blockCopyAndContextMenu || isEditableField(e.target)) return;
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (typeof e.key !== 'string') return;
      const key = e.key.toLowerCase();
      const code = typeof e.code === 'string' ? e.code.toLowerCase() : '';
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      // Double-Esc Panic Lock inside unlocked vault
      if (key === 'escape' && vaultUnlocked && settings.doubleEscPanicLock && onPanicLock) {
        const now = Date.now();
        if (now - lastEscRef.current < 450) {
          lastEscRef.current = 0;
          onPanicLock();
          return;
        }
        lastEscRef.current = now;
      }

      // Screenshot / Screen capture / Print detection
      if (
        settings.antiScreenshotCurtain &&
        (key === 'printscreen' ||
          code === 'printscreen' ||
          (e.metaKey && e.shiftKey && ['3', '4', '5', '6', 's'].includes(key)) ||
          (e.ctrlKey && e.shiftKey && key === 's'))
      ) {
        e.preventDefault();
        triggerScreenshotShield();
        return;
      }

      if (settings.antiScreenshotCurtain && isCtrlOrMeta && key === 'p') {
        e.preventDefault();
        triggerScreenshotShield();
        return;
      }

      // View-source / Save HTML-CSS / DevTools shortcuts
      if (
        settings.blockDevToolsShortcuts &&
        (key === 'f12' ||
          (isCtrlOrMeta && (key === 'u' || key === 's')) ||
          (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
          (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key)))
      ) {
        e.preventDefault();
        showWarning('code');
        return;
      }

      // Select all / copy / cut outside form inputs
      if (settings.blockCopyAndContextMenu && isCtrlOrMeta && (key === 'c' || key === 'x' || key === 'a')) {
        if (isEditableField(e.target)) return;
        e.preventDefault();
        showWarning('copy');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!settings.antiScreenshotCurtain || typeof e.key !== 'string') return;
      if (e.key.toLowerCase() === 'printscreen' || (e.code || '').toLowerCase() === 'printscreen') {
        triggerScreenshotShield();
      }
    };

    const handleSelectStart = (e: Event) => {
      if (!settings.blockCopyAndContextMenu || isEditableField(e.target)) return;
      e.preventDefault();
    };

    const handleBeforePrint = () => {
      if (settings.antiScreenshotCurtain) {
        triggerScreenshotShield();
      }
    };

    const handleVisibilityChange = () => {
      if (!vaultUnlocked || !settings.blurOnFocusLoss) {
        setPrivacyVeil(false);
        return;
      }
      setPrivacyVeil(document.visibilityState === 'hidden');
    };

    const handleWindowBlur = () => {
      if (vaultUnlocked && settings.blurOnFocusLoss) {
        setPrivacyVeil(true);
      }
    };

    const handleWindowFocus = () => {
      if (document.visibilityState === 'visible') {
        setPrivacyVeil(false);
      }
    };

    const handlePageHide = () => {
      if (vaultUnlocked && settings.blurOnFocusLoss) {
        setPrivacyVeil(true);
      }
    };

    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keyup', handleKeyUp, true);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeprint', handleBeforePrint);

    return () => {
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('keyup', handleKeyUp, true);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeprint', handleBeforePrint);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [showWarning, triggerScreenshotShield, vaultUnlocked, settings, onPanicLock]);

  const titleText =
    warningMode === 'screenshot'
      ? t.shield.screenshotTitle
      : warningMode === 'code'
        ? t.shield.codeTitle
        : readSavedCmsText('securityBannerTitle', t.shield.copyTitle);

  const subtitleText =
    warningMode === 'screenshot'
      ? t.shield.screenshotSubtitle
      : warningMode === 'code'
        ? t.shield.codeSubtitle
        : readSavedCmsText('securityBannerSubtitle', t.shield.copySubtitle);

  const curtainTitle = readSavedCmsText('screenshotCurtainTitle', t.shield.curtainTitle);
  const curtainBody = readSavedCmsText('screenshotCurtainBody', t.shield.curtainBody);

  return (
    <>
      {/* Floating red warning banner */}
      <div
        aria-live="assertive"
        className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-md pointer-events-none"
      >
        <AnimatePresence mode="wait">
          {bannerVisible && (
            <motion.div
              key={triggerCount}
              role="alert"
              data-testid="copy-warning-banner"
              initial={{ opacity: 0, y: -22, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-red-600 text-white border border-red-400/50 px-4 py-3.5 shadow-2xl shadow-red-900/35"
            >
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                {warningMode === 'screenshot' ? (
                  <CameraOff className="w-5 h-5 text-white" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-white" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm sm:text-[15px] font-bold leading-snug">
                  {titleText}
                </p>
                <p className="text-xs text-red-50 mt-0.5 leading-relaxed">{subtitleText}</p>
              </div>
              <button
                type="button"
                onClick={() => setBannerVisible(false)}
                aria-label={t.common.close}
                className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Passive Privacy Blur Veil when tab/window loses focus while vault is unlocked */}
      <AnimatePresence>
        {privacyVeil && !screenshotShield && !manualCurtain && (
          <motion.div
            key="privacy-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            aria-hidden="true"
            data-testid="privacy-blur-veil"
            className="fixed inset-0 z-[130] bg-[#0E1411]/[0.97] pointer-events-none flex items-center justify-center p-6"
          >
            <div className="text-center text-white/90 space-y-2">
              <CameraOff className="w-10 h-10 mx-auto text-[#4ADE80]" />
              <p className="font-display text-base font-bold">{t.shield.veilTitle}</p>
              <p className="text-xs text-neutral-300">{t.shield.veilSubtitle}</p>
              <p className="text-[11px] text-neutral-500 pt-1">{brandName}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manual Privacy Curtain */}
      <AnimatePresence>
        {manualCurtain && !screenshotShield && (
          <motion.div
            key="manual-privacy-curtain"
            role="dialog"
            aria-modal="true"
            data-testid="manual-privacy-curtain"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[148] bg-[#0A0F0C]/[0.98] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl border border-emerald-500/35 bg-[#151D19] text-white p-6 sm:p-8 text-center space-y-4 shadow-2xl"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center">
                <EyeOff className="w-7 h-7 text-[#4ADE80]" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#4ADE80]">
                {t.shield.manualCurtainTitle}
              </h2>
              <p className="text-sm text-neutral-200 leading-relaxed">
                {t.shield.manualCurtainBody}
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={onDismissManualCurtain}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
                >
                  {t.shield.curtainReturn}
                </button>
                {vaultUnlocked && onPanicLock && (
                  <button
                    type="button"
                    onClick={() => {
                      onDismissManualCurtain?.();
                      onPanicLock();
                    }}
                    className="min-h-[44px] px-4 rounded-xl border border-red-500/40 text-red-300 hover:bg-red-950/40 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{t.common.lockVault}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Full-Screen Screenshot Warning Curtain */}
      <AnimatePresence>
        {screenshotShield && (
          <motion.div
            key="screenshot-shield"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="screenshot-shield-title"
            data-testid="screenshot-shield-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-[#0A0F0C]/[0.97] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl border border-red-500/45 bg-[#151D19] text-white p-6 sm:p-8 text-center space-y-4 shadow-2xl"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center">
                <CameraOff className="w-7 h-7 text-red-400" />
              </div>
              <h2 id="screenshot-shield-title" className="font-display text-xl font-bold text-red-400">
                {curtainTitle}
              </h2>
              <p className="text-sm text-neutral-200 leading-relaxed">{curtainBody}</p>
              <p className="text-xs text-neutral-400">
                {brandName}
                <br />
                {copyrightText}
              </p>
              <button
                type="button"
                onClick={() => setScreenshotShield(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
              >
                {t.shield.curtainReturn}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
