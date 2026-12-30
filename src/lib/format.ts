const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

function hashSeed(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/**
 * Детерминированная дата следующего дедлайна для карточки университета.
 * Дата стабильна между рендерами и всегда находится в будущем.
 */
export function deadlineFor(seed: string): Date {
  const variants = [
    { month: 0, day: 15 },
    { month: 1, day: 1 },
    { month: 1, day: 15 },
    { month: 2, day: 1 },
    { month: 2, day: 15 },
  ];
  const variant = variants[hashSeed(seed) % variants.length];
  const now = new Date();
  let date = new Date(now.getFullYear(), variant.month, variant.day, 23, 59, 0);

  if (date.getTime() < now.getTime()) {
    date = new Date(now.getFullYear() + 1, variant.month, variant.day, 23, 59, 0);
  }

  return date;
}

export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatApplicationDeadline(seed: string): string {
  return formatShortDate(deadlineFor(seed));
}

export function daysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return null;
  return Math.ceil((value.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export function formatMoney(usd: number): string {
  return `$${Math.round(usd).toLocaleString('en-US')}`;
}

export function formatGpa(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '—';
}

export function formatIelts(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '—';
}

export function formatBudget(value: string | null | undefined): string {
  const labels: Record<string, string> = {
    low: 'до $10k / год',
    medium: '$10–30k / год',
    high: '$30k+ / год',
  };
  return value ? labels[value] ?? '—' : '—';
}

export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}
