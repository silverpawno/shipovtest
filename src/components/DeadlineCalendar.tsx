import { useMemo } from 'react';
import { CalendarPlus, ChevronRight } from 'lucide-react';
import type { University } from '../types';
import { INTAKES, intakeDate, intakeFor } from '../lib/costs';
import { downloadIcs } from '../lib/calendar';
import { daysUntil, formatShortDate } from '../lib/format';

interface DeadlineCalendarProps {
  universities: University[];
  onOpenUniversity?: (universityId: string) => void;
  compact?: boolean;
}

function countdownClass(days: number): string {
  if (days <= 14) return 'text-target';
  if (days <= 30) return 'text-ink-2';
  return 'text-ink-3';
}

function countdownLabel(days: number): string {
  if (days === 0) return 'сегодня';
  return `${days} дн.`;
}

/**
 * Умные дедлайны: вузы сгруппированы по окнам подачи
 * (Early Action / Regular / Scholarships) с countdown-бейджами.
 * Один клик — экспорт всех дат в .ics.
 */
export default function DeadlineCalendar({
  universities,
  onOpenUniversity,
  compact = false,
}: DeadlineCalendarProps) {
  const groups = useMemo(() => {
    return INTAKES.map((intake) => {
      const items = universities
        .filter((university) => intakeFor(university.id).id === intake.id)
        .map((university) => ({
          university,
          date: intakeDate(intake),
          days: Math.max(0, daysUntil(intakeDate(intake)) ?? 0),
        }))
        .sort((a, b) => a.days - b.days);
      return { intake, items };
    });
  }, [universities]);

  const totalTracked = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <section className="panel p-5" aria-label="Умные дедлайны">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Умные дедлайны
          </h2>
          <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-ink-3">
            {totalTracked} дат · окна подачи и стипендии
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadIcs(universities)}
          disabled={universities.length === 0}
          className="btn-secondary btn-sm"
          title="Экспортировать все дедлайны в календарь"
        >
          <CalendarPlus size={13} />
          Экспорт .ics
        </button>
      </div>

      <div className={`mt-4 grid gap-3 ${compact ? '' : 'md:grid-cols-3'}`}>
        {groups.map(({ intake, items }) => (
          <div key={intake.id} className="border border-line px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="badge badge-neutral">{intake.label}</span>
              <span className="tnum text-[10px] text-ink-3">{items.length}</span>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {items.length === 0 ? (
                <p className="py-2 text-[10.5px] leading-relaxed text-ink-3">
                  Нет программ в этом окне.
                </p>
              ) : (
                items.slice(0, compact ? 2 : 4).map(({ university, date, days }) => (
                  <button
                    key={university.id}
                    type="button"
                    onClick={() => onOpenUniversity?.(university.id)}
                    className="group flex w-full items-center justify-between gap-2 border border-transparent px-1 py-1 text-left transition-colors hover:border-line hover:bg-white/[0.03]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[10.5px] text-ink-2 group-hover:text-ink">
                        {university.nameRu}
                      </span>
                      <span className="text-[9px] uppercase tracking-[0.1em] text-ink-3">
                        {formatShortDate(date)}
                      </span>
                    </span>
                    <span className={`tnum shrink-0 text-[10px] ${countdownClass(days)}`}>
                      {countdownLabel(days)}
                    </span>
                  </button>
                ))
              )}
            </div>

            {items.length > (compact ? 2 : 4) && (
              <p className="mt-1.5 text-[9px] uppercase tracking-[0.1em] text-ink-3">
                ещё {items.length - (compact ? 2 : 4)}
              </p>
            )}
          </div>
        ))}
      </div>

      {!compact && (
        <p className="mt-3 flex items-center gap-1 text-[9.5px] uppercase tracking-[0.1em] text-ink-3">
          <ChevronRight size={11} />
          Даты ориентировочные — сверяйте с порталом университета
        </p>
      )}
    </section>
  );
}
