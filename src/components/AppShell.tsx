import React from 'react';
import { motion } from 'motion/react';
import {
  KeyRound,
  LayoutDashboard,
  Lock,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { readSavedCmsText } from '../lib/cmsStore';
import { getCopy } from '../shared/i18n';
import { getUiCopy } from '../shared/uiCopy';
import type { Language, ThemeMode } from '../shared/types';
import { BrandMark } from './BrandMark';
import { LanguageSelector } from './LanguageSelector';
import { PWAInstallButton } from './PWAInstallButton';

export type AppSection =
  | 'dashboard'
  | 'vault'
  | 'generator'
  | 'security'
  | 'settings';

interface AppShellProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  lang: Language;
  theme: ThemeMode;
  onSelectLang: (lang: Language) => void;
  onToggleTheme: () => void;
  onLockVault: () => void;
  clipboardCountdown: number | null;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onSelectSection,
  lang,
  theme,
  onSelectLang,
  onToggleTheme,
  onLockVault,
  clipboardCountdown,
  children,
}) => {
  const t = getCopy(lang);
  const ui = getUiCopy(lang);
  const brandName = readSavedCmsText('brandName', t.brandName);
  const copyrightText = readSavedCmsText('copyright', t.copyright);

  const isOnline = useOnlineStatus();

  const navItems: { id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'vault', label: t.nav.vault, icon: Lock },
    { id: 'generator', label: t.nav.generator, icon: KeyRound },
    { id: 'security', label: t.nav.security, icon: ShieldCheck },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const activeLabel = navItems.find((item) => item.id === activeSection)?.label ?? t.nav.dashboard;

  return (
    <div className="min-h-screen bg-transparent text-[#111915] dark:text-[#EEF4F0] flex">
      {/* Desktop / Large Tablet Sidebar */}
      <aside className="hidden lg:flex lg:w-[256px] lg:shrink-0 lg:flex-col border-e border-neutral-200/90 dark:border-[#1E2B24] bg-white dark:bg-[#131A16]">
        <div className="px-5 py-5 border-b border-neutral-200 dark:border-[#1E2B24] flex items-center gap-3">
          <BrandMark size={32} />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold truncate">{brandName}</p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              PT Artha Digital Works
            </p>
          </div>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative w-full min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-[#EEF3F0] dark:hover:bg-[#1A241E]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#15803D]"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200 dark:border-[#1E2B24] space-y-2.5">
          <PWAInstallButton lang={lang} compact />
          <button
            type="button"
            onClick={onLockVault}
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Lock className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
            <span>{t.common.lockVault}</span>
          </button>
          <p className="text-[11px] text-center text-neutral-500 dark:text-neutral-400 leading-snug">
            {copyrightText}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white dark:bg-[#131A16] border-b border-neutral-200 dark:border-[#1E2B24] flex items-center justify-between gap-4 safe-pt">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandMark size={28} />
            </div>
            <h1 className="font-display text-base sm:text-lg font-bold truncate">{activeLabel}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {clipboardCountdown !== null && (
              <span className="hidden sm:inline text-xs font-mono tabular-nums text-[#15803D] dark:text-[#4ADE80] me-2">
                {t.vault.clipboardNotice} {clipboardCountdown}s
              </span>
            )}
            <LanguageSelector lang={lang} onSelectLang={onSelectLang} compact />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="min-h-[38px] min-w-[38px] rounded-xl border border-neutral-200 dark:border-[#24322A] flex items-center justify-center hover:border-[#15803D] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#4ADE80]" />
              ) : (
                <Moon className="w-4 h-4 text-[#15803D]" />
              )}
            </button>
            <button
              type="button"
              onClick={onLockVault}
              aria-label={t.common.lockVault}
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-xl border border-neutral-200 dark:border-[#24322A] flex items-center justify-center hover:border-[#15803D]"
            >
              <Lock className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
            </button>
          </div>
        </header>

        {!isOnline && (
          <div className="mx-4 sm:mx-6 mt-3 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{ui.appToasts.offlineNotice}</span>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-8">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>

        <footer className="mt-auto w-full px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-6 border-t border-neutral-200/70 dark:border-[#1E2B24] text-center text-xs text-neutral-600 dark:text-neutral-400">
          {copyrightText}
        </footer>
      </div>

      {/* Mobile / Tablet Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 safe-pb bg-white dark:bg-[#131A16] border-t border-neutral-200 dark:border-[#1E2B24] grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium truncate max-w-[68px]">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
