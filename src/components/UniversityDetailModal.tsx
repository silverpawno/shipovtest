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
} from 'lucide-react';
import type { University, UniversityCategory } from '@/types';

interface UniversityDetailModalProps {
  university: University;
  category: UniversityCategory;
  matchScore: number;
  onClose: () => void;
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
  onClose,
}: UniversityDetailModalProps) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const config = CATEGORY_CONFIG[category];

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
        className="absolute inset-0 cursor-default backdrop-blur-[6px]"
        style={{ background: 'rgba(8, 11, 16, 0.72)' }}
        tabIndex={-1}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${university.nameRu} — подробная информация`}
        className="relative flex h-full w-full flex-col overflow-y-auto border-l border-line bg-bg shadow-float md:w-[560px]"
        style={{ animation: 'slideIn 0.3s ease-out both' }}
      >
        {/* Gallery header */}
        <div className="relative h-64 shrink-0 overflow-hidden bg-surface-solid md:h-72">
          <img
            src={university.gallery[galleryIndex]}
            alt={`${university.nameRu} — фото ${galleryIndex + 1}`}
            className="h-full w-full object-cover"
            key={galleryIndex}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1117] via-[#0d1117]/25 to-transparent" />

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0d1117]/60 text-ink backdrop-blur-md transition-colors hover:bg-[#0d1117]/80"
          >
            <X size={17} />
          </button>

          {university.gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Предыдущее фото"
                className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0d1117]/60 text-ink backdrop-blur-md transition-colors hover:bg-[#0d1117]/80"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Следующее фото"
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0d1117]/60 text-ink backdrop-blur-md transition-colors hover:bg-[#0d1117]/80"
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
              <span className="badge border-white/10 bg-[#0d1117]/70 text-ink-2 backdrop-blur-md">
                <Trophy size={10} />
                <span className="tnum">{matchScore}% совпадение</span>
              </span>
            </div>
            <h2 className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {university.nameRu}
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-3">{university.name}</p>
          </div>
        </div>

        <div className="space-y-7 px-5 py-6">
          {/* Quick facts */}
          <div className="grid grid-cols-2 gap-2.5">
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
                  className="rounded-[10px] border border-line bg-white/[0.02] px-3.5 py-3"
                >
                  <div className="flex items-center gap-1.5 text-ink-3">
                    <Icon size={12} />
                    <span className="text-[10px] uppercase tracking-[0.12em]">{item.label}</span>
                  </div>
                  <p className="mt-1.5 truncate text-[12.5px] font-medium text-ink">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Rank + tuition */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[10px] border border-line bg-white/[0.02] px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-ink-3">
                <Trophy size={12} />
                <span className="text-[10px] uppercase tracking-[0.12em]">QS рейтинг</span>
              </div>
              <p className="metric-value mt-1.5 text-[24px] font-semibold leading-none text-ink">
                #{university.qsRank}
              </p>
            </div>
            <div className="rounded-[10px] border border-line bg-white/[0.02] px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-ink-3">
                <Coins size={12} />
                <span className="text-[10px] uppercase tracking-[0.12em]">Обучение / год</span>
              </div>
              <p className="metric-value mt-1.5 text-[24px] font-semibold leading-none text-ink">
                ${university.tuitionUsd.toLocaleString('en-US')}
              </p>
            </div>
          </div>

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
                  className="rounded-[7px] border border-line bg-white/[0.02] px-2.5 py-1 text-[11px] text-ink-2"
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
                  className="flex items-start gap-2.5 rounded-[10px] border border-line bg-white/[0.02] px-3.5 py-3"
                >
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-safety" />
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
                  className="flex items-start gap-2.5 rounded-[10px] border border-line bg-white/[0.02] px-3.5 py-3"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-line text-safety">
                    <Coins size={12} />
                  </span>
                  <span className="text-[11.5px] leading-relaxed text-ink-2">{grant}</span>
                </div>
              ))}
            </div>
          </section>

          <p className="border-t border-line pt-5 text-[10.5px] leading-relaxed text-ink-3">
            Информация о требованиях и грантах носит справочный характер. Уточняйте
            актуальные данные на официальном сайте университета.
          </p>
        </div>
      </div>
    </div>
  );
}
