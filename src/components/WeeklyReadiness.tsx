import { useMemo, useState } from 'react';
import { Check, Circle, Flame } from 'lucide-react';
import type { ReadinessState } from '../types';
import {
  WEEKLY_TASKS,
  loadReadiness,
  toggleReadinessTask,
  weeklyProgress,
} from '../lib/readiness';

interface WeeklyReadinessProps {
  baseStrength: number;
  onAction?: (taskId: string) => void;
}

/**
 * Живой недельный трекер вместо статичного чек-листа.
 * Каждое действие двигает «Силу профиля» и поддерживает streak.
 */
export default function WeeklyReadiness({ baseStrength, onAction }: WeeklyReadinessProps) {
  const [state, setState] = useState<ReadinessState>(() => loadReadiness());
  const [flashKey, setFlashKey] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const progress = weeklyProgress(state);
  const strength = Math.min(100, baseStrength + Math.round(progress * 0.12));

  const taskDone = useMemo(() => new Set(state.completed), [state.completed]);

  const handleToggle = (taskId: string) => {
    const result = toggleReadinessTask(state, taskId);
    setState(result.state);
    setFlashKey((current) => current + 1);
    onAction?.(taskId);

    if (result.justCompletedWeek) {
      setMessage(`Неделя закрыта. Streak: ${result.state.streak}.`);
    } else if (result.state.completed.includes(taskId)) {
      setMessage('Профиль усилен — прогресс обновлён.');
    } else {
      setMessage(null);
    }

    window.setTimeout(() => setMessage(null), 2600);
  };

  return (
    <section className="panel p-5" aria-label="Недельный трекер готовности">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Недельный трекер
          </h2>
          <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-ink-3">
            микро-цели этой недели
          </p>
        </div>
        <div className="flex items-center gap-1.5 border border-line px-2 py-1">
          <Flame size={12} className={state.streak > 0 ? 'text-target' : 'text-ink-3'} />
          <span className="tnum text-[12px] font-semibold text-ink">{state.streak}</span>
          <span className="text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
            {state.streak === 1 ? 'неделя' : 'недель'}
          </span>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[9px] uppercase tracking-[0.14em] text-ink-3">Сила профиля</span>
          <span key={flashKey} className="metric-value tnum text-[18px] font-semibold text-ink animate-flash">
            {strength}%
          </span>
        </div>
        <div
          className="mt-2 h-[3px] w-full bg-line"
          role="progressbar"
          aria-valuenow={strength}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-ink transition-all duration-500 ease-out"
            style={{ width: `${strength}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[9.5px] text-ink-3">
          <span>
            {state.completed.length}/{WEEKLY_TASKS.length} микро-целей
          </span>
          <span>{progress}% недели</span>
        </div>
      </div>

      <div className="mt-4 space-y-1 border-t border-line pt-3">
        {WEEKLY_TASKS.map((task) => {
          const done = taskDone.has(task.id);
          return (
            <button
              key={task.id}
              type="button"
              onClick={() => handleToggle(task.id)}
              aria-pressed={done}
              className="group flex w-full items-start gap-2.5 px-1 py-1.5 text-left transition-colors hover:bg-white/[0.03]"
            >
              <span className={`mt-0.5 shrink-0 ${done ? 'text-safety' : 'text-ink-3'}`}>
                {done ? <Check size={15} /> : <Circle size={15} />}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-[11px] leading-snug ${
                    done ? 'text-ink-3 line-through' : 'text-ink-2'
                  }`}
                >
                  {task.label}
                </span>
                {!done && (
                  <span className="mt-0.5 block text-[9.5px] leading-snug text-ink-3">
                    {task.hint}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p
        aria-live="polite"
        className={`mt-2 min-h-[14px] text-[9.5px] leading-snug tracking-[0.04em] ${
          message ? 'text-safety' : 'text-ink-3'
        }`}
      >
        {message ?? 'Закройте все микро-цели, чтобы продлить streak.'}
      </p>
    </section>
  );
}
