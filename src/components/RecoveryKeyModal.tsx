import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, KeyRound, ShieldAlert } from 'lucide-react';
import { downloadTextFile, safeCopyText } from '../lib/safeActions';
import { getUiCopy } from '../shared/uiCopy';
import type { Language } from '../shared/types';

interface RecoveryKeyModalProps {
  open: boolean;
  lang: Language;
  recoveryKey: string;
  accountEmail: string;
  onConfirmSaved: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const RecoveryKeyModal: React.FC<RecoveryKeyModalProps> = ({
  open,
  lang,
  recoveryKey,
  accountEmail,
  onConfirmSaved,
  onToast,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);
  const rm = getUiCopy(lang).recoveryModal;

  useEffect(() => {
    if (open) {
      setAcknowledged(false);
      setCopied(false);
    }
  }, [open]);

  const handleCopy = async () => {
    const ok = await safeCopyText(recoveryKey);
    if (ok) {
      setCopied(true);
      onToast('success', rm.copiedToast);
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      onToast('error', rm.copyFailedToast);
    }
  };

  const handleDownload = () => {
    const content = [
      'PRIVACY PROTECTOR — RECOVERY KEY',
      'PT Artha Digital Works',
      '--------------------------------',
      `Akun / Account : ${accountEmail}`,
      `Dibuat / Date  : ${new Date().toISOString()}`,
      '',
      `RECOVERY KEY   : ${recoveryKey}`,
      '',
      'PENTING: Simpan file ini di tempat aman (offline/flashdisk/cetak).',
      'Kunci ini digunakan untuk membuka brankas jika lupa kata sandi & PIN.',
    ].join('\n');
    downloadTextFile(`privacy-protector-recovery-key-${accountEmail.replace(/[^a-z0-9]/gi, '_')}.txt`, content);
    onToast('success', rm.downloadedToast);
  };

  return (
    <AnimatePresence>
      {open && recoveryKey && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recovery-key-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#15803D]/12 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 id="recovery-key-modal-title" className="font-display text-lg font-bold">
                  {rm.title}
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                  {rm.subtitle}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{rm.warning}</span>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-4">
              <p className="font-mono text-sm sm:text-base font-semibold tracking-wider text-center break-all text-[#15803D] dark:text-[#4ADE80]">
                {recoveryKey}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex-1 min-h-[42px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                ) : (
                  <Copy className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                )}
                <span>{copied ? rm.copied : rm.copyKey}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 min-h-[42px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                <span>{rm.downloadTxt}</span>
              </button>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-neutral-700 dark:text-neutral-200 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 rounded border-neutral-300 accent-[#15803D]"
              />
              <span>{rm.acknowledge}</span>
            </label>

            <button
              type="button"
              disabled={!acknowledged}
              onClick={onConfirmSaved}
              className="w-full min-h-[44px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-45 text-white text-sm font-semibold transition-colors"
            >
              {rm.continueToVault}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
