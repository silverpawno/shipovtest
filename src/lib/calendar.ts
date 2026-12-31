import type { University } from '@/types';
import { intakeDate, intakeFor } from './costs';

/**
 * Генерация .ics без внешних зависимостей.
 * Один клик — все отслеживаемые дедлайны в календаре (Apple / Google / Outlook).
 */

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toIcsDate(date: Date): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

export interface CalendarEvent {
  uid: string;
  title: string;
  description: string;
  date: Date;
}

export function buildUniversityEvents(universities: University[]): CalendarEvent[] {
  return universities.map((university) => {
    const intake = intakeFor(university.id);
    return {
      uid: `${university.id}-${intake.id}@vector.app`,
      title: `${university.nameRu} · ${intake.label}`,
      description: `Подача заявки: ${university.name} (${university.cityRu}). Обучение $${university.tuitionUsd.toLocaleString('en-US')}/год.`,
      date: intakeDate(intake),
    };
  });
}

export function buildIcs(events: CalendarEvent[], calendarName = 'VECTOR. Дедлайны'): string {
  const now = new Date();
  const stamp = `${toIcsDate(now)}T${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VECTOR.//Admissions Calendar//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(calendarName)}`,
  ];

  events.forEach((event) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${toIcsDate(event.date)}`,
      `DTEND;VALUE=DATE:${toIcsDate(new Date(event.date.getTime() + 86400000))}`,
      `SUMMARY:${escapeIcs(event.title)}`,
      `DESCRIPTION:${escapeIcs(event.description)}`,
      'BEGIN:VALARM',
      'TRIGGER:-P7D',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(event.title)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcs(universities: University[]): void {
  if (typeof window === 'undefined') return;
  const events = buildUniversityEvents(universities);
  const blob = new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'vector-deadlines.ics';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
