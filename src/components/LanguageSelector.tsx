import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { getCopy, LANGUAGE_OPTIONS } from '../shared/i18n';
import type { Language } from '../shared/types';

interface LanguageSelectorProps {
  lang: Language;
  onSelectLang: (lang: Language) => void;
  compact?: boolean;
  align?: 'start' | 'end';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  lang,
  onSelectLang,
  compact = false,
  align = 'end',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const t = getCopy(lang);
  const activeOption = LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.common.selectLanguage}
        data-testid="language-selector-trigger"
        className={`${
          compact ? 'min-h-[38px] px-2.5' : 'min-h-[40px] px-3'
        } rounded-xl border border-neutral-200 dark:border-[#24322A] bg-white/95 dark:bg-[#151D19]/95 text-xs font-semibold flex items-center gap-1.5 hover:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 transition-colors whitespace-nowrap`}
      >
        <Globe className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
        <span>{activeOption.shortCode}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label={t.common.selectLanguage}
            data-testid="language-selector-menu"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className={`absolute top-full mt-1.5 z-50 w-52 rounded-2xl border border-neutral-200 dark:border-[#24322A] bg-white dark:bg-[#151D19] p-1.5 shadow-xl ${
              align === 'start' ? 'start-0' : 'end-0'
            }`}
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.code === lang;
              return (
                <li key={opt.code} role="option" aria-selected={active}>
                  <button
                    type="button"
                    data-testid={`lang-option-${opt.code}`}
                    onClick={() => {
                      onSelectLang(opt.code);
                      setOpen(false);
                    }}
                    className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80] font-semibold'
                        : 'text-[#111915] dark:text-[#EEF4F0] hover:bg-[#EEF3F0] dark:hover:bg-[#1C2821]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center justify-center w-7 h-5 rounded-md border border-neutral-200 dark:border-[#2A3B31] text-[10px] font-bold shrink-0">
                        {opt.shortCode}
                      </span>
                      <span className="truncate">{opt.nativeLabel}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};
