import { useEffect, useState } from 'react';
import { universities as baseUniversities } from '@/data/universities';
import type { University } from '@/types';

/**
 * Слой «живых» данных университета.
 *
 * Админка правит tuition / QS / дедлайн-заметку / гранты без редеплоя —
 * правки лежат в localStorage и накладываются поверх базового каталога.
 * Счётчики просмотров питают системную аналитику (most-viewed universities).
 */

const OVERRIDES_KEY = 'vector-university-overrides';
const VIEWS_KEY = 'vector-university-views';
const UPDATE_EVENT = 'vector-universities-updated';

export interface UniversityOverride {
  tuitionUsd?: number;
  qsRank?: number;
  minGpa?: number;
  minIelts?: number;
  deadlineNote?: string;
  grants?: string[];
}

export type UniversityOverrideMap = Record<string, UniversityOverride>;

export function loadOverrides(): UniversityOverrideMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as UniversityOverrideMap) : {};
  } catch {
    return {};
  }
}

export function saveOverride(universityId: string, patch: UniversityOverride): UniversityOverrideMap {
  const next = { ...loadOverrides(), [universityId]: { ...loadOverrides()[universityId], ...patch } };
  try {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(next));
  } catch {
    // ignore quota
  }
  window.dispatchEvent(new Event(UPDATE_EVENT));
  return next;
}

export function clearOverride(universityId: string): UniversityOverrideMap {
  const next = { ...loadOverrides() };
  delete next[universityId];
  try {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(UPDATE_EVENT));
  return next;
}

export function applyOverrides(
  base: University[],
  overrides: UniversityOverrideMap
): University[] {
  if (Object.keys(overrides).length === 0) return base;
  return base.map((university) => {
    const patch = overrides[university.id];
    if (!patch) return university;
    return {
      ...university,
      tuitionUsd: patch.tuitionUsd ?? university.tuitionUsd,
      qsRank: patch.qsRank ?? university.qsRank,
      minGpa: patch.minGpa ?? university.minGpa,
      minIelts: patch.minIelts ?? university.minIelts,
      grants: patch.grants ?? university.grants,
      deadlineNote: patch.deadlineNote ?? university.deadlineNote,
    };
  });
}

/** Каталог с учётом правок админки, реактивный к изменениям. */
export function useUniversities(): University[] {
  const [universities, setUniversities] = useState<University[]>(() =>
    applyOverrides(baseUniversities, loadOverrides())
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const refresh = () => setUniversities(applyOverrides(baseUniversities, loadOverrides()));
    window.addEventListener(UPDATE_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(UPDATE_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return universities;
}

/* ------------------------------------------------------------------ */
/* Просмотры карточек — «most-viewed universities»                     */
/* ------------------------------------------------------------------ */

export function recordUniversityView(universityId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(VIEWS_KEY);
    const counts = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    counts[universityId] = (counts[universityId] ?? 0) + 1;
    window.localStorage.setItem(VIEWS_KEY, JSON.stringify(counts));
  } catch {
    // ignore
  }
}

export function getViewCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VIEWS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export interface ViewedUniversity {
  id: string;
  name: string;
  views: number;
}

export function getTopViewed(limit = 5): ViewedUniversity[] {
  const counts = getViewCounts();
  return Object.entries(counts)
    .map(([id, views]) => {
      const university = baseUniversities.find((item) => item.id === id);
      return { id, name: university?.nameRu ?? id, views };
    })
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}
