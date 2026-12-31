import { ArrowUpRight, X } from 'lucide-react';
import type { ApplicantCardData } from '../lib/share';
import VectorLogo from './VectorLogo';

interface PublicApplicantCardProps {
  data: ApplicantCardData;
  onStart: () => void;
  onClose: () => void;
}

const TIERS = [
  { key: 'Safety' as const, label: 'Запас', dot: 'bg-safety', text: 'text-safety' },
  { key: 'Target' as const, label: 'Цель', dot: 'bg-target', text: 'text-target' },
  { key: 'Reach' as const, label: 'Мечта', dot: 'bg-reach', text: 'text-reach' },
];

/**
 * Публичный просмотр Applicant Card по ссылке.
 * Основной канал органического роста: друг открывает ссылку, видит досье
 * и сразу может собрать собственный профиль.
 */
export default function PublicApplicantCard({
  data,
  onStart,
  onClose,
}: PublicApplicantCardProps) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto p-4">
      <button
        type="button"
        aria-label="Закрыть карточку"
        onClick={onClose}
        className="fixed inset-0 cursor-default"
        style={{ background: 'rgba(10, 10, 12, 0.9)' }}
        tabIndex={-1}
      />

      <div className="panel animate-rise relative my-auto w-full max-w-md bg-bg">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <VectorLogo markSize={22} wordmarkClassName="text-[15px]" />
          <button type="button" onClick={onClose} className="btn-icon h-8 w-8" aria-label="Закрыть">
            <X size={15} />
          </button>
        </div>

        <div className="px-5 py-5 sm:px-6">
          <p className="text-[8.5px] uppercase tracking-[0.22em] text-ink-3">
            Applicant dossier · 2026
          </p>
          <h1 className="display mt-3 text-[28px] leading-[0.9] text-ink">{data.name}</h1>

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <div>
              <p className="text-[8px] uppercase tracking-[0.14em] text-ink-3">Средний шанс</p>
              <p className="metric-value mt-1 text-[20px] font-semibold text-ink">
                {data.averageChance}%
              </p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-[0.14em] text-ink-3">Сила профиля</p>
              <p className="metric-value mt-1 text-[20px] font-semibold text-ink">
                {data.strength}%
              </p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-[0.14em] text-ink-3">Вузов</p>
              <p className="metric-value mt-1 text-[20px] font-semibold text-ink">
                {data.totalUniversities}
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-2">
            {TIERS.map((tier) => (
              <div
                key={tier.key}
                className="flex items-center justify-between border-b border-line py-2 last:border-0"
              >
                <span className="flex items-center gap-2 text-[9.5px] uppercase tracking-[0.14em] text-ink-2">
                  <span className={`h-1.5 w-1.5 ${tier.dot}`} />
                  {tier.label}
                </span>
                <span className={`metric-value tnum text-[16px] font-semibold ${tier.text}`}>
                  {data.tiers[tier.key]}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-3 text-[10px] leading-relaxed text-ink-3">
            Целевые страны:{' '}
            <span className="text-ink-2">
              {data.countries.length ? data.countries.join(' · ') : 'Европа · Азия · Америка'}
            </span>
          </p>

          <button type="button" onClick={onStart} className="btn-primary mt-5 w-full">
            Собрать свой профиль
            <ArrowUpRight size={14} />
          </button>
          <p className="mt-2 text-center text-[9px] uppercase tracking-[0.12em] text-ink-3">
            2 минуты · бесплатно · без карты
          </p>
        </div>
      </div>
    </div>
  );
}
