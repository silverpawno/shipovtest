import { useMemo, useState } from 'react';
import { ArrowUpRight, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { University, UniversityCategory } from '../types';
import {
  estimateUniversityMatch,
  summarizeTiers,
  type MatchInput,
} from '../lib/matching';

interface WhatIfSimulatorProps {
  baseInput: MatchInput;
  universities: University[];
  onOpenUniversity?: (universityId: string) => void;
}

const TIER_META: Array<{ key: UniversityCategory; label: string; bar: string }> = [
  { key: 'Safety', label: 'Запас', bar: 'bg-safety' },
  { key: 'Target', label: 'Цель', bar: 'bg-target' },
  { key: 'Reach', label: 'Мечта', bar: 'bg-reach' },
];

const RANK: Record<UniversityCategory, number> = { Reach: 0, Target: 1, Safety: 2 };

/**
 * What-If симулятор: двигаете IELTS / GPA / бюджет — и видите, как программы
 * перескакивают между «Запасом», «Целью» и «Мечтой» в реальном времени.
 */
export default function WhatIfSimulator({
  baseInput,
  universities,
  onOpenUniversity,
}: WhatIfSimulatorProps) {
  const [ielts, setIelts] = useState(() => Math.min(9, Math.max(5, baseInput.ieltsScore || 6)));
  const [gpa, setGpa] = useState(() => {
    const raw = baseInput.gpa || 3.4;
    const normalized = baseInput.gpaScale === 5 ? raw * 0.8 : raw;
    return Math.min(4.5, Math.max(0, normalized));
  });
  const [budget, setBudget] = useState(() => {
    if (typeof baseInput.budgetUsd === 'number') return baseInput.budgetUsd;
    return baseInput.financialSituation === 'low'
      ? 10000
      : baseInput.financialSituation === 'high'
        ? 40000
        : 22000;
  });

  const baseline = useMemo(() => summarizeTiers(baseInput, universities), [baseInput, universities]);

  const simulatedInput = useMemo<MatchInput>(
    () => ({ ...baseInput, ieltsScore: ielts, gpa, gpaScale: 4, budgetUsd: budget }),
    [baseInput, ielts, gpa, budget]
  );

  const simulated = useMemo(
    () => summarizeTiers(simulatedInput, universities),
    [simulatedInput, universities]
  );

  const improved = useMemo(() => {
    return universities
      .filter(
        (university) =>
          baseInput.desiredCountries.length === 0 ||
          baseInput.desiredCountries.includes(university.country)
      )
      .map((university) => {
        const before = estimateUniversityMatch(university, baseInput);
        const after = estimateUniversityMatch(university, simulatedInput);
        return {
          university,
          before,
          after,
          delta: RANK[after.category] - RANK[before.category],
        };
      })
      .filter((entry) => entry.delta > 0)
      .sort((a, b) => b.after.matchScore - a.after.matchScore)
      .slice(0, 4);
  }, [baseInput, simulatedInput, universities]);

  const averageDelta = simulated.average - baseline.average;
  const unlocked = improved.length;

  return (
    <section className="panel p-5 sm:p-6" aria-label="What-If симулятор шансов">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-ink-3" />
          <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            What-If симулятор
          </h2>
        </div>
        <span className="text-[9px] uppercase tracking-[0.14em] text-ink-3">
          двигайте ползунки — категории пересчитываются мгновенно
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          {[
            {
              id: 'ielts',
              label: 'IELTS',
              value: ielts.toFixed(1),
              min: 5,
              max: 9,
              step: 0.5,
              display: ielts.toFixed(1),
              set: setIelts,
            },
            {
              id: 'gpa',
              label: 'GPA (4.0)',
              value: gpa.toFixed(2),
              min: 0,
              max: 4.5,
              step: 0.05,
              display: gpa.toFixed(2),
              set: setGpa,
            },
            {
              id: 'budget',
              label: 'Бюджет / год',
              value: String(budget),
              min: 0,
              max: 60000,
              step: 1000,
              display: `$${budget.toLocaleString('en-US')}`,
              set: setBudget,
            },
          ].map((slider) => (
            <div key={slider.id}>
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor={`whatif-${slider.id}`}
                  className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-ink-3"
                >
                  {slider.label}
                </label>
                <span className="metric-value tnum text-[16px] font-semibold text-ink">
                  {slider.display}
                </span>
              </div>
              <input
                id={`whatif-${slider.id}`}
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={slider.value}
                onChange={(event) => slider.set(Number(event.target.value))}
                className="range-editorial mt-3"
                aria-label={slider.label}
              />
            </div>
          ))}

          <div className="grid grid-cols-3 gap-2 border-t border-line pt-4">
            {TIER_META.map((tier) => {
              const delta = simulated.tiers[tier.key] - baseline.tiers[tier.key];
              const total = Math.max(1, simulated.total);
              const width = Math.round((simulated.tiers[tier.key] / total) * 100);
              return (
                <div key={tier.key}>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[10px] uppercase tracking-[0.12em] text-ink-3">
                      {tier.label}
                    </span>
                    <span className="tnum text-[15px] font-semibold text-ink">
                      {simulated.tiers[tier.key]}
                    </span>
                  </div>
                  <div className="mt-1.5 h-[3px] w-full bg-line">
                    <div
                      className={`h-full ${tier.bar} transition-all duration-500 ease-out`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span
                    className={`tnum mt-1 block text-[9.5px] ${
                      delta > 0 ? 'text-safety' : delta < 0 ? 'text-target' : 'text-ink-3'
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta < 0 ? String(delta) : '±0'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-line px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] uppercase tracking-[0.14em] text-ink-3">
              Средний шанс
            </span>
            <span className="metric-value tnum text-[20px] font-semibold text-ink">
              {simulated.average}%
            </span>
          </div>
          <p
            className={`tnum mt-1 text-[10px] ${
              averageDelta > 0 ? 'text-safety' : averageDelta < 0 ? 'text-target' : 'text-ink-3'
            }`}
          >
            {averageDelta > 0 ? `+${averageDelta}` : averageDelta === 0 ? '±0' : averageDelta} п.п.
            к текущему профилю
          </p>

          <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
            <Sparkles size={13} className="text-ink-3" />
            <p className="text-[11.5px] leading-snug text-ink-2">
              {unlocked > 0
                ? `+${unlocked} ${unlocked === 1 ? 'университет' : unlocked < 5 ? 'университета' : 'университетов'} подняли категорию`
                : 'Пока без переходов — попробуйте поднять IELTS или бюджет'}
            </p>
          </div>

          {improved.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {improved.map((entry) => (
                <button
                  key={entry.university.id}
                  type="button"
                  onClick={() => onOpenUniversity?.(entry.university.id)}
                  className="group flex w-full items-center justify-between gap-2 border border-transparent px-1.5 py-1.5 text-left transition-colors hover:border-line hover:bg-white/[0.03]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] text-ink">
                      {entry.university.nameRu}
                    </span>
                    <span className="text-[9px] uppercase tracking-[0.1em] text-ink-3">
                      {entry.before.category === 'Reach' ? 'Мечта' : 'Цель'} →{' '}
                      {entry.after.category === 'Safety' ? 'Запас' : entry.after.category === 'Target' ? 'Цель' : 'Мечта'}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="shrink-0 text-ink-3 transition-colors group-hover:text-ink"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
