import type { University, UniversityMatch, UniversityCategory } from '@/types';
import { universities } from '@/data/universities';

export interface MatchInput {
  gpa: number;
  ieltsScore: number;
  specialty: string;
  desiredCountries: string[];
  financialSituation: string;
  /**
   * Явный годовой бюджет в USD. Если задан — имеет приоритет над
   * финансовой категорией и используется в What-If симуляторе.
   */
  budgetUsd?: number;
  /** Шкала GPA в профиле: 4.0 (по умолчанию) или 5.0. */
  gpaScale?: 4 | 5;
}

export interface MatchFactor {
  key: 'gpa' | 'ielts' | 'specialty' | 'budget';
  label: string;
  points: number;
  max: number;
  detail: string;
}

export interface MatchBreakdown {
  matchScore: number;
  category: UniversityCategory;
  factors: MatchFactor[];
}

const financialCap: Record<string, number> = {
  low: 10000,
  medium: 30000,
  high: 100000,
};

/** Бюджетный потолок: явная сумма важнее категории из анкеты. */
export function budgetCapFor(input: MatchInput): number {
  if (
    typeof input.budgetUsd === 'number' &&
    Number.isFinite(input.budgetUsd) &&
    input.budgetUsd >= 0
  ) {
    return input.budgetUsd;
  }
  return financialCap[input.financialSituation] ?? 100000;
}

/**
 * Приведение GPA к 4.0-шкале. Профиль может быть заполнен в 5.0-шкале —
 * без нормализации шансы на западе завышались бы.
 */
export function normalizeGpa(gpa: number, scale: 4 | 5 = 4): number {
  if (!Number.isFinite(gpa) || gpa <= 0) return 0;
  const normalized = scale === 5 ? gpa * 0.8 : gpa;
  return Math.min(4.5, Math.round(normalized * 100) / 100);
}

export function categoryFromScore(matchScore: number): UniversityCategory {
  if (matchScore >= 75) return 'Safety';
  if (matchScore >= 55) return 'Target';
  return 'Reach';
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Единая формула шанса поступления: GPA 40 + IELTS 30 + направление 15 + бюджет 15.
 * Возвращает и итоговый балл, и разбивку по факторам для карточки университета.
 */
export function estimateMatchBreakdown(
  university: University,
  input: MatchInput
): MatchBreakdown {
  const cap = budgetCapFor(input);

  const effectiveGpa = normalizeGpa(input.gpa, input.gpaScale ?? 4);
  const gpaRatio = university.minGpa > 0 ? Math.min(effectiveGpa / university.minGpa, 1) : 1;
  const gpaPoints = gpaRatio * 40;

  const ieltsRatio =
    university.minIelts > 0 ? Math.min(input.ieltsScore / university.minIelts, 1) : 1;
  const ieltsPoints = ieltsRatio * 30;

  const specialty = input.specialty.toLowerCase();
  const specialtyMatch =
    specialty.length > 0 &&
    university.specialtiesRu.some(
      (item) =>
        item.toLowerCase().includes(specialty) || specialty.includes(item.toLowerCase())
    );

  // Стоимость выше потолка — это не «немного хуже», а другой сценарий:
  // такая программа не может считаться «Запасом» при ограниченном бюджете.
  const overBudget = university.tuitionUsd > cap;
  const budgetRatio = cap > 0 ? university.tuitionUsd / cap : Number.POSITIVE_INFINITY;
  const financialFit = overBudget
    ? Math.max(0, 15 - (university.tuitionUsd - cap) / 2500)
    : 15;

  const factors: MatchFactor[] = [
    {
      key: 'gpa',
      label: 'GPA',
      points: round1(gpaPoints),
      max: 40,
      detail: `ваш ${input.gpa.toFixed(2)} (${input.gpaScale ?? 4}.0) → ${effectiveGpa.toFixed(2)} / 4.0 · нужно ${university.minGpa.toFixed(2)}`,
    },
    {
      key: 'ielts',
      label: 'IELTS',
      points: round1(ieltsPoints),
      max: 30,
      detail: `ваш ${input.ieltsScore.toFixed(1)} · нужно ${university.minIelts.toFixed(1)}`,
    },
    {
      key: 'specialty',
      label: 'Направление',
      points: specialtyMatch ? 15 : 0,
      max: 15,
      detail: specialtyMatch ? 'совпадает с программой' : 'нет прямого совпадения',
    },
    {
      key: 'budget',
      label: 'Бюджет',
      points: round1(financialFit),
      max: 15,
      detail: overBudget
        ? `дороже лимита на $${(university.tuitionUsd - cap).toLocaleString('en-US')} · категория ограничена`
        : `$${university.tuitionUsd.toLocaleString('en-US')} / год при лимите $${cap.toLocaleString('en-US')}`,
    },
  ];

  // Жёсткий потолок по доступности: «Запас» невозможен, если обучение
  // существенно дороже выбранного бюджета.
  const scoreCeiling = budgetRatio > 1.5 ? 52 : budgetRatio > 1 ? 72 : 100;

  const matchScore = Math.round(
    Math.min(
      factors.reduce((sum, factor) => sum + factor.points, 0),
      scoreCeiling,
      100
    )
  );

  return { matchScore, category: categoryFromScore(matchScore), factors };
}

export function estimateUniversityMatch(
  university: University,
  input: MatchInput
): { matchScore: number; category: UniversityCategory } {
  const { matchScore, category } = estimateMatchBreakdown(university, input);
  return { matchScore, category };
}

export function matchUniversities(input: MatchInput): UniversityMatch[] {
  const scored = universities
    .filter(
      (university) =>
        input.desiredCountries.length === 0 ||
        input.desiredCountries.includes(university.country)
    )
    .map((university) => {
      const { matchScore, category } = estimateUniversityMatch(university, input);
      return { ...university, matchScore, category };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return scored.slice(0, 12);
}

/**
 * Считает распределение по тирам для What-If симулятора и Share-карточки.
 * Учитывает и страны, и бюджет — без «слепого» смешивания дешёвых и дорогих
 * программ в одной категории.
 */
export function summarizeTiers(
  input: MatchInput,
  source: University[] = universities
): { tiers: Record<UniversityCategory, number>; average: number; total: number } {
  const scoped = source.filter(
    (university) =>
      input.desiredCountries.length === 0 || input.desiredCountries.includes(university.country)
  );

  const tiers: Record<UniversityCategory, number> = { Safety: 0, Target: 0, Reach: 0 };
  let sum = 0;

  scoped.forEach((university) => {
    const { matchScore, category } = estimateUniversityMatch(university, input);
    tiers[category] += 1;
    sum += matchScore;
  });

  return {
    tiers,
    average: scoped.length > 0 ? Math.round(sum / scoped.length) : 0,
    total: scoped.length,
  };
}

/**
 * Стабильный набор шагов поступления. Заголовки используются как ключи
 * дедупликации, поэтому обновление подбора никогда не стирает отметки.
 */
export function generateChecklist(input: MatchInput): Array<{
  title: string;
  description: string;
  deadline: string;
  category: string;
}> {
  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const items: Array<{ title: string; description: string; deadline: string; category: string }> = [
    {
      title: 'Подготовить и перевести аттестат и табель',
      description: 'Соберите аттестат и официальные табели оценок. Заверьте и переведите на английский язык.',
      deadline: addDays(45),
      category: 'Documents',
    },
    {
      title: 'Написать мотивационное письмо',
      description: 'Адаптируйте письмо под выбранную специальность и целевые университеты.',
      deadline: addDays(30),
      category: 'Documents',
    },
    {
      title: `Записаться на экзамен IELTS (текущий: ${input.ieltsScore})`,
      description: 'Зарегистрируйтесь на тест IELTS. Большинство программ требуют минимум 6.5.',
      deadline: addDays(21),
      category: 'Tests',
    },
    {
      title: 'Запросить 2–3 рекомендательных письма',
      description: 'Попросите преподавателей, которые хорошо вас знают, подготовить рекомендации.',
      deadline: addDays(35),
      category: 'Documents',
    },
    {
      title: 'Подготовить паспорт (срок 18+ мес)',
      description: 'Убедитесь, что загранпаспорт действует минимум 18 месяцев после начала обучения.',
      deadline: addDays(14),
      category: 'Documents',
    },
    {
      title: 'Подать заявки в 3–5 университетов',
      description: 'Отправьте заявки в программы категорий «Запас», «Цель» и «Мечта».',
      deadline: addDays(60),
      category: 'Applications',
    },
    {
      title: 'Подготовить финансовые документы',
      description: 'Соберите справки о доходах, спонсорские письма и банковские выписки для визы.',
      deadline: addDays(50),
      category: 'Finance',
    },
    {
      title: 'Подать заявки на гранты и стипендии',
      description: 'Найдите и подайте заявки на релевантные государственные и университетские стипендии.',
      deadline: addDays(40),
      category: 'Finance',
    },
    {
      title: 'Оформить студенческую визу',
      description: 'После зачисления подайте документы на студенческую визу в посольстве страны обучения.',
      deadline: addDays(75),
      category: 'Applications',
    },
  ];

  return items;
}

/**
 * Возвращает только те шаги, которых ещё нет у пользователя.
 * Сохраняет is_completed для существующих записей.
 */
export function pendingChecklistItems(
  existingTitles: Iterable<string>,
  input: MatchInput
): ReturnType<typeof generateChecklist> {
  const existing = new Set(existingTitles);
  return generateChecklist(input).filter((item) => !existing.has(item.title));
}
