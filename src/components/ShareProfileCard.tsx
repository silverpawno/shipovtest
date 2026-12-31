import { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import type { ApplicantCardData } from '../lib/share';
import {
  applicantCardToText,
  copyText,
  downloadApplicantCard,
  encodeApplicantLink,
} from '../lib/share';
import Modal from './ui/Modal';

interface ShareProfileCardProps {
  open: boolean;
  onClose: () => void;
  data: ApplicantCardData;
}

const TIER_ROWS = [
  { key: 'Safety' as const, label: 'Запас', dot: 'bg-safety', text: 'text-safety' },
  { key: 'Target' as const, label: 'Цель', dot: 'bg-target', text: 'text-target' },
  { key: 'Reach' as const, label: 'Мечта', dot: 'bg-reach', text: 'text-reach' },
];

/**
 * Публичная Applicant Card: анонимный редакционный досье-постер.
 * Готов к скриншоту, PNG-экспорту и ссылке в Telegram / Stories.
 */
export default function ShareProfileCard({ open, onClose, data }: ShareProfileCardProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) setFeedback(null);
  }, [open]);

  const flash = (message: string) => {
    setFeedback(message);
    window.setTimeout(() => setFeedback(null), 2000);
  };

  const handleCopyLink = async () => {
    const link = encodeApplicantLink(data);
    const ok = await copyText(link);
    flash(ok ? 'Ссылка скопирована' : 'Не удалось скопировать');
  };

  const handleCopyText = async () => {
    const ok = await copyText(applicantCardToText(data));
    flash(ok ? 'Текст скопирован' : 'Не удалось скопировать');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share My Profile"
      description="Анонимная карточка абитуриента — скриншот, PNG или ссылка."
      size="md"
      footer={
        <>
          <button type="button" onClick={handleCopyLink} className="btn-secondary btn-sm">
            <Copy size={13} />
            Ссылка
          </button>
          <button type="button" onClick={handleCopyText} className="btn-secondary btn-sm">
            <Share2 size={13} />
            Текст
          </button>
          <button
            type="button"
            onClick={() => {
              downloadApplicantCard(data);
              flash('PNG сохранён');
            }}
            className="btn-primary btn-sm"
          >
            <Download size={13} />
            Скачать PNG
          </button>
        </>
      }
    >
      <div className="border border-line bg-bg-deep p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <span className="text-[9px] uppercase tracking-[0.22em] text-ink-3">
            Vector. / applicant dossier
          </span>
          <span className="tnum text-[9px] uppercase tracking-[0.18em] text-ink-3">2026</span>
        </div>

        <h3 className="display mt-5 text-[30px] leading-[0.88] text-ink sm:text-[38px]">
          {data.name}
        </h3>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
          <div>
            <p className="text-[8.5px] uppercase tracking-[0.14em] text-ink-3">Средний шанс</p>
            <p className="metric-value mt-1 text-[22px] font-semibold leading-none text-ink">
              {data.averageChance}%
            </p>
          </div>
          <div>
            <p className="text-[8.5px] uppercase tracking-[0.14em] text-ink-3">Сила профиля</p>
            <p className="metric-value mt-1 text-[22px] font-semibold leading-none text-ink">
              {data.strength}%
            </p>
          </div>
          <div>
            <p className="text-[8.5px] uppercase tracking-[0.14em] text-ink-3">Вузов</p>
            <p className="metric-value mt-1 text-[22px] font-semibold leading-none text-ink">
              {data.totalUniversities}
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-3">
          {TIER_ROWS.map((tier) => (
            <div
              key={tier.key}
              className="flex items-center justify-between border-b border-line py-2 last:border-0"
            >
              <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ink-2">
                <span className={`h-1.5 w-1.5 ${tier.dot}`} />
                {tier.label}
              </span>
              <span className={`metric-value tnum text-[18px] font-semibold ${tier.text}`}>
                {data.tiers[tier.key]}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-end justify-between gap-4 border-t border-line pt-3">
          <div>
            <p className="text-[8.5px] uppercase tracking-[0.14em] text-ink-3">GPA / IELTS</p>
            <p className="mt-1 text-[12px] text-ink-2">
              {data.gpa} · {data.ielts}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[8.5px] uppercase tracking-[0.14em] text-ink-3">Страны</p>
            <p className="mt-1 truncate text-[12px] text-ink-2">
              {data.countries.length ? data.countries.join(' · ') : 'Европа · Азия · Америка'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-3">
          <span className="text-[8.5px] uppercase tracking-[0.18em] text-ink-3">
            Поступление без догадок
          </span>
          <span className="text-[8.5px] uppercase tracking-[0.18em] text-ink-3">vector.app</span>
        </div>
      </div>

      <p
        aria-live="polite"
        className="mt-3 flex min-h-[16px] items-center gap-1.5 text-[10px] text-ink-3"
      >
        {feedback ? (
          <>
            <Check size={12} className="text-safety" />
            {feedback}
          </>
        ) : (
          'Имя не индексируется: карточка собирается локально в браузере.'
        )}
      </p>
    </Modal>
  );
}
