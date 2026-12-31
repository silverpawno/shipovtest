import type { UniversityCategory } from '@/types';
import { getThemeMode } from '@/context/ThemeContext';

/**
 * Публичная «Applicant Card» — органическая вирусная петля.
 * Карточка анонимна (только имя), собирается локально и готова к скриншоту
 * или ссылке в Telegram / Instagram Stories.
 */

export interface ApplicantCardData {
  name: string;
  initials: string;
  countries: string[];
  averageChance: number;
  strength: number;
  tiers: Record<UniversityCategory, number>;
  totalUniversities: number;
  gpa: string;
  ielts: string;
}

interface BuildApplicantCardArgs {
  fullName: string | null | undefined;
  countries: string[];
  averageChance: number;
  strength: number;
  tiers: Record<UniversityCategory, number>;
  totalUniversities: number;
  gpa: string;
  ielts: string;
}

export function buildApplicantCardData({
  fullName,
  countries,
  averageChance,
  strength,
  tiers,
  totalUniversities,
  gpa,
  ielts,
}: BuildApplicantCardArgs): ApplicantCardData {
  const safeName = (fullName || 'Абитуриент VECTOR').trim();
  const initials = safeName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return {
    name: safeName,
    initials: initials || 'V',
    countries: countries.slice(0, 5),
    averageChance,
    strength,
    tiers,
    totalUniversities,
    gpa,
    ielts,
  };
}

function toBase64Url(value: string): string {
  if (typeof window === 'undefined') return '';
  const encoded = window.btoa(unescape(encodeURIComponent(value)));
  return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function encodeApplicantLink(data: ApplicantCardData): string {
  if (typeof window === 'undefined') return '';
  const payload = toBase64Url(
    JSON.stringify({
      n: data.name,
      c: data.countries,
      a: data.averageChance,
      s: data.strength,
      t: data.tiers,
    })
  );
  return `${window.location.origin}/?card=${payload}`;
}

/** Декодирует публичную ссылку Applicant Card (для вирусного лендинга). */
export function decodeApplicantLink(search: string): ApplicantCardData | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('card');
    if (!raw) return null;
    const normalized = raw.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const json = decodeURIComponent(escape(window.atob(padded)));
    const parsed = JSON.parse(json) as {
      n?: string;
      c?: string[];
      a?: number;
      s?: number;
      t?: Record<UniversityCategory, number>;
    };

    return {
      name: parsed.n || 'Абитуриент VECTOR',
      initials: (parsed.n || 'V').slice(0, 1).toUpperCase(),
      countries: parsed.c ?? [],
      averageChance: parsed.a ?? 0,
      strength: parsed.s ?? 0,
      tiers: {
        Safety: parsed.t?.Safety ?? 0,
        Target: parsed.t?.Target ?? 0,
        Reach: parsed.t?.Reach ?? 0,
      },
      totalUniversities:
        (parsed.t?.Safety ?? 0) + (parsed.t?.Target ?? 0) + (parsed.t?.Reach ?? 0),
      gpa: '—',
      ielts: '—',
    };
  } catch {
    return null;
  }
}

export async function copyText(value: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function applicantCardToText(data: ApplicantCardData): string {
  return [
    `VECTOR. — ${data.name}`,
    `Средний шанс: ${data.averageChance}% · Сила профиля: ${data.strength}%`,
    `Запас ${data.tiers.Safety} · Цель ${data.tiers.Target} · Мечта ${data.tiers.Reach}`,
    data.countries.length ? `Страны: ${data.countries.join(', ')}` : 'Страны: не выбраны',
    'Поступление без догадок — vector.app',
  ].join('\n');
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let cursorY = y;
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      context.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = candidate;
    }
  });
  if (line) {
    context.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

/**
 * Рисует карточку 1080×1350 и скачивает PNG.
 * Семантика цвета повторяет активную тему: MONO — только люминанс,
 * COLOR — изумруд / янтарь / электрик.
 */
export function downloadApplicantCard(data: ApplicantCardData): void {
  if (typeof document === 'undefined') return;
  const color = getThemeMode() === 'color';
  const width = 1080;
  const height = 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return;

  const palette = color
    ? {
        bg: '#0B0F19',
        line: 'rgba(245,245,240,0.14)',
        text: '#F5F5F0',
        muted: '#7C8598',
        safety: '#10B981',
        target: '#F59E0B',
        reach: '#3B82F6',
      }
    : {
        bg: '#0A0A0C',
        line: 'rgba(245,245,240,0.14)',
        text: '#F5F5F0',
        muted: '#7A7A82',
        safety: '#F5F5F0',
        target: '#A9A9A3',
        reach: '#6F6F77',
      };

  context.fillStyle = palette.bg;
  context.fillRect(0, 0, width, height);

  const pad = 84;

  // Верхняя служебная строка
  context.fillStyle = palette.muted;
  context.font = '500 20px Inter, Arial, sans-serif';
  context.fillText('VECTOR. / APPLICANT DOSSIER', pad, 120);
  context.textAlign = 'right';
  context.fillText('2026', width - pad, 120);
  context.textAlign = 'left';

  context.fillStyle = palette.text;
  context.font = '700 76px "Space Grotesk", Inter, Arial, sans-serif';
  const nameBottom = wrapText(context, data.name, pad, 240, width - pad * 2, 84);

  context.strokeStyle = palette.line;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(pad, nameBottom + 30);
  context.lineTo(width - pad, nameBottom + 30);
  context.stroke();

  // Ключевые метрики
  const metrics = [
    { label: 'СРЕДНИЙ ШАНС', value: `${data.averageChance}%` },
    { label: 'СИЛА ПРОФИЛЯ', value: `${data.strength}%` },
    { label: 'ВУЗОВ В ПОДБОРЕ', value: String(data.totalUniversities) },
  ];
  const metricTop = nameBottom + 90;
  metrics.forEach((metric, index) => {
    const x = pad + index * ((width - pad * 2) / 3);
    context.fillStyle = palette.muted;
    context.font = '500 17px Inter, Arial, sans-serif';
    context.fillText(metric.label, x, metricTop);
    context.fillStyle = palette.text;
    context.font = '700 62px "Space Grotesk", Inter, Arial, sans-serif';
    context.fillText(metric.value, x, metricTop + 72);
  });

  // Разбивка по тирам
  const tiers: Array<{ key: UniversityCategory; label: string; color: string }> = [
    { key: 'Safety', label: 'ЗАПАС', color: palette.safety },
    { key: 'Target', label: 'ЦЕЛЬ', color: palette.target },
    { key: 'Reach', label: 'МЕЧТА', color: palette.reach },
  ];
  let tierTop = metricTop + 170;
  context.strokeStyle = palette.line;
  context.beginPath();
  context.moveTo(pad, tierTop - 44);
  context.lineTo(width - pad, tierTop - 44);
  context.stroke();

  tiers.forEach((tier) => {
    context.fillStyle = tier.color;
    context.fillRect(pad, tierTop - 12, 10, 10);
    context.fillStyle = palette.text;
    context.font = '500 24px Inter, Arial, sans-serif';
    context.fillText(tier.label, pad + 26, tierTop);
    context.textAlign = 'right';
    context.font = '700 34px "Space Grotesk", Inter, Arial, sans-serif';
    context.fillText(String(data.tiers[tier.key]), width - pad, tierTop + 4);
    context.textAlign = 'left';

    context.strokeStyle = palette.line;
    context.beginPath();
    context.moveTo(pad, tierTop + 34);
    context.lineTo(width - pad, tierTop + 34);
    context.stroke();
    tierTop += 78;
  });

  // Профиль и страны
  context.fillStyle = palette.muted;
  context.font = '500 17px Inter, Arial, sans-serif';
  context.fillText('GPA', pad, tierTop + 46);
  context.fillText('IELTS', pad + 200, tierTop + 46);
  context.fillStyle = palette.text;
  context.font = '600 30px Inter, Arial, sans-serif';
  context.fillText(data.gpa, pad, tierTop + 86);
  context.fillText(data.ielts, pad + 200, tierTop + 86);

  context.fillStyle = palette.muted;
  context.font = '500 17px Inter, Arial, sans-serif';
  context.fillText('ЦЕЛЕВЫЕ СТРАНЫ', pad, tierTop + 150);
  context.fillStyle = palette.text;
  context.font = '500 26px Inter, Arial, sans-serif';
  wrapText(
    context,
    data.countries.length ? data.countries.join(' · ') : 'Европа · Азия · Северная Америка',
    pad,
    tierTop + 190,
    width - pad * 2,
    36
  );

  // Подвал
  context.fillStyle = palette.muted;
  context.font = '500 18px Inter, Arial, sans-serif';
  context.fillText('ПОСТУПЛЕНИЕ БЕЗ ДОГАДОК', pad, height - 70);
  context.textAlign = 'right';
  context.fillText('vector.app', width - pad, height - 70);
  context.textAlign = 'left';

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `vector-applicant-${data.name.toLowerCase().replace(/\s+/g, '-')}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
