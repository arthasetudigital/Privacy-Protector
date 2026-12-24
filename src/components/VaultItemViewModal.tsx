import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Copy, Edit3, ExternalLink, Eye, EyeOff, Star, Trash2, X } from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { getStrengthLabel, sanitizeExternalUrl } from '../shared/labels';
import { getUiCopy } from '../shared/uiCopy';
import type { DecryptedVaultItem, Language } from '../shared/types';

interface VaultItemViewModalProps {
  item: DecryptedVaultItem | null;
  lang: Language;
  onClose: () => void;
  onCopySecret: (value: string, label: string, item?: DecryptedVaultItem) => Promise<void>;
  onEdit: (item: DecryptedVaultItem) => void;
  onDelete: (item: DecryptedVaultItem) => void;
}

export const VaultItemViewModal: React.FC<VaultItemViewModalProps> = ({
  item,
  lang,
  onClose,
  onCopySecret,
  onEdit,
  onDelete,
}) => {
  const t = getCopy(lang);
  const vx = getUiCopy(lang).vaultExt;
  const [revealPassword, setRevealPassword] = useState(false);

  useEffect(() => {
    setRevealPassword(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  const safeHref = item ? sanitizeExternalUrl(item.websiteUrl) : null;

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-view-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 shadow-2xl space-y-5"
          >
            {/* Header with X Close */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-[#1E2B24]">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] flex items-center justify-center overflow-hidden shrink-0">
                  {item.logoDataUrl ? (
                    <img
                      src={item.logoDataUrl}
                      alt={item.accountName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-base font-bold text-[#15803D] dark:text-[#4ADE80]">
                      {item.accountName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 id="vault-view-modal-title" className="font-display text-lg font-bold truncate">
                      {item.accountName}
                    </h2>
                    {item.favorite && (
                      <Star className="w-4 h-4 fill-[#15803D] text-[#15803D] dark:fill-[#4ADE80] dark:text-[#4ADE80] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {item.category} ·{' '}
                    <span className="font-mono text-[#15803D] dark:text-[#4ADE80]">
                      {item.strengthScore}% ({getStrengthLabel(item.strengthCategory, lang)})
                    </span>
                    {item.payload.itemPin?.trim() ? ` · ${vx.pinProtected}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Detail Fields */}
            <div className="space-y-3">
              {/* Password Box */}
              <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5">
                <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                  {t.vault.password}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm break-all select-none">
                    {revealPassword ? item.payload.password : '••••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRevealPassword((v) => !v)}
                      aria-label={revealPassword ? 'Hide password' : 'Show password'}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] flex items-center justify-center hover:border-[#15803D]"
                    >
                      {revealPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onCopySecret(item.payload.password, t.vault.password, item)}
                      aria-label={t.vault.copyPassword}
                      className="min-h-[34px] px-2.5 rounded-lg border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#15803D]"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>{vx.copyBtn}</span>
                    </button>
                  </div>
                </div>
              </div>

              {item.payload.username && (
                <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {t.vault.username}
                    </p>
                    <p className="text-sm font-medium truncate">{item.payload.username}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onCopySecret(item.payload.username, t.vault.username, item)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#15803D] shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>{vx.copyBtn}</span>
                  </button>
                </div>
              )}

              {item.payload.email && (
                <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {t.vault.email}
                    </p>
                    <p className="text-sm font-medium truncate">{item.payload.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onCopySecret(item.payload.email, t.vault.email, item)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#15803D] shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>{vx.copyBtn}</span>
                  </button>
                </div>
              )}

              {item.payload.phone && (
                <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {t.vault.phone}
                    </p>
                    <p className="text-sm font-medium truncate">{item.payload.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onCopySecret(item.payload.phone, t.vault.phone, item)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#15803D] shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>{vx.copyBtn}</span>
                  </button>
                </div>
              )}

              {item.websiteUrl && (
                <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {t.vault.websiteUrl}
                    </p>
                    {safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium truncate block text-[#15803D] dark:text-[#4ADE80] hover:underline"
                      >
                        {item.websiteUrl}
                      </a>
                    ) : (
                      <p className="text-sm font-medium truncate text-neutral-600 dark:text-neutral-300">
                        {item.websiteUrl}
                      </p>
                    )}
                  </div>
                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={vx.openWebsite}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] flex items-center justify-center text-[#15803D] dark:text-[#4ADE80] hover:border-[#15803D] shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}

              {item.tags.length > 0 && (
                <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5">
                  <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                    {t.vault.tags}
                  </p>
                  <p className="text-xs font-medium text-neutral-700 dark:text-neutral-200">
                    {item.tags.join(', ')}
                  </p>
                </div>
              )}

              {item.payload.notes && (
                <div className="rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] p-3.5">
                  <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                    {t.vault.notes}
                  </p>
                  <p className="text-sm whitespace-pre-wrap break-words text-neutral-700 dark:text-neutral-200">
                    {item.payload.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="pt-3 border-t border-neutral-200 dark:border-[#1E2B24] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = item;
                  onClose();
                  onDelete(target);
                }}
                className="min-h-[40px] px-3.5 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.common.delete}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = item;
                  onClose();
                  onEdit(target);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{t.common.edit}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
