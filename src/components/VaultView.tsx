import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  User as UserIcon,
  KeyRound,
  X,
} from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { fmt, getUiCopy } from '../shared/uiCopy';
import type {
  DecryptedVaultItem,
  Language,
  VaultCategoryRecord,
} from '../shared/types';
import { ItemPinPromptModal } from './ItemPinPromptModal';
import { VaultItemViewModal } from './VaultItemViewModal';

interface VaultViewProps {
  lang: Language;
  items: DecryptedVaultItem[];
  categories: VaultCategoryRecord[];
  onAddNew: () => void;
  onEditItem: (item: DecryptedVaultItem) => void;
  onToggleFavorite: (item: DecryptedVaultItem) => Promise<void>;
  onMoveToTrash: (item: DecryptedVaultItem) => Promise<void>;
  onRestoreItem: (item: DecryptedVaultItem) => Promise<void>;
  onPermanentDelete: (item: DecryptedVaultItem) => Promise<void>;
  onCopySecret: (value: string, label: string, item?: DecryptedVaultItem) => Promise<void>;
}

interface PendingPinAction {
  item: DecryptedVaultItem;
  actionLabel: string;
  run: () => void | Promise<void>;
}

export const VaultView: React.FC<VaultViewProps> = ({
  lang,
  items,
  categories,
  onAddNew,
  onEditItem,
  onToggleFavorite,
  onMoveToTrash,
  onRestoreItem,
  onPermanentDelete,
  onCopySecret,
}) => {
  const t = getCopy(lang);
  const vx = getUiCopy(lang).vaultExt;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'recent' | 'strength'>('name');

  const [viewingItem, setViewingItem] = useState<DecryptedVaultItem | null>(null);
  const [pendingPinAction, setPendingPinAction] = useState<PendingPinAction | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    item: DecryptedVaultItem;
    permanent: boolean;
  } | null>(null);
  const [deletePinInput, setDeletePinInput] = useState('');
  const [deletePinError, setDeletePinError] = useState('');
  const [showDeletePin, setShowDeletePin] = useState(false);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteTarget]);

  const categoryOptions = useMemo(() => {
    const names = categories.map((c) => c.name);
    items.forEach((i) => {
      if (i.category && !names.includes(i.category)) names.push(i.category);
    });
    return names;
  }, [categories, items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => (showTrash ? item.deletedAt > 0 : item.deletedAt === 0))
      .filter((item) => (favoritesOnly ? item.favorite : true))
      .filter((item) => (categoryFilter === 'all' ? true : item.category === categoryFilter))
      .filter((item) => {
        if (!q) return true;
        return (
          item.accountName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.payload.username.toLowerCase().includes(q) ||
          item.payload.email.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'recent') return b.lastUsedAt - a.lastUsedAt;
        if (sortBy === 'strength') return a.strengthScore - b.strengthScore;
        return a.accountName.localeCompare(b.accountName);
      });
  }, [items, showTrash, favoritesOnly, categoryFilter, search, sortBy]);

  const runWithItemPin = (
    item: DecryptedVaultItem,
    actionLabel: string,
    action: () => void | Promise<void>,
  ) => {
    const itemPin = item.payload.itemPin?.trim() ?? '';
    if (itemPin) {
      setPendingPinAction({ item, actionLabel, run: action });
    } else {
      void action();
    }
  };

  const openDeleteConfirmation = (item: DecryptedVaultItem, permanent: boolean) => {
    setDeleteTarget({ item, permanent });
    setDeletePinInput('');
    setDeletePinError('');
    setShowDeletePin(false);
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    const expectedPin = deleteTarget.item.payload.itemPin?.trim() ?? '';
    if (expectedPin) {
      if (!deletePinInput.trim()) {
        setDeletePinError(vx.enterPinToDelete);
        return;
      }
      if (deletePinInput.trim() !== expectedPin) {
        setDeletePinError(vx.pinMismatchDelete);
        return;
      }
    }
    const target = deleteTarget;
    setDeleteTarget(null);
    if (viewingItem?.id === target.item.id) {
      setViewingItem(null);
    }
    if (target.permanent) {
      await onPermanentDelete(target.item);
    } else {
      await onMoveToTrash(target.item);
    }
  };

  const trashCount = items.filter((i) => i.deletedAt > 0).length;

  return (
    <div className="space-y-4">
      {/* Top Bar: Active / Trash toggle + Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19]">
          <button
            type="button"
            onClick={() => setShowTrash(false)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
              !showTrash
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:bg-[#F0F7F2] dark:hover:bg-[#1A241E]'
            }`}
          >
            {t.vault.activeItems}
          </button>
          <button
            type="button"
            onClick={() => setShowTrash(true)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
              showTrash
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:bg-[#F0F7F2] dark:hover:bg-[#1A241E]'
            }`}
          >
            {t.vault.trash} ({trashCount})
          </button>
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{t.vault.addItem}</span>
        </button>
      </div>

      {/* Unified Search & Compact Filter Bar */}
      <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-3 shadow-xs space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.vault.searchPlaceholder}
            aria-label={t.vault.searchPlaceholder}
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-sm focus:outline-none focus:border-[#15803D] transition-colors"
          />
        </div>

        {/* Single Combined Toolbar Below Search */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t.vault.category}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="flex-1 min-w-[130px] min-h-[38px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-xs font-medium focus:outline-none focus:border-[#15803D]"
          >
            <option value="all">{t.vault.allCategories}</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort vault items"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'recent' | 'strength')}
            className="flex-1 min-w-[130px] min-h-[38px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-xs font-medium focus:outline-none focus:border-[#15803D]"
          >
            <option value="name">{t.vault.sortByName}</option>
            <option value="recent">{t.vault.sortByRecent}</option>
            <option value="strength">{t.vault.sortByStrength}</option>
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              favoritesOnly
                ? 'border-[#15803D] bg-[#15803D]/10 text-[#15803D] dark:text-[#4ADE80]'
                : 'border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] hover:border-[#15803D]'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-[#15803D] dark:fill-[#4ADE80]' : ''}`}
            />
            <span>{t.vault.favoritesOnly}</span>
          </button>
        </div>
      </div>

      {/* Vault List — Title Only, Clean & Aligned Actions */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-10 text-center space-y-3 shadow-xs">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {showTrash ? vx.trashEmpty : t.dashboard.noItemsYet}
          </p>
          {!showTrash && (
            <button
              type="button"
              onClick={onAddNew}
              className="min-h-[40px] px-4 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-semibold transition-colors"
            >
              {t.vault.addItem}
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] divide-y divide-neutral-100 dark:divide-[#1E2B24] shadow-xs overflow-hidden">
          {filtered.map((item) => {
            const hasPin = Boolean(item.payload.itemPin?.trim());
            const userIdentifier = item.payload.username || item.payload.email || item.payload.phone;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7FBF8] dark:hover:bg-[#18221C] transition-colors"
              >
                {/* Logo + Title ONLY */}
                <button
                  type="button"
                  onClick={() => {
                    if (showTrash) return;
                    runWithItemPin(item, vx.actionView, () => {
                      setViewingItem(item);
                    });
                  }}
                  className="flex items-center gap-3 min-w-0 text-left group"
                >
                  <div className="w-10 h-10 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] flex items-center justify-center overflow-hidden shrink-0">
                    {item.logoDataUrl ? (
                      <img src={item.logoDataUrl} alt={item.accountName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-display text-sm font-bold text-[#15803D] dark:text-[#4ADE80]">
                        {item.accountName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="font-display text-sm sm:text-[15px] font-bold truncate group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors">
                      {item.accountName}
                    </h3>
                    {hasPin && (
                      <Lock
                        aria-label={vx.pinProtected}
                        className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80] shrink-0"
                      />
                    )}
                  </div>
                </button>

                {/* Uniform Aligned Action Buttons */}
                <div className="flex items-center justify-end gap-1.5 shrink-0 flex-wrap">
                  {!showTrash ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          runWithItemPin(item, vx.actionView, () => {
                            setViewingItem(item);
                          })
                        }
                        aria-label={`${vx.actionView} ${item.accountName}`}
                        title={vx.viewDetailsTitle}
                        className="min-h-[36px] px-2.5 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] hover:border-[#15803D] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        <span className="hidden md:inline">{vx.btnView}</span>
                      </button>

                      <button
                        type="button"
                        disabled={!userIdentifier}
                        onClick={() =>
                          runWithItemPin(item, vx.actionCopyUser, () =>
                            onCopySecret(userIdentifier, t.vault.username, item),
                          )
                        }
                        aria-label={`${t.vault.copyUsername} ${item.accountName}`}
                        title={vx.actionCopyUser}
                        className="min-h-[36px] px-2.5 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] hover:border-[#15803D] disabled:opacity-40 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                      >
                        <UserIcon className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">{vx.btnUser}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runWithItemPin(item, vx.actionCopyPass, () =>
                            onCopySecret(item.payload.password, t.vault.password, item),
                          )
                        }
                        aria-label={`${t.vault.copyPassword} ${item.accountName}`}
                        title={vx.copyPasswordTitle}
                        className="min-h-[36px] px-2.5 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] hover:border-[#15803D] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        <span className="hidden md:inline">{vx.btnPass}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runWithItemPin(item, vx.actionFavorite, () =>
                            onToggleFavorite(item),
                          )
                        }
                        aria-label={`${vx.actionFavorite} ${item.accountName}`}
                        title={vx.actionFavorite}
                        className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] flex items-center justify-center hover:border-[#15803D] transition-colors"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            item.favorite
                              ? 'fill-[#15803D] text-[#15803D] dark:fill-[#4ADE80] dark:text-[#4ADE80]'
                              : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runWithItemPin(item, t.common.edit, () =>
                            onEditItem(item),
                          )
                        }
                        aria-label={`${t.common.edit} ${item.accountName}`}
                        title={t.common.edit}
                        className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] flex items-center justify-center hover:border-[#15803D] transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openDeleteConfirmation(item, false)}
                        aria-label={`${vx.deleteTitle} ${item.accountName}`}
                        title={vx.deleteTitle}
                        className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] flex items-center justify-center text-red-600 dark:text-red-400 hover:border-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onRestoreItem(item)}
                        className="min-h-[36px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#111814] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#15803D] transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        <span>{t.vault.restore}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteConfirmation(item, true)}
                        className="min-h-[36px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.vault.deletePermanent}</span>
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Floating View Details Modal */}
      <VaultItemViewModal
        item={viewingItem}
        lang={lang}
        onClose={() => setViewingItem(null)}
        onCopySecret={onCopySecret}
        onEdit={onEditItem}
        onDelete={(target) => openDeleteConfirmation(target, false)}
      />

      {/* PIN Prompt for View / Copy / Favorite / Edit */}
      <ItemPinPromptModal
        open={Boolean(pendingPinAction)}
        lang={lang}
        accountName={pendingPinAction?.item.accountName ?? ''}
        actionLabel={pendingPinAction?.actionLabel ?? ''}
        expectedPin={pendingPinAction?.item.payload.itemPin ?? ''}
        onCancel={() => setPendingPinAction(null)}
        onSuccess={() => {
          const action = pendingPinAction;
          setPendingPinAction(null);
          if (action) void action.run();
        }}
      />

      {/* Delete Confirmation Modal (with required Item PIN if set) */}
      <AnimatePresence>
        {deleteTarget && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vault-delete-dialog-title"
            onClick={() => setDeleteTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="vault-delete-dialog-title"
                  className="font-display text-lg font-bold text-[#0E1411] dark:text-[#F4F7F5]"
                >
                  {deleteTarget.permanent
                    ? t.vault.deletePermanent
                    : vx.confirmDeleteTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  aria-label={t.common.close}
                  className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {deleteTarget.permanent
                  ? fmt(vx.confirmPermanentDesc, { name: deleteTarget.item.accountName })
                  : fmt(vx.confirmTrashDesc, { name: deleteTarget.item.accountName })}
              </p>

              <form onSubmit={handleConfirmDelete} className="mt-5 space-y-4">
                {Boolean(deleteTarget.item.payload.itemPin?.trim()) && (
                  <div>
                    <label htmlFor="delete-item-pin" className="block text-xs font-medium mb-1.5">
                      {vx.pinRequiredToDelete}
                    </label>
                    <div className="relative">
                      <input
                        id="delete-item-pin"
                        type={showDeletePin ? 'text' : 'password'}
                        inputMode="numeric"
                        autoFocus
                        value={deletePinInput}
                        onChange={(e) => {
                          setDeletePinInput(e.target.value.replace(/\D/g, '').slice(0, 12));
                          if (deletePinError) setDeletePinError('');
                        }}
                        placeholder="••••••"
                        className="w-full min-h-[42px] pl-3.5 pr-10 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] font-mono text-sm tracking-widest focus:outline-none focus:border-red-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDeletePin((v) => !v)}
                        aria-label={showDeletePin ? 'Hide PIN' : 'Show PIN'}
                        className="absolute right-2 top-1 min-h-[32px] min-w-[32px] flex items-center justify-center text-neutral-400"
                      >
                        {showDeletePin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {deletePinError && (
                      <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                        {deletePinError}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
                  >
                    {t.common.delete}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
