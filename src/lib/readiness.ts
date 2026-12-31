import type { ReadinessState, WeeklyTask } from '@/types';

/**
 * Еженедельный трекер готовности: не статичный чек-лист, а живые микро-цели,
 * которые усиливают профиль и поддерживают streak. Состояние хранится локально
 * и привязано к ISO-неделе.
 */

const STORAGE_KEY = 'vector-readiness';

export const WEEKLY_TASKS: WeeklyTask[] = [
  { id: 'draft-upload', label: 'Загрузить черновик эссе', hint: 'Даже сырой текст лучше пустой страницы' },
  { id: 'project-add', label: 'Добавить проект в портфолио', hint: 'Роль, срок, измеримый результат' },
  { id: 'essay-revision', label: 'Зафиксировать правку эссе', hint: 'Одна итерация — один шаг вперёд' },
  { id: 'documents-sync', label: 'Обновить документы', hint: 'Проверьте статусы в Application Vault' },
  { id: 'deadline-check', label: 'Сверить ближайший дедлайн', hint: 'Окно подачи и стипендии' },
];

export function isoWeekKey(date = new Date()): string {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function previousWeekKey(date = new Date()): string {
  const previous = new Date(date);
  previous.setDate(previous.getDate() - 7);
  return isoWeekKey(previous);
}

export function defaultReadiness(): ReadinessState {
  return {
    weekKey: isoWeekKey(),
    completed: [],
    streak: 0,
    lastCompletedWeek: null,
  };
}

export function loadReadiness(): ReadinessState {
  if (typeof window === 'undefined') return defaultReadiness();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultReadiness();
    const parsed = JSON.parse(raw) as ReadinessState;
    const currentWeek = isoWeekKey();

    // Новая неделя — обнуляем прогресс, streak сохраняем.
    if (parsed.weekKey !== currentWeek) {
      const isBroken = parsed.lastCompletedWeek !== previousWeekKey();
      const next: ReadinessState = {
        weekKey: currentWeek,
        completed: [],
        streak: isBroken ? 0 : parsed.streak,
        lastCompletedWeek: parsed.lastCompletedWeek ?? null,
      };
      persist(next);
      return next;
    }
    return parsed;
  } catch {
    return defaultReadiness();
  }
}

export function persist(state: ReadinessState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function toggleReadinessTask(
  state: ReadinessState,
  taskId: string
): { state: ReadinessState; justCompletedWeek: boolean } {
  const completed = state.completed.includes(taskId)
    ? state.completed.filter((id) => id !== taskId)
    : [...state.completed, taskId];

  const allDone = completed.length === WEEKLY_TASKS.length;
  let { streak, lastCompletedWeek } = state;
  let justCompletedWeek = false;

  if (allDone && lastCompletedWeek !== state.weekKey) {
    const continues = lastCompletedWeek === previousWeekKey();
    streak = continues ? streak + 1 : 1;
    lastCompletedWeek = state.weekKey;
    justCompletedWeek = true;
  }

  if (!allDone && lastCompletedWeek === state.weekKey) {
    // Отмена задачи разрывает текущую неделю, но не обнуляет историю.
    lastCompletedWeek = previousWeekKey();
    streak = Math.max(0, streak - 1);
  }

  const next: ReadinessState = {
    ...state,
    completed,
    streak,
    lastCompletedWeek,
  };
  persist(next);
  return { state: next, justCompletedWeek };
}

export function weeklyProgress(state: ReadinessState): number {
  return Math.round((state.completed.length / WEEKLY_TASKS.length) * 100);
}
