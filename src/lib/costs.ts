import type { University } from '@/types';

/**
 * Ориентировочная стоимость жизни в городе (USD / учебный год, 9–10 месяцев).
 * Нужна для честной строки Total Cost в карточке университета: обучение —
 * только половина истории, особенно для США и Великобритании.
 */
const CITY_LIVING_COST: Record<string, number> = {
  Cambridge: 22000,
  Stanford: 24000,
  Berkeley: 23000,
  'New York': 26000,
  'Los Angeles': 23000,
  Boston: 24000,
  Chicago: 21000,
  Toronto: 17000,
  Vancouver: 19000,
  Montreal: 15000,
  'Mexico City': 9000,
  London: 21000,
  Oxford: 19000,
  CambridgeUk: 19000,
  Edinburgh: 17000,
  Manchester: 14000,
  Dublin: 18000,
  Amsterdam: 17000,
  Rotterdam: 16000,
  Berlin: 14000,
  Munich: 15000,
  Heidelberg: 14000,
  Aachen: 13000,
  Zurich: 26000,
  Geneva: 27000,
  Vienna: 15000,
  Paris: 19000,
  Lyon: 15000,
  Stockholm: 17000,
  Copenhagen: 18000,
  Helsinki: 15000,
  Oslo: 20000,
  Milan: 14000,
  Bologna: 13000,
  Rome: 14000,
  Barcelona: 14000,
  Madrid: 13000,
  Lisbon: 12000,
  Prague: 10000,
  Warsaw: 10000,
  Budapest: 9000,
  Krakow: 9000,
  Tallinn: 11000,
  Moscow: 10000,
  'St. Petersburg': 9000,
  Tokyo: 16000,
  Kyoto: 14000,
  Osaka: 14000,
  Seoul: 14000,
  Beijing: 12000,
  Shanghai: 13000,
  'Hong Kong': 19000,
  Singapore: 18000,
  'Kuala Lumpur': 8000,
  Bangkok: 9000,
  Taipei: 12000,
  'New Delhi': 7000,
  Mumbai: 7000,
  Bangalore: 7000,
  Sydney: 20000,
  Melbourne: 19000,
  Brisbane: 17000,
  Auckland: 16000,
  'Tel Aviv': 18000,
  Istanbul: 9000,
  'Abu Dhabi': 14000,
  Dubai: 16000,
};

const COUNTRY_LIVING_COST: Record<string, number> = {
  USA: 22000,
  UK: 18000,
  Germany: 14000,
  Netherlands: 16000,
  Canada: 17000,
  Switzerland: 25000,
  Austria: 14000,
  France: 16000,
  Sweden: 17000,
  Denmark: 18000,
  Finland: 15000,
  Norway: 20000,
  Italy: 13000,
  Spain: 13000,
  Portugal: 11000,
  Czechia: 10000,
  Poland: 9500,
  Hungary: 9000,
  Estonia: 11000,
  Japan: 15000,
  'South Korea': 14000,
  China: 12000,
  Singapore: 18000,
  Malaysia: 8000,
  Thailand: 9000,
  Taiwan: 12000,
  India: 7000,
  Australia: 19000,
  'New Zealand': 16000,
  Israel: 18000,
  Turkey: 9000,
  UAE: 15000,
};

export function livingCostFor(university: University): number {
  const byCity = CITY_LIVING_COST[university.city];
  if (byCity) return byCity;
  return COUNTRY_LIVING_COST[university.country] ?? 12000;
}

export interface CostBreakdown {
  tuition: number;
  living: number;
  total: number;
  scholarshipNote: string;
}

export function costBreakdownFor(university: University): CostBreakdown {
  const living = livingCostFor(university);
  return {
    tuition: university.tuitionUsd,
    living,
    total: university.tuitionUsd + living,
    scholarshipNote:
      university.grants[0] ?? 'Уточните стипендиальные программы на сайте университета.',
  };
}

/** Три «окна» подачи, к которым мы привязываем дедлайны. */
export type IntakeId = 'early' | 'regular' | 'scholarship';

export interface IntakeConfig {
  id: IntakeId;
  label: string;
  short: string;
  month: number;
  day: number;
}

export const INTAKES: IntakeConfig[] = [
  { id: 'early', label: 'Early Action', short: 'EA', month: 10, day: 1 },
  { id: 'regular', label: 'Regular Decision', short: 'RD', month: 0, day: 15 },
  { id: 'scholarship', label: 'Scholarships', short: 'SCH', month: 1, day: 1 },
];

function hashSeed(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Детерминированное окно подачи для университета. */
export function intakeFor(seed: string): IntakeConfig {
  return INTAKES[hashSeed(seed) % INTAKES.length];
}

/** Ближайшая будущая дата окна подачи. */
export function intakeDate(intake: IntakeConfig, now = new Date()): Date {
  let date = new Date(now.getFullYear(), intake.month, intake.day, 23, 59, 0);
  if (date.getTime() < now.getTime()) {
    date = new Date(now.getFullYear() + 1, intake.month, intake.day, 23, 59, 0);
  }
  return date;
}

export function intakeDaysLeft(seed: string, now = new Date()): number {
  const date = intakeDate(intakeFor(seed), now);
  return Math.max(0, Math.ceil((date.getTime() - now.getTime()) / 86400000));
}
