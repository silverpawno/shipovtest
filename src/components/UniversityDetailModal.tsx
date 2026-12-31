import { useEffect, useRef, useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  Users,
  Trophy,
  BookOpen,
  CheckCircle2,
  Award,
  Coins,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Building2,
  CalendarClock,
  MessagesSquare,
  StickyNote,
  Wallet,
  Link2,
  Save,
} from 'lucide-react';
import type { University, UniversityCategory } from '@/types';
import { estimateMatchBreakdown, type MatchInput } from '@/lib/matching';
import { INTAKES, costBreakdownFor, intakeDate, intakeFor } from '@/lib/costs';
import { documentsForUniversity } from '@/lib/documentsStore';
import { formatMoney, formatShortDate } from '@/lib/format';

interface UniversityDetailModalProps {
  university: University;
  category: UniversityCategory;
  matchScore: number;
  input?: MatchInput;
  onClose: () => void;
  onDiscuss?: (universityId: string) => void;
}

const CATEGORY_CONFIG: Record<
  UniversityCategory,
  { badge: string; label: string }
> = {
  Safety: { badge: 'badge-safety', label: 'Запас' },
  Target: { badge: 'badge-target', label: 'Цель' },
  Reach: { badge: 'badge-reach', label: 'Мечта' },
};

export default function UniversityDetailModal({
  university,
  category,
  matchScore,
  input,
  onClose,
  onDiscuss,
}: UniversityDetailModalProps) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [quickNote, setQuickNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const config = CATEGORY_CONFIG[category];
  const breakdown = input ? estimateMatchBreakdown(university, input) : null;
  const cost = costBreakdownFor(university);
  const intake = intakeFor(university.id);
  const scholarshipIntake = INTAKES.find((item) => item.id === 'scholarship') ?? intake;
  const linkedDocuments = documentsForUniversity(university.id);

  useEffect(() => {
    try {
      setQuickNote(window.localStorage.getItem(`vector-uni-note-${university.id}`) ?? '');
    } catch {
      setQuickNote('');
    }
    setNoteSaved(false);
  }, [university.id]);

  const saveQuickNote = () => {
    try {
      window.localStorage.setItem(`vector-uni-note-${university.id}`, quickNote);
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 1800);
    } catch {
      setNoteSaved(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const nextImage = () =>
    setGalleryIndex((current) => (current + 1) % university.gallery.length);
  const prevImage = () =>
    setGalleryIndex(
      (current) => (current - 1 + university.gallery.length) % university.gallery.length
    );

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end">
      <button
        type="button"
        aria-label="Закрыть карточку"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        style={{ background: 'rgba(10, 10, 12, 0.88)' }}
        tabIndex={-1}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${university.nameRu} — подробная информация`}
        className="animate-drawer relative flex h-full w-full flex-col overflow-y-auto border-l border-line bg-bg shadow-float md:w-[560px]"
      >
        {/* Gallery header */}
        <div className="relative h-64 shrink-0 overflow-hidden bg-surface-solid md:h-72">
          <img
            src={university.gallery[galleryIndex]}
            alt={`${university.nameRu} — фото ${galleryIndex + 1}`}
            className="h-full w-full object-cover contrast-[1.02]"
            key={galleryIndex}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/20 to-transparent" />

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center border border-line-strong bg-bg/85 text-ink transition-colors hover:bg-bg"
          >
            <X size={17} />
          </button>

          {university.gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Предыдущее фото"
                className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center border border-line-strong bg-bg/85 text-ink transition-colors hover:bg-bg"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Следующее фото"
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center border border-line-strong bg-bg/85 text-ink transition-colors hover:bg-bg"
              >
                <ChevronRight size={17} />
              </button>

              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
                {university.gallery.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setGalleryIndex(index)}
                    aria-label={`Фото ${index + 1}`}
                    className={`h-1 rounded-full transition-all ${
                      index === galleryIndex ? 'w-5 bg-ink' : 'w-1 bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          <div className="absolute bottom-0 left-0 right-0 px-5 pb-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className={`badge ${config.badge}`}>{config.label}</span>
              <span className="badge border-line-strong bg-bg/85 text-ink-2">
                <Trophy size={10} />
                <span className="tnum">{matchScore}% совпадение</span>
              </span>
            </div>
            <h2 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              {university.nameRu}
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-3">{university.name}</p>
          </div>
        </div>

        <div className="space-y-7 px-5 py-6">
          {/* Quick facts */}
          <div className="grid grid-cols-2 border-l border-t border-line">
            {[
              { icon: MapPin, label: 'Страна', value: university.countryRu },
              { icon: Building2, label: 'Город', value: university.cityRu },
              { icon: Calendar, label: 'Основан', value: String(university.founded) },
              {
                icon: Users,
                label: 'Студентов',
                value:
                  university.students > 1000
                    ? `${Math.round(university.students / 1000)}k`
                    : String(university.students),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="border-b border-r border-line px-3.5 py-3"
                >
                  <div className="flex items-center gap-1.5 text-ink-3">
                    <Icon size={12} />
                    <span className="text-[9px] uppercase tracking-[0.14em]">{item.label}</span>
                  </div>
                  <p className="mt-1.5 truncate text-[12.5px] font-medium text-ink">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Rank + tuition */}
          <div className="grid grid-cols-2 border-l border-t border-line">
            <div className="border-b border-r border-line px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-ink-3">
                <Trophy size={12} />
                <span className="text-[9px] uppercase tracking-[0.14em]">QS рейтинг</span>
              </div>
              <p className="metric-value mt-1.5 text-[24px] font-semibold leading-none text-ink">
                #{university.qsRank}
              </p>
            </div>
            <div className="border-b border-r border-line px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-ink-3">
                <Coins size={12} />
                <span className="text-[9px] uppercase tracking-[0.14em]">Обучение / год</span>
              </div>
              <p className="metric-value mt-1.5 text-[24px] font-semibold leading-none text-ink">
                ${university.tuitionUsd.toLocaleString('en-US')}
              </p>
            </div>
          </div>

          {/* Total cost breakdown: обучение + жизнь + гранты */}
          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <Wallet size={15} className="text-ink-3" />
              Стоимость года
            </h3>
            <div className="mt-2.5 divide-y divide-line border-y border-line">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[11.5px] text-ink-2">Обучение</span>
                <span className="tnum text-[12px] text-ink">{formatMoney(cost.tuition)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[11.5px] text-ink-2">
                  Жизнь в городе {university.cityRu} (оценка)
                </span>
                <span className="tnum text-[12px] text-ink">{formatMoney(cost.living)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[11.5px] font-medium text-ink">Итого за год</span>
                <span className="metric-value tnum text-[15px] font-semibold text-ink">
                  {formatMoney(cost.total)}
                </span>
              </div>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-3">
              <Coins size={11} className="mt-0.5 shrink-0" />
              {cost.scholarshipNote}
            </p>
          </section>

          {/* Application timeline + linked Vault documents */}
          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <CalendarClock size={15} className="text-ink-3" />
              Таймлайн заявки
            </h3>
            <div className="mt-2.5 divide-y divide-line border-y border-line">
              <div className="py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] text-ink-2">Подача · {intake.label}</span>
                  <span className="tnum text-[11px] text-ink">
                    {formatShortDate(intakeDate(intake))}
                  </span>
                </div>
                {university.deadlineNote && (
                  <p className="mt-1 text-[9.5px] leading-relaxed text-ink-3">
                    {university.deadlineNote}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[11.5px] text-ink-2">Стипендии</span>
                <span className="tnum text-[11px] text-ink">
                  {formatShortDate(intakeDate(scholarshipIntake))}
                </span>
              </div>
              <div className="py-2.5">
                <div className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
                  <Link2 size={11} className="text-ink-3" />
                  Документы из Vault
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-ink-3">
                  {linkedDocuments.length > 0
                    ? linkedDocuments.map((document) => document.title).join(' · ')
                    : 'Пока не привязаны — добавьте эссе или CV во вкладке «Документы».'}
                </p>
              </div>
            </div>
          </section>

          {breakdown && (
            <section>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                  Разбивка шанса
                </h3>
                <span className="tnum text-[11px] text-ink-2">{matchScore}%</span>
              </div>

              <div className="mt-3 divide-y divide-line border-y border-line">
                {breakdown.factors.map((factor) => {
                  const width = factor.max > 0 ? (factor.points / factor.max) * 100 : 0;
                  return (
                    <div key={factor.key} className="py-3">
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="text-ink-2">{factor.label}</span>
                        <span className="tnum text-ink-3">
                          {factor.points} / {factor.max}
                        </span>
                      </div>
                      <div className="mt-2 h-px w-full bg-line">
                        <div
                          className="h-full bg-ink transition-all duration-300"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-3">
                        {factor.detail}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-[9.5px] leading-relaxed text-ink-3">
                GPA 40 + IELTS 30 + направление 15 + бюджет 15. Порог «запаса» — 75%,
                «цели» — 55%.
              </p>
            </section>
          )}

          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <BookOpen size={15} className="text-ink-3" />
              История
            </h3>
            <p className="mt-2.5 text-[12px] leading-relaxed text-ink-2">{university.history}</p>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <GraduationCap size={15} className="text-ink-3" />
              Специальности
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {university.specialtiesRu.map((specialty) => (
                <span
                  key={specialty}
                  className="border border-line px-2.5 py-1 text-[10.5px] uppercase tracking-[0.06em] text-ink-2"
                >
                  {specialty}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <Award size={15} className="text-ink-3" />
              Требования
            </h3>
            <ul className="mt-2.5 space-y-2">
              {university.requirements.map((requirement, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 border-b border-line py-3 last:border-0 last:pb-0"
                >
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-ink-3" />
                  <span className="text-[11.5px] leading-relaxed text-ink-2">{requirement}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <Coins size={15} className="text-ink-3" />
              Гранты и стипендии
            </h3>
            <div className="mt-2.5 space-y-2">
              {university.grants.map((grant, index) => (
                <div
                  key={index}
                  className="flex items-start gap-2.5 border-b border-line py-3 last:border-0 last:pb-0"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border border-line text-ink-2">
                    <Coins size={11} />
                  </span>
                  <span className="text-[11.5px] leading-relaxed text-ink-2">{grant}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Quick note: подготовка к интервью / подсказки по порталу */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink">
                <StickyNote size={15} className="text-ink-3" />
                Быстрая заметка
              </h3>
              <button type="button" onClick={saveQuickNote} className="btn-secondary btn-sm">
                <Save size={12} />
                {noteSaved ? 'Сохранено' : 'Сохранить'}
              </button>
            </div>
            <textarea
              rows={3}
              value={quickNote}
              onChange={(event) => setQuickNote(event.target.value)}
              placeholder="Вопросы к интервью, подсказки по порталу, логин-хинты…"
              className="field mt-2.5 text-[11px]"
              aria-label="Быстрая заметка по университету"
            />
            <p className="mt-1.5 text-[9px] uppercase tracking-[0.1em] text-ink-3">
              Хранится локально в браузере
            </p>
          </section>

          {onDiscuss && (
            <button
              type="button"
              onClick={() => onDiscuss(university.id)}
              className="btn-primary w-full"
            >
              <MessagesSquare size={14} />
              Обсудить этот вуз
            </button>
          )}

          <p className="border-t border-line pt-5 text-[10.5px] leading-relaxed text-ink-3">
            Информация о требованиях и грантах носит справочный характер. Уточняйте
            актуальные данные на официальном сайте университета.
          </p>
        </div>
      </div>
    </div>
  );
}
