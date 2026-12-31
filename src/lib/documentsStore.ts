import type { DocumentStatus, VaultDocument } from '@/types';

/**
 * Application Vault: централизованное хранение всех артефактов поступления.
 * Пока без серверной миграции — данные лежат в localStorage, но структура
 * полностью готова к переносу в таблицу `vault_documents`.
 */

const STORAGE_KEY = 'vector-vault-documents';

export const DOCUMENT_STATUS_META: Record<
  DocumentStatus,
  { label: string; badge: string; dot: string }
> = {
  draft: { label: 'Черновик', badge: 'badge-neutral', dot: 'bg-ink-3' },
  review: { label: 'На проверке', badge: 'badge-target', dot: 'bg-target' },
  ready: { label: 'Готово', badge: 'badge-safety', dot: 'bg-safety' },
  sent: { label: 'Отправлено', badge: 'badge-accent', dot: 'bg-accent' },
};

export const DOCUMENT_CATEGORY_LABEL: Record<VaultDocument['category'], string> = {
  Identity: 'Личное',
  Academic: 'Академическое',
  Tests: 'Тесты',
  Essays: 'Эссе / SOP',
  Recommendations: 'Рекомендации',
};

export const DEFAULT_DOCUMENTS: VaultDocument[] = [
  {
    id: 'passport',
    title: 'Загранпаспорт',
    category: 'Identity',
    status: 'draft',
    versionNote: 'Проверить срок действия: минимум 18 месяцев после старта учёбы.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'transcript',
    title: 'Аттестат и табель',
    category: 'Academic',
    status: 'draft',
    versionNote: 'Нужен нотариальный перевод на английский.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ielts',
    title: 'Сертификат IELTS',
    category: 'Tests',
    status: 'draft',
    versionNote: 'Целевой балл — 6.5+.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cv',
    title: 'CV / Resume',
    category: 'Academic',
    status: 'draft',
    versionNote: 'Один экран, измеримые результаты, глаголы действия.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'recommendation-1',
    title: 'Рекомендательное письмо №1',
    category: 'Recommendations',
    status: 'draft',
    versionNote: 'Преподаватель профильного предмета.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'recommendation-2',
    title: 'Рекомендательное письмо №2',
    category: 'Recommendations',
    status: 'draft',
    versionNote: 'Наставник проекта или олимпиады.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'recommendation-3',
    title: 'Рекомендательное письмо №3',
    category: 'Recommendations',
    status: 'draft',
    versionNote: 'Опционально: работодатель или волонтёрская организация.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'motivation-general',
    title: 'Мотивационное письмо (общий каркас)',
    category: 'Essays',
    status: 'draft',
    versionNote: 'Основа для адаптации под каждый университет.',
    deadline: null,
    universityId: null,
    updatedAt: new Date().toISOString(),
  },
];

export function loadDocuments(): VaultDocument[] {
  if (typeof window === 'undefined') return DEFAULT_DOCUMENTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DOCUMENTS;
    const parsed = JSON.parse(raw) as VaultDocument[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DOCUMENTS;
  } catch {
    return DEFAULT_DOCUMENTS;
  }
}

export function saveDocuments(documents: VaultDocument[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
  } catch {
    // ignore quota
  }
}

export function documentsForUniversity(universityId: string): VaultDocument[] {
  return loadDocuments().filter((document) => document.universityId === universityId);
}

export function documentReadiness(documents: VaultDocument[]): number {
  if (documents.length === 0) return 0;
  const weight: Record<DocumentStatus, number> = { draft: 0.25, review: 0.6, ready: 0.9, sent: 1 };
  const total = documents.reduce((sum, document) => sum + weight[document.status], 0);
  return Math.round((total / documents.length) * 100);
}
