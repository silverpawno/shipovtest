import { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Database,
  Eye,
  Flag,
  LogOut,
  Pin,
  PinOff,
  RefreshCw,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import type { CommunityThread, University } from '../types';
import { COMMUNITY_SEED } from '../data/communitySeed';
import {
  clearOverride,
  getTopViewed,
  getViewCounts,
  loadOverrides,
  saveOverride,
  useUniversities,
} from '../lib/universityStore';
import { useLocalStorage } from '../hooks/useLocalStorage';
import VectorLogo from './VectorLogo';
import ThemeToggle from './ThemeToggle';

type AdminTab = 'moderation' | 'universities' | 'analytics';

const ADMIN_SESSION_KEY = 'vector-admin-session';
const METRICS_KEY = 'vector-admin-metrics';
const MILESTONE_TARGET = 200;

interface AdminMetrics {
  totalUsers: number;
  weeklyActive: number;
  updatedAt: string | null;
}

function readMetrics(): AdminMetrics {
  if (typeof window === 'undefined') return { totalUsers: 0, weeklyActive: 0, updatedAt: null };
  try {
    const raw = window.localStorage.getItem(METRICS_KEY);
    return raw
      ? (JSON.parse(raw) as AdminMetrics)
      : { totalUsers: 0, weeklyActive: 0, updatedAt: null };
  } catch {
    return { totalUsers: 0, weeklyActive: 0, updatedAt: null };
  }
}

/**
 * Скрытая админка /admin. Не появляется в пользовательской навигации.
 * Доступ по коду (VITE_ADMIN_CODE) с сохранением сессии в localStorage.
 */
export default function AdminPanel() {
  const [granted, setGranted] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(ADMIN_SESSION_KEY) === '1';
  });
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('moderation');

  const expectedCode =
    (import.meta.env.VITE_ADMIN_CODE as string | undefined) || 'VECTOR-ADMIN';

  const submitCode = () => {
    if (code.trim() === expectedCode) {
      window.localStorage.setItem(ADMIN_SESSION_KEY, '1');
      setGranted(true);
      setError(null);
    } else {
      setError('Неверный код доступа');
    }
  };

  if (!granted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-5">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3">
            <VectorLogo markSize={30} wordmarkClassName="text-[19px]" />
            <span className="badge badge-neutral">admin</span>
          </div>

          <form
            className="panel mt-8 px-5 py-5"
            onSubmit={(event) => {
              event.preventDefault();
              submitCode();
            }}
          >
            <h1 className="font-display text-[17px] font-semibold tracking-[-0.03em] text-ink">
              Служебный доступ
            </h1>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-3">
              Раздел скрыт от обычной навигации. Введите код администратора.
            </p>

            <label htmlFor="admin-code" className="label mt-5">
              Код
            </label>
            <input
              id="admin-code"
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="field"
              placeholder="••••••••"
              autoFocus
            />
            {error && <p className="mt-2 text-[10.5px] text-danger">{error}</p>}

            <button type="submit" className="btn-primary mt-4 w-full">
              <Shield size={14} />
              Войти
            </button>

            <a href="/" className="link-quiet mt-4 block text-center">
              Вернуться на сайт
            </a>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="wrap flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VectorLogo markSize={28} wordmarkClassName="text-[18px]" />
            <span className="badge badge-accent">admin</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a href="/" className="btn-ghost btn-sm">
              <LogOut size={14} />
              <span className="hidden sm:inline">На сайт</span>
            </a>
          </div>
        </div>
      </header>

      <main className="wrap py-8 sm:py-10">
        <p className="eyebrow">Служебная панель</p>
        <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.035em] text-ink sm:text-[32px]">
          Модерация, данные и метрики.
        </h1>

        <nav className="no-scrollbar mt-7 flex gap-6 overflow-x-auto border-b border-line">
          {[
            { id: 'moderation' as AdminTab, label: 'Модерация', icon: Flag },
            { id: 'universities' as AdminTab, label: 'Университеты', icon: Database },
            { id: 'analytics' as AdminTab, label: 'Аналитика', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                data-active={active}
                className="tab-item"
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="tab-panel mt-7">
          {tab === 'moderation' && <ModerationQueue />}
          {tab === 'universities' && <UniversityEditor />}
          {tab === 'analytics' && <AnalyticsOverview />}
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ModerationQueue() {
  const [threads, setThreads] = useLocalStorage<CommunityThread[]>(
    'vector-community-threads',
    COMMUNITY_SEED
  );
  const [filter, setFilter] = useState<'all' | 'pending' | 'reported'>('pending');

  const visible = useMemo(() => {
    return threads
      .filter((thread) => thread.status !== 'removed')
      .filter((thread) => {
        if (filter === 'pending') return thread.status === 'pending';
        if (filter === 'reported') return thread.reports > 0;
        return true;
      })
      .sort((a, b) => b.reports - a.reports);
  }, [threads, filter]);

  const update = (id: string, patch: Partial<CommunityThread>) => {
    setThreads((current) =>
      current.map((thread) => (thread.id === id ? { ...thread, ...patch } : thread))
    );
  };

  const remove = (id: string) => update(id, { status: 'removed' });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[13px] font-medium text-ink">Очередь модерации</h2>
        <div className="flex gap-1.5">
          {[
            { id: 'pending' as const, label: 'На проверке' },
            { id: 'reported' as const, label: 'Жалобы' },
            { id: 'all' as const, label: 'Все' },
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              className={`border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.12em] transition-colors ${
                filter === option.id
                  ? 'border-ink bg-accent-soft text-ink'
                  : 'border-line text-ink-3 hover:text-ink-2'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="panel border-dashed px-6 py-12 text-center text-[11.5px] text-ink-3">
          Очередь пуста.
        </div>
      ) : (
        <div className="space-y-2">
          {visible.map((thread) => (
            <article key={thread.id} className="panel px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-neutral">{thread.topic}</span>
                {thread.status === 'pending' && (
                  <span className="badge badge-target">на модерации</span>
                )}
                {thread.pinned && <span className="badge badge-accent">закреплено</span>}
                {thread.reports > 0 && (
                  <span className="badge badge-reach">
                    <Flag size={10} />
                    {thread.reports}
                  </span>
                )}
                <span className="ml-auto text-[9.5px] uppercase tracking-[0.1em] text-ink-3">
                  {thread.author}
                </span>
              </div>

              <h3 className="mt-2 text-[13px] font-medium leading-snug text-ink">
                {thread.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-3">
                {thread.body}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => update(thread.id, { status: 'published', reports: 0 })}
                  className="btn-secondary btn-sm"
                >
                  <Check size={12} />
                  Одобрить
                </button>
                <button
                  type="button"
                  onClick={() => update(thread.id, { pinned: !thread.pinned })}
                  className="btn-secondary btn-sm"
                >
                  {thread.pinned ? <PinOff size={12} /> : <Pin size={12} />}
                  {thread.pinned ? 'Открепить' : 'Закрепить'}
                </button>
                <button
                  type="button"
                  onClick={() => remove(thread.id)}
                  className="btn-ghost btn-sm text-ink-3 hover:text-danger"
                >
                  <Trash2 size={12} />
                  Удалить
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface EditorDraft {
  tuitionUsd: string;
  qsRank: string;
  minGpa: string;
  minIelts: string;
  deadlineNote: string;
  grants: string;
}

function UniversityEditor() {
  const universities = useUniversities();
  // Читаем поверх базового каталога на каждом рендере: правки применяются мгновенно.
  const overrides = loadOverrides();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return universities.filter(
      (university) =>
        !normalized ||
        university.nameRu.toLowerCase().includes(normalized) ||
        university.name.toLowerCase().includes(normalized)
    );
  }, [universities, query]);

  const startEdit = (university: University) => {
    setEditingId(university.id);
    setDraft({
      tuitionUsd: String(university.tuitionUsd),
      qsRank: String(university.qsRank),
      minGpa: String(university.minGpa),
      minIelts: String(university.minIelts),
      deadlineNote: university.deadlineNote ?? '',
      grants: university.grants.join('; '),
    });
  };

  const save = (universityId: string) => {
    if (!draft) return;
    const grants = draft.grants
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean);
    saveOverride(universityId, {
      tuitionUsd: Number(draft.tuitionUsd) || 0,
      qsRank: Number(draft.qsRank) || 1,
      minGpa: Number(draft.minGpa) || 0,
      minIelts: Number(draft.minIelts) || 0,
      deadlineNote: draft.deadlineNote,
      grants: grants.length > 0 ? grants : undefined,
    });
    setEditingId(null);
    setDraft(null);
    setSavedId(universityId);
    window.setTimeout(() => setSavedId(null), 1600);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[13px] font-medium text-ink">Редактор данных</h2>
          <p className="mt-1 text-[11px] text-ink-3">
            Изменения применяются сразу, без редеплоя. Хранятся локально в этом браузере.
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск вуза"
          aria-label="Поиск университета для редактирования"
          className="field h-9 sm:max-w-[240px]"
        />
      </div>

      <div className="space-y-2">
        {visible.map((university) => {
          const isEditing = editingId === university.id;
          const hasOverride = Boolean(overrides[university.id]);
          return (
            <div key={university.id} className="panel px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-medium text-ink">{university.nameRu}</span>
                <span className="text-[10px] text-ink-3">{university.name}</span>
                {hasOverride && <span className="badge badge-accent">правка</span>}
                {savedId === university.id && (
                  <span className="badge badge-safety">сохранено</span>
                )}
                <span className="ml-auto flex items-center gap-1.5">
                  {hasOverride && (
                    <button
                      type="button"
                      onClick={() => clearOverride(university.id)}
                      className="btn-ghost btn-sm"
                    >
                      <RefreshCw size={12} />
                      Сброс
                    </button>
                  )}
                  {isEditing ? (
                    <button
                      type="button"
                      onClick={() => save(university.id)}
                      className="btn-primary btn-sm"
                    >
                      <Check size={12} />
                      Сохранить
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(university)}
                      className="btn-secondary btn-sm"
                    >
                      Изменить
                    </button>
                  )}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    { key: 'tuitionUsd' as const, label: 'Tuition $/год' },
                    { key: 'qsRank' as const, label: 'QS' },
                    { key: 'minGpa' as const, label: 'Мин. GPA' },
                    { key: 'minIelts' as const, label: 'Мин. IELTS' },
                  ] as const
                ).map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-1 block text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
                      {field.label}
                    </span>
                    {isEditing && draft ? (
                      <input
                        type="number"
                        step="0.01"
                        value={draft[field.key]}
                        onChange={(event) =>
                          setDraft({ ...draft, [field.key]: event.target.value })
                        }
                        className="field h-8 px-2 text-[11px] tnum"
                      />
                    ) : (
                      <span className="tnum block text-[11.5px] text-ink-2">
                        {field.key === 'tuitionUsd'
                          ? `$${university.tuitionUsd.toLocaleString('en-US')}`
                          : university[field.key]}
                      </span>
                    )}
                  </label>
                ))}
              </div>

              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
                    Дедлайн · заметка
                  </span>
                  {isEditing && draft ? (
                    <input
                      type="text"
                      value={draft.deadlineNote}
                      onChange={(event) =>
                        setDraft({ ...draft, deadlineNote: event.target.value })
                      }
                      className="field h-8 px-2 text-[11px]"
                      placeholder="Портал открыт до 15 января"
                    />
                  ) : (
                    <span className="block text-[11px] text-ink-2">
                      {university.deadlineNote || '—'}
                    </span>
                  )}
                </label>
                <label className="block">
                  <span className="mb-1 block text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
                    Гранты (через ;)
                  </span>
                  {isEditing && draft ? (
                    <input
                      type="text"
                      value={draft.grants}
                      onChange={(event) => setDraft({ ...draft, grants: event.target.value })}
                      className="field h-8 px-2 text-[11px]"
                    />
                  ) : (
                    <span className="line-clamp-1 block text-[11px] text-ink-2">
                      {university.grants.join('; ') || '—'}
                    </span>
                  )}
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function AnalyticsOverview() {
  const [metrics, setMetrics] = useLocalStorage<AdminMetrics>(METRICS_KEY, readMetrics());
  const [totalDraft, setTotalDraft] = useState(String(metrics.totalUsers));
  const [weeklyDraft, setWeeklyDraft] = useState(String(metrics.weeklyActive));
  const [threads] = useLocalStorage<CommunityThread[]>(
    'vector-community-threads',
    COMMUNITY_SEED
  );

  const viewCounts = getViewCounts();
  const topViewed = getTopViewed(5);

  const topCountries = useMemo(() => {
    const counts = new Map<string, number>();
    threads.forEach((thread) => {
      if (thread.country) counts.set(thread.country, (counts.get(thread.country) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [threads]);

  const totalViews = Object.values(viewCounts).reduce((sum, value) => sum + value, 0);
  const progress = Math.min(100, Math.round((metrics.totalUsers / MILESTONE_TARGET) * 100));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Всего пользователей', value: metrics.totalUsers, note: 'по данным Supabase' },
          { label: 'Активны за неделю', value: metrics.weeklyActive, note: 'weekly profiles' },
          { label: 'Тредов в сообществе', value: threads.length, note: 'все статусы' },
          { label: 'Просмотров карточек', value: totalViews, note: 'на этом устройстве' },
        ].map((metric) => (
          <div key={metric.label} className="panel px-4 py-4">
            <p className="text-[9px] uppercase tracking-[0.14em] text-ink-3">{metric.label}</p>
            <p className="metric-value mt-2 text-[26px] font-semibold leading-none text-ink">
              {metric.value}
            </p>
            <p className="mt-1.5 text-[9.5px] text-ink-3">{metric.note}</p>
          </div>
        ))}
      </div>

      <section className="panel px-5 py-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[12px] font-medium text-ink">
            Milestone: {MILESTONE_TARGET} активных пользователей
          </h2>
          <span className="tnum text-[12px] text-ink-2">{progress}%</span>
        </div>
        <div className="mt-3 h-[4px] w-full bg-line">
          <div
            className="h-full bg-ink transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="mb-1 block text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
              Всего
            </span>
            <input
              type="number"
              value={totalDraft}
              onChange={(event) => setTotalDraft(event.target.value)}
              className="field h-9 w-28 tnum"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
              Активны / нед.
            </span>
            <input
              type="number"
              value={weeklyDraft}
              onChange={(event) => setWeeklyDraft(event.target.value)}
              className="field h-9 w-28 tnum"
            />
          </label>
          <button
            type="button"
            onClick={() =>
              setMetrics({
                totalUsers: Number(totalDraft) || 0,
                weeklyActive: Number(weeklyDraft) || 0,
                updatedAt: new Date().toISOString(),
              })
            }
            className="btn-secondary btn-sm"
          >
            <Check size={12} />
            Обновить
          </button>
          {metrics.updatedAt && (
            <span className="text-[9px] uppercase tracking-[0.1em] text-ink-3">
              обновлено {new Date(metrics.updatedAt).toLocaleDateString('ru-RU')}
            </span>
          )}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="panel px-5 py-5">
          <h2 className="flex items-center gap-2 text-[12px] font-medium text-ink">
            <Users size={14} className="text-ink-3" />
            Топ целевых стран
          </h2>
          <div className="mt-4 space-y-3">
            {topCountries.length === 0 ? (
              <p className="text-[11px] text-ink-3">Пока нет данных из тредов.</p>
            ) : (
              topCountries.map(([country, count]) => {
                const max = topCountries[0][1] || 1;
                return (
                  <div key={country}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink-2">{country}</span>
                      <span className="tnum text-ink-3">{count}</span>
                    </div>
                    <div className="mt-1.5 h-[3px] w-full bg-line">
                      <div
                        className="h-full bg-ink"
                        style={{ width: `${Math.round((count / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="panel px-5 py-5">
          <h2 className="flex items-center gap-2 text-[12px] font-medium text-ink">
            <Eye size={14} className="text-ink-3" />
            Самые просматриваемые вузы
          </h2>
          <div className="mt-4 space-y-2.5">
            {topViewed.length === 0 ? (
              <p className="text-[11px] text-ink-3">Открывайте карточки — счётчик оживёт.</p>
            ) : (
              topViewed.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                >
                  <span className="flex items-center gap-2 text-[11.5px] text-ink-2">
                    <span className="tnum text-[9px] text-ink-3">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {item.name}
                  </span>
                  <span className="tnum text-[10.5px] text-ink-3">{item.views}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
