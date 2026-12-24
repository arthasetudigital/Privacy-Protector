import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, ImagePlus, Plus, RefreshCw, Star, Trash2, X } from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { getStrengthLabel, getValidationErrorLabel } from '../shared/labels';
import { generateSecurePassword } from '../shared/passwordGenerator';
import { evaluatePasswordStrengthLocal } from '../shared/securityAnalyzer';
import { getUiCopy } from '../shared/uiCopy';
import type {
  CustomField,
  DecryptedVaultItem,
  Language,
  VaultCategoryRecord,
} from '../shared/types';
import { validateVaultItemInput } from '../shared/validation';

export interface VaultItemFormValues {
  accountName: string;
  category: string;
  accountType: string;
  email: string;
  phone: string;
  username: string;
  password: string;
  websiteUrl: string;
  itemPin: string;
  notes: string;
  folder: string;
  tagsText: string;
  favorite: boolean;
  logoDataUrl: string;
  customFields: CustomField[];
}

interface VaultItemModalProps {
  open: boolean;
  lang: Language;
  initialItem: DecryptedVaultItem | null;
  prefilledPassword?: string;
  categories: VaultCategoryRecord[];
  onCreateCategory: (name: string) => VaultCategoryRecord;
  onDeleteCategory: (categoryId: string) => VaultCategoryRecord[];
  onClose: () => void;
  onSave: (values: VaultItemFormValues, existingId?: string) => Promise<void>;
}

async function resizeLogoCompact(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas unavailable');
  }

  const scale = Math.min(size / bitmap.width, size / bitmap.height);
  const drawW = bitmap.width * scale;
  const drawH = bitmap.height * scale;
  const dx = (size - drawW) / 2;
  const dy = (size - drawH) / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(bitmap, dx, dy, drawW, drawH);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.82);
}

export const VaultItemModal: React.FC<VaultItemModalProps> = ({
  open,
  lang,
  initialItem,
  prefilledPassword = '',
  categories,
  onCreateCategory,
  onDeleteCategory,
  onClose,
  onSave,
}) => {
  const t = getCopy(lang);
  const vx = getUiCopy(lang).vaultExt;
  const [accountName, setAccountName] = useState('');
  const [category, setCategory] = useState<string>('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [itemPin, setItemPin] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialItem) {
      setAccountName(initialItem.accountName);
      setCategory(initialItem.category || categories[0]?.name || 'Other');
      setEmail(initialItem.payload.email);
      setPhone(initialItem.payload.phone);
      setUsername(initialItem.payload.username);
      setPassword(initialItem.payload.password);
      setWebsiteUrl(initialItem.websiteUrl);
      setItemPin(initialItem.payload.itemPin);
      setNotes(initialItem.payload.notes);
      setTagsText(initialItem.tags.join(', '));
      setFavorite(initialItem.favorite);
      setLogoDataUrl(initialItem.logoDataUrl);
    } else {
      setAccountName('');
      setCategory(categories[0]?.name || 'Other');
      setEmail('');
      setPhone('');
      setUsername('');
      setPassword(prefilledPassword);
      setWebsiteUrl('');
      setItemPin('');
      setNotes('');
      setTagsText('');
      setFavorite(false);
      setLogoDataUrl('');
    }
    setNewCategoryName('');
    setShowAddCategory(false);
    setErrors({});
    setShowPwd(false);
  }, [open, initialItem, prefilledPassword]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    if (!category && categories.length > 0) {
      setCategory(categories[0].name);
    }
  }, [open, category, categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const strength = evaluatePasswordStrengthLocal(password, accountName);
  const selectedCategoryObj = categories.find((c) => c.name === category) ?? null;

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeLogoCompact(file);
      if (dataUrl.length > 180000) {
        setErrors((prev) => ({
          ...prev,
          logo: vx.logoTooLarge,
        }));
        return;
      }
      setLogoDataUrl(dataUrl);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.logo;
        return next;
      });
    } catch {
      setErrors((prev) => ({
        ...prev,
        logo: vx.logoProcessFailed,
      }));
    }
    e.target.value = '';
  };

  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = onCreateCategory(trimmed);
    setCategory(created.name);
    setNewCategoryName('');
    setShowAddCategory(false);
  };

  const handleDeleteCurrentCategory = () => {
    if (!selectedCategoryObj) return;
    const updated = onDeleteCategory(selectedCategoryObj.id);
    setCategory(updated[0]?.name || 'Other');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    const effectiveCategory = category.trim() || 'Other';

    const check = validateVaultItemInput({
      accountName,
      category: effectiveCategory,
      accountType: initialItem?.accountType || 'Login Account',
      websiteUrl,
      password,
      itemPin,
      tags,
    });
    if (!check.valid) {
      const localized: Record<string, string> = {};
      for (const [field, code] of Object.entries(check.errors)) {
        localized[field] = getValidationErrorLabel(code, lang);
      }
      setErrors(localized);
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          accountName: accountName.trim(),
          category: effectiveCategory,
          accountType: initialItem?.accountType || 'Login Account',
          email: email.trim(),
          phone: phone.trim(),
          username: username.trim(),
          password,
          websiteUrl: websiteUrl.trim(),
          itemPin: itemPin.trim(),
          notes,
          folder: initialItem?.folder || 'General',
          tagsText,
          favorite,
          logoDataUrl,
          customFields: [],
        },
        initialItem?.id,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full min-h-[42px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-sm focus:outline-none focus:border-[#15803D] transition-colors';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-[#1E2B24]">
              <h2 id="vault-modal-title" className="font-display text-lg font-bold">
                {initialItem ? t.vault.editItem : t.vault.addItem}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Top Row: Icon-only Image Upload + Favorite Toggle */}
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <label
                    aria-label={vx.uploadLogo}
                    title={vx.chooseLogo}
                    className="w-16 h-16 rounded-2xl border border-dashed border-neutral-300 dark:border-[#2C3F34] hover:border-[#15803D] bg-[#F4F7F5] dark:bg-[#0E1411] flex items-center justify-center overflow-hidden cursor-pointer transition-colors"
                  >
                    {logoDataUrl ? (
                      <img src={logoDataUrl} alt="Account logo" className="w-full h-full object-cover" />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-[#15803D] dark:text-[#4ADE80]" />
                    )}
                    <input type="file" accept="image/*" onChange={handleLogoFile} className="hidden" />
                  </label>
                  {logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl('')}
                      aria-label={vx.removeLogo}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-sm"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {errors.logo && <p className="text-xs text-red-600 dark:text-red-400">{errors.logo}</p>}

                <button
                  type="button"
                  onClick={() => setFavorite((f) => !f)}
                  className={`ml-auto min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    favorite
                      ? 'border-[#15803D] bg-[#15803D]/10 text-[#15803D] dark:text-[#4ADE80]'
                      : 'border-neutral-200 dark:border-[#24322A] hover:border-[#15803D]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${favorite ? 'fill-[#15803D] dark:fill-[#4ADE80]' : ''}`} />
                  <span>{t.vault.favorite}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vi-name" className="block text-xs font-medium mb-1">
                    {t.vault.accountName} *
                  </label>
                  <input
                    id="vi-name"
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder={vx.accountNamePlaceholder}
                    className={inputClass}
                  />
                  {errors.accountName && <p className="mt-1 text-xs text-red-600">{errors.accountName}</p>}
                </div>

                <div>
                  <label htmlFor="vi-url" className="block text-xs font-medium mb-1">
                    {t.vault.websiteUrl}
                  </label>
                  <input
                    id="vi-url"
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                    className={inputClass}
                  />
                  {errors.websiteUrl && <p className="mt-1 text-xs text-red-600">{errors.websiteUrl}</p>}
                </div>

                {/* Category Selector with inline Custom Add & Delete */}
                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="vi-cat" className="block text-xs font-medium">
                      {t.vault.category} *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddCategory((v) => !v)}
                      className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{vx.newCategory}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      id="vi-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={`${inputClass} flex-1`}
                    >
                      {categories.length === 0 && <option value="Other">Other</option>}
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      {category &&
                        categories.length > 0 &&
                        !categories.some((c) => c.name === category) && (
                          <option value={category}>{category}</option>
                        )}
                    </select>
                    <button
                      type="button"
                      onClick={handleDeleteCurrentCategory}
                      disabled={!selectedCategoryObj}
                      aria-label={vx.deleteSelectedCategory}
                      title={vx.deleteSelectedCategory}
                      className="min-h-[42px] min-w-[42px] rounded-xl border border-neutral-200 dark:border-[#24322A] flex items-center justify-center text-red-600 dark:text-red-400 hover:border-red-500 disabled:opacity-40 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <AnimatePresence>
                    {showAddCategory && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddCategory();
                              }
                            }}
                            placeholder={vx.customCategoryPlaceholder}
                            aria-label={vx.customCategoryPlaceholder}
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-xs focus:outline-none focus:border-[#15803D]"
                          />
                          <button
                            type="button"
                            onClick={handleAddCategory}
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-semibold whitespace-nowrap"
                          >
                            {vx.addCategoryBtn}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label htmlFor="vi-username" className="block text-xs font-medium mb-1">
                    {t.vault.username}
                  </label>
                  <input
                    id="vi-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="vi-email" className="block text-xs font-medium mb-1">
                    {t.vault.email}
                  </label>
                  <input
                    id="vi-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="vi-phone" className="block text-xs font-medium mb-1">
                    {t.vault.phone}
                  </label>
                  <input
                    id="vi-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="vi-pin" className="block text-xs font-medium mb-1">
                    {t.vault.itemPin}
                  </label>
                  <input
                    id="vi-pin"
                    type="password"
                    inputMode="numeric"
                    value={itemPin}
                    onChange={(e) => setItemPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder={vx.itemPinPlaceholder}
                    className={`${inputClass} font-mono`}
                  />
                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {vx.itemPinHint}
                  </p>
                  {errors.itemPin && <p className="mt-1 text-xs text-red-600">{errors.itemPin}</p>}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="vi-password" className="text-xs font-medium">
                    {t.vault.password} *
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                    {strength.score}/100 · {getStrengthLabel(strength.category, lang)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      id="vi-password"
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-10 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1 min-h-[32px] min-w-[32px] flex items-center justify-center text-neutral-400"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPassword(
                        generateSecurePassword({
                          length: 20,
                          uppercase: true,
                          lowercase: true,
                          numbers: true,
                          symbols: true,
                          excludeAmbiguous: true,
                        }),
                      )
                    }
                    aria-label="Generate strong password"
                    className="min-h-[42px] px-3 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>{t.generator.generate}</span>
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="vi-tags" className="block text-xs font-medium mb-1">
                  {t.vault.tags}
                </label>
                <input
                  id="vi-tags"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder={vx.tagsPlaceholder}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="vi-notes" className="block text-xs font-medium mb-1">
                  {t.vault.notes}
                </label>
                <textarea
                  id="vi-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-3 rounded-xl border border-neutral-200 dark:border-[#24322A] bg-[#F4F7F5] dark:bg-[#0E1411] text-sm focus:outline-none focus:border-[#15803D] transition-colors"
                />
              </div>

              <div className="pt-4 border-t border-neutral-200 dark:border-[#1E2B24] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 rounded-xl bg-[#15803D] hover:bg-[#16A34A] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {saving ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
