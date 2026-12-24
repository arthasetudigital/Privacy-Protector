import React from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { getIssueLabel, getStrengthLabel, getSuggestionLabel } from '../shared/labels';
import { getUiCopy, LOCALE_BY_LANG } from '../shared/uiCopy';
import type { SavedSecurityReport } from '../lib/cloudVaultStore';
import type {
  DecryptedVaultItem,
  Language,
  SecurityAnalysisSummary,
} from '../shared/types';

interface SecurityCenterViewProps {
  lang: Language;
  analysis: SecurityAnalysisSummary;
  items: DecryptedVaultItem[];
  savedReports: SavedSecurityReport[];
  onFixItem: (item: DecryptedVaultItem) => void;
  onSaveSnapshot: () => Promise<void>;
}

export const SecurityCenterView: React.FC<SecurityCenterViewProps> = ({
  lang,
  analysis,
  items,
  savedReports,
  onFixItem,
  onSaveSnapshot,
}) => {
  const t = getCopy(lang);
  const sec = getUiCopy(lang).securityExt;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">{t.securityCenter.title}</h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.securityCenter.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveSnapshot}
          className="min-h-[42px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap"
        >
          <ShieldCheck className="w-4 h-4 text-[#15803D]" />
          <span>{t.securityCenter.saveReport}</span>
        </button>
      </div>

      {/* 5 Strength Tiers + Overall + Reuse + Aged */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.overallScore}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#15803D]">
            {analysis.overallScore}%
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.veryWeak}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
            {analysis.counts.very_weak}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.weak}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-red-500">
            {analysis.counts.weak}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.medium}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {analysis.counts.medium}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.strong}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-600">
            {analysis.counts.strong}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.veryStrong}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {analysis.counts.very_strong}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.reused}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {analysis.reusedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-4">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.securityCenter.aged}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">{analysis.agedCount}</p>
        </div>
      </div>

      {/* Recommendations */}
      <section className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5 space-y-3">
        <h3 className="font-display text-base font-semibold">{t.securityCenter.recommendations}</h3>
        <div className="space-y-2">
          {analysis.recommendations.map((recKey) => (
            <div key={recKey} className="flex items-start gap-2.5 text-sm">
              {recKey === 'vault_healthy_maintain' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              )}
              <span>{getSuggestionLabel(recKey, lang)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Per-Item Audit */}
      <section className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5">
        <h3 className="font-display text-base font-semibold mb-4">{t.securityCenter.itemFindings}</h3>
        {analysis.findings.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">{t.dashboard.noItemsYet}</p>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {analysis.findings.map((finding) => {
              const targetItem = items.find((i) => i.id === finding.itemId);
              return (
                <div
                  key={finding.itemId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-semibold text-sm truncate">{finding.accountName}</span>
                      <span className="font-mono text-xs tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                        {finding.score}/100
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {getStrengthLabel(finding.strengthCategory, lang)}
                      </span>
                    </div>
                    {finding.issues.length > 0 && (
                      <p className="text-xs text-red-600 dark:text-red-400">
                        {finding.issues.map((iss) => getIssueLabel(iss, lang)).join(' · ')}
                      </p>
                    )}
                    {finding.suggestions.length > 0 && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {finding.suggestions.map((sug) => getSuggestionLabel(sug, lang)).join(' ')}
                      </p>
                    )}
                  </div>
                  {targetItem && (
                    <button
                      type="button"
                      onClick={() => onFixItem(targetItem)}
                      className="min-h-[38px] px-3.5 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>{t.securityCenter.fixItem}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Audit Snapshots */}
      {savedReports.length > 0 && (
        <section className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-5">
          <h3 className="font-display text-base font-semibold mb-3">{sec.savedSnapshots}</h3>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {savedReports.map((rep) => (
              <div key={rep.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-neutral-600 dark:text-neutral-300">
                  {new Date(rep.createdAtMs).toLocaleString(LOCALE_BY_LANG[lang])}
                </span>
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    {rep.overallScore}%
                  </span>
                  <span className="text-neutral-500 dark:text-neutral-400">
                    {rep.totalCount} {sec.itemsUnit}
                  </span>
                  {rep.weakCount > 0 && (
                    <span className="text-red-600 dark:text-red-400">
                      {rep.weakCount} {sec.weakUnit}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
