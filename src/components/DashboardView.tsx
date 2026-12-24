import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  KeyRound,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { getIssueLabel } from '../shared/labels';
import type {
  DecryptedVaultItem,
  Language,
  SecurityAnalysisSummary,
} from '../shared/types';
import type { AppSection } from './AppShell';

interface DashboardViewProps {
  lang: Language;
  items: DecryptedVaultItem[];
  analysis: SecurityAnalysisSummary;
  loading: boolean;
  onNavigate: (section: AppSection) => void;
  onAddCredential: () => void;
  onOpenVaultItem: (item: DecryptedVaultItem) => void;
  onFixAlertItem: (item: DecryptedVaultItem) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  items,
  analysis,
  loading,
  onNavigate,
  onAddCredential,
  onOpenVaultItem,
  onFixAlertItem,
}) => {
  const t = getCopy(lang);
  const activeItems = items.filter((i) => i.deletedAt === 0);
  const recentlyAdded = [...activeItems]
    .sort((a, b) => b.passwordChangedAt - a.passwordChangedAt)
    .slice(0, 5);
  const recentlyUsed = [...activeItems]
    .filter((i) => i.lastUsedAt > 0)
    .sort((a, b) => b.lastUsedAt - a.lastUsedAt)
    .slice(0, 5);

  const weakTotal = analysis.counts.very_weak + analysis.counts.weak;
  const alerts = analysis.findings.filter(
    (f) => f.strengthCategory === 'very_weak' || f.strengthCategory === 'weak' || f.isReused || f.isAged,
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19]"
            />
          ))}
        </div>
        <div className="h-64 rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">{t.dashboard.title}</h2>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{t.dashboard.subtitle}</p>
      </div>

      {/* Neat Horizontal Quick Actions Bar */}
      <section
        aria-label={t.dashboard.quickActions}
        className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-1.5 shadow-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-100 dark:divide-[#1E2B24]">
          <button
            type="button"
            onClick={onAddCredential}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.dashboard.addCredential}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('generator')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl sm:rounded-none hover:bg-[#F0F7F2] dark:hover:bg-[#1A241E] text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <KeyRound className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
            <span className="truncate">{t.dashboard.generatePassword}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('security')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl sm:rounded-r-xl sm:rounded-l-none hover:bg-[#F0F7F2] dark:hover:bg-[#1A241E] text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
            <span className="truncate">{t.dashboard.runAudit}</span>
          </button>
        </div>
      </section>

      {/* 6 KPI Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.dashboard.securityScore}</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#15803D] dark:text-[#4ADE80]">
            {analysis.overallScore}%
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.dashboard.totalPasswords}</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{activeItems.length}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.dashboard.weakPasswords}</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
            {weakTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.dashboard.mediumPasswords}</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {analysis.counts.medium}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.dashboard.strongPasswords}</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {analysis.counts.strong}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.dashboard.veryStrongPasswords}</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {analysis.counts.very_strong}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recently Added */}
        <section className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold">{t.dashboard.recentlyAdded}</h3>
            <button
              type="button"
              onClick={() => onNavigate('vault')}
              className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
            >
              <span>{t.nav.vault}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentlyAdded.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400 py-6">{t.dashboard.noItemsYet}</p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {recentlyAdded.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenVaultItem(item)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.accountName}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {item.category}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                    {item.strengthScore}/100
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Recently Used */}
        <section className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5">
          <h3 className="font-display text-base font-semibold mb-4">{t.dashboard.recentlyUsed}</h3>
          {recentlyUsed.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400 py-6">{t.dashboard.noItemsYet}</p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {recentlyUsed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenVaultItem(item)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.accountName}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {item.category}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                    {new Date(item.lastUsedAt).toLocaleDateString()}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Security Alerts */}
        <section className="lg:col-span-2 rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold">{t.dashboard.securityAlerts}</h3>
            <button
              type="button"
              onClick={() => onNavigate('security')}
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              {t.nav.security}
            </button>
          </div>
          {alerts.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400 py-6">{t.dashboard.noAlerts}</p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {alerts.slice(0, 5).map((alert) => {
                const target = activeItems.find((i) => i.id === alert.itemId);
                return (
                  <button
                    key={alert.itemId}
                    type="button"
                    onClick={() => target && onFixAlertItem(target)}
                    className="w-full py-3 flex items-start justify-between gap-3 text-left hover:bg-[#F7FBF8] dark:hover:bg-[#18221C] rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{alert.accountName}</p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {alert.issues.map((iss) => getIssueLabel(iss, lang)).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-red-600 dark:text-red-400 shrink-0">
                      {alert.score}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
