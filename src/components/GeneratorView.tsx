import React, { useState } from 'react';
import { Copy, Plus, RefreshCw } from 'lucide-react';
import { getCopy } from '../shared/i18n';
import { getStrengthLabel } from '../shared/labels';
import { generateSecurePassword, type GeneratorOptions } from '../shared/passwordGenerator';
import { evaluatePasswordStrengthLocal } from '../shared/securityAnalyzer';
import type { Language } from '../shared/types';

interface GeneratorViewProps {
  lang: Language;
  onCopyPassword: (password: string) => Promise<void>;
  onSaveToVault: (password: string) => void;
}

export const GeneratorView: React.FC<GeneratorViewProps> = ({
  lang,
  onCopyPassword,
  onSaveToVault,
}) => {
  const t = getCopy(lang);
  const [options, setOptions] = useState<GeneratorOptions>({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: true,
  });
  const [generated, setGenerated] = useState<string>(() =>
    generateSecurePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    }),
  );

  const regenerate = (nextOpts: GeneratorOptions = options) => {
    setOptions(nextOpts);
    setGenerated(generateSecurePassword(nextOpts));
  };

  const strength = evaluatePasswordStrengthLocal(generated);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">{t.generator.title}</h2>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{t.generator.subtitle}</p>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6 space-y-5">
        <div className="p-4 rounded-xl bg-[#F4F7F5] dark:bg-[#0E1411] border border-neutral-200 dark:border-[#1E2B24] space-y-2">
          <p className="font-mono text-lg sm:text-xl font-semibold break-all select-none leading-relaxed">
            {generated}
          </p>
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-mono tabular-nums">
              {strength.entropyBits} bits · {strength.score}/100
            </span>
            <span className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
              {getStrengthLabel(strength.category, lang)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => regenerate()}
            className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.generator.generate}</span>
          </button>
          <button
            type="button"
            onClick={() => onCopyPassword(generated)}
            className="min-h-[44px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Copy className="w-4 h-4 text-[#15803D]" />
            <span>{t.generator.copy}</span>
          </button>
          <button
            type="button"
            onClick={() => onSaveToVault(generated)}
            className="min-h-[44px] px-4 rounded-xl border border-neutral-200 dark:border-[#24322A] hover:border-[#15803D] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#15803D]" />
            <span>{t.generator.saveToVault}</span>
          </button>
        </div>

        <div className="pt-4 border-t border-neutral-200 dark:border-[#1E2B24] space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="gen-length" className="text-sm font-medium">
                {t.generator.length}
              </label>
              <span className="font-mono text-sm font-bold tabular-nums text-[#15803D]">
                {options.length}
              </span>
            </div>
            <input
              id="gen-length"
              type="range"
              min={8}
              max={128}
              value={options.length}
              onChange={(e) => regenerate({ ...options, length: Number(e.target.value) })}
              className="w-full accent-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['uppercase', t.generator.uppercase],
                ['lowercase', t.generator.lowercase],
                ['numbers', t.generator.numbers],
                ['symbols', t.generator.symbols],
                ['excludeAmbiguous', t.generator.excludeAmbiguous],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-[#1E2B24] flex items-center justify-between gap-3 cursor-pointer"
              >
                <span className="text-xs font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(e) => regenerate({ ...options, [key]: e.target.checked })}
                  className="rounded border-neutral-300 text-[#15803D] focus:ring-[#15803D]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
