import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { fmt, getUiCopy } from '../shared/uiCopy';
import type { Language } from '../shared/types';

const MAX_ITEM_PIN_ATTEMPTS = 5;
const ITEM_PIN_COOLDOWN_MS = 30 * 1000;

interface ItemPinPromptModalProps {
  open: boolean;
  lang: Language;
  accountName: string;
  actionLabel: string;
  expectedPin: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const ItemPinPromptModal: React.FC<ItemPinPromptModalProps> = ({
  open,
  lang,
  accountName,
  actionLabel,
  expectedPin,
  onSuccess,
  onCancel,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const t = getCopy(lang);
  const vx = getUiCopy(lang).vaultExt;

  useEffect(() => {
    if (open) {
      setPin('');
      setShowPin(false);
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  useEffect(() => {
    if (lockedUntil <= Date.now()) {
      setRemainingSeconds(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setRemainingSeconds(rem);
      if (rem === 0) {
        setLockedUntil(0);
        setAttempts(0);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const isLocked = remainingSeconds > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    if (!pin.trim()) {
      setError(vx.itemPinEmptyErr);
      return;
    }
    if (pin.trim() !== expectedPin.trim()) {
      const next = attempts + 1;
      setAttempts(next);
      if (next >= MAX_ITEM_PIN_ATTEMPTS) {
        const until = Date.now() + ITEM_PIN_COOLDOWN_MS;
        setLockedUntil(until);
        setError(vx.itemPinLockedErr);
      } else {
        setError(fmt(vx.itemPinWrongRemaining, { n: MAX_ITEM_PIN_ATTEMPTS - next }));
      }
      return;
    }
    setError('');
    setAttempts(0);
    setLockedUntil(0);
    onSuccess();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-pin-dialog-title"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#15803D]/10 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 id="item-pin-dialog-title" className="font-display text-base font-bold truncate">
                    {vx.verifyItemPinTitle}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {actionLabel} · {accountName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label={t.common.close}
                className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="item-pin-verify-input" className="block text-xs font-medium mb-1.5">
                  {vx.enterItemPinLabel}
                </label>
                <div className="relative">
                  <input
                    id="item-pin-verify-input"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    disabled={isLocked}
                    autoFocus
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 12));
                      if (error && !isLocked) setError('');
                    }}
                    placeholder="••••••"
                    className="w-full min-h-[44px] ps-3.5 pe-10 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] font-mono text-sm tracking-widest focus:outline-none focus:border-[#15803D] disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="absolute end-2 top-1.5 min-h-[32px] min-w-[32px] flex items-center justify-center text-neutral-400"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {error && (
                  <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {isLocked
                      ? fmt(vx.itemPinLockedCountdown, { n: remainingSeconds })
                      : error}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isLocked}
                  className="min-h-[40px] px-4 rounded-xl bg-[#15803D] hover:bg-[#16A34A] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
                >
                  {vx.verifyBtn}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
