export type ReviewStatus = 'pass' | 'warn' | 'fail';

export interface ResumeCheck {
  label: string;
  status: ReviewStatus;
  hint: string;
}

export interface ResumeReview {
  score: number;
  summary: string;
  checks: ResumeCheck[];
}

const ACTION_WORDS = [
  'led',
  'built',
  'launched',
  'improved',
  'reduced',
  'designed',
  'managed',
  'created',
  'разработал',
  'запустил',
  'увеличил',
  'сократил',
  'руководил',
  'создал',
  'оптимизировал',
  'внедрил',
  'организовал',
];

const SECTION_WORDS = ['опыт', 'образование', 'навыки', 'проект', 'experience', 'education', 'skills', 'project'];

/**
 * Локальный черновой разбор резюме. Не отправляет данные на сервер и
 * используется как быстрый ориентир перед глубокой проверкой.
 */
export function analyzeResume(text: string): ResumeReview {
  const normalized = text.toLowerCase();
  const trimmed = text.trim();
  const length = trimmed.length;
  const words = trimmed.split(/\s+/).filter(Boolean);
  const hasNumbers = /\d/.test(trimmed);
  const actionHits = ACTION_WORDS.filter((word) => normalized.includes(word)).length;
  const sectionHits = SECTION_WORDS.filter((word) => normalized.includes(word)).length;

  const checks: ResumeCheck[] = [
    {
      label: 'Объём и плотность',
      status: length >= 500 ? 'pass' : length >= 220 ? 'warn' : 'fail',
      hint:
        length >= 500
          ? 'Достаточно материала для содержательного разбора.'
          : length >= 220
            ? 'Добавьте 2–3 конкретных результата, чтобы усилить блок опыта.'
            : 'Черновик слишком короткий: опишите минимум один проект и одну измеримую цель.',
    },
    {
      label: 'Результаты в цифрах',
      status: hasNumbers ? 'pass' : 'fail',
      hint: hasNumbers
        ? 'Числа найдены — проверьте, что они показывают именно ваш вклад.'
        : 'Добавьте метрики: размер команды, сроки, проценты улучшения или бюджет.',
    },
    {
      label: 'Глаголы действия',
      status: actionHits >= 2 ? 'pass' : actionHits === 1 ? 'warn' : 'fail',
      hint:
        actionHits >= 2
          ? 'Активные формулировки задают ясный тон.'
          : 'Начинайте пункты с глаголов: «запустил», «сократил», «спроектировал».',
    },
    {
      label: 'Структура разделов',
      status: sectionHits >= 2 ? 'pass' : sectionHits === 1 ? 'warn' : 'fail',
      hint:
        sectionHits >= 2
          ? 'Основные разделы считываются.'
          : 'Разделите текст на «Опыт», «Образование», «Навыки» и «Проекты».',
    },
  ];

  const penalty = checks.reduce((sum, check) => {
    if (check.status === 'fail') return sum + 16;
    if (check.status === 'warn') return sum + 8;
    return sum;
  }, 0);

  const score = Math.max(24, Math.min(96, 96 - penalty + (words.length > 80 ? 4 : 0)));

  return {
    score,
    summary:
      score >= 80
        ? 'Сильная база. Осталось отточить формулировки под конкретную программу.'
        : score >= 60
          ? 'Хороший черновик. Требуются точечные правки по структуре и результатам.'
          : 'Есть что усилить. Начните с измеримых результатов и ясных разделов.',
    checks,
  };
}

export interface EssayDraft {
  title: string;
  paragraphs: Array<{ label: string; text: string }>;
}

/**
 * Собирает структуру эссе и стартовые абзацы. Черновик помогает преодолеть
 * чистый лист, но не подменяет личную историю студента.
 */
export function buildEssayDraft(prompt: string, notes: string): EssayDraft {
  const topic = prompt.trim() || 'Почему эта программа подходит моей цели';
  const detail = notes.trim();
  const anchor = detail.length > 0 ? detail : 'мой академический и профессиональный опыт';

  return {
    title: topic.length > 78 ? `${topic.slice(0, 75)}…` : topic,
    paragraphs: [
      {
        label: '1. Зацепка',
        text: `Начните с конкретного момента, который привёл вас к теме «${topic}». Одна сцена, одна деталь, без общих фраз о «страсти к знаниям».`,
      },
      {
        label: '2. Контекст и выбор',
        text: `Свяжите личную мотивацию с фактами: ${anchor}. Покажите, почему именно эта программа и страна закрывают конкретный пробел в ваших навыках.`,
      },
      {
        label: '3. Доказательство',
        text: 'Приведите один проект, олимпиаду или исследование: ваша роль, ограничения, измеримый результат и вывод, который вы сделали.',
      },
      {
        label: '4. Вклад и будущее',
        text: 'Опишите, что вы привнесёте в кампус и сообщество, и какую задачу хотите решать после выпуска. Закончите мыслью, которая возвращает к началу.',
      },
    ],
  };
}

export function essayDraftToText(draft: EssayDraft): string {
  return [
    draft.title,
    '',
    ...draft.paragraphs.map((paragraph) => `${paragraph.label}\n${paragraph.text}`),
  ].join('\n\n');
}
