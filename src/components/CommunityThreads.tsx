import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Flag,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { CommunityThread, CommunityTopic, University } from '../types';
import { COMMUNITY_SEED } from '../data/communitySeed';
import { useLocalStorage } from '../hooks/useLocalStorage';
import Modal from './ui/Modal';

interface CommunityThreadsProps {
  universities: University[];
  initialUniversityId?: string | null;
  onClearFilter?: () => void;
}

const TOPICS: CommunityTopic[] = [
  'Гранты',
  'Опыт поступления',
  'Дедлайны',
  'Вопросы по IELTS/Документам',
];

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

/**
 * СООБЩЕСТВО — структурированные треды вместо шумного глобального чата.
 * Привязка к вузу / стране / теме, апвоты, жалобы и модерация через /admin.
 */
export default function CommunityThreads({
  universities,
  initialUniversityId = null,
  onClearFilter,
}: CommunityThreadsProps) {
  const [threads, setThreads] = useLocalStorage<CommunityThread[]>(
    'vector-community-threads',
    COMMUNITY_SEED
  );

  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | CommunityTopic>('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [universityFilter, setUniversityFilter] = useState(initialUniversityId ?? 'all');
  const [isComposeOpen, setIsComposeOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTopic, setNewTopic] = useState<CommunityTopic>('Опыт поступления');
  const [newUniversity, setNewUniversity] = useState('');
  const [newCountry, setNewCountry] = useState('');

  useEffect(() => {
    setUniversityFilter(initialUniversityId ?? 'all');
  }, [initialUniversityId]);

  const universityMap = useMemo(() => {
    const map = new Map<string, University>();
    universities.forEach((university) => map.set(university.id, university));
    return map;
  }, [universities]);

  const countryOptions = useMemo(() => {
    const map = new Map<string, string>();
    universities.forEach((university) => map.set(university.country, university.countryRu));
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1], 'ru'));
  }, [universities]);

  const visibleThreads = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return threads
      .filter((thread) => thread.status !== 'removed')
      .filter((thread) => topicFilter === 'all' || thread.topic === topicFilter)
      .filter((thread) => countryFilter === 'all' || thread.country === countryFilter)
      .filter(
        (thread) => universityFilter === 'all' || thread.universityId === universityFilter
      )
      .filter(
        (thread) =>
          normalizedQuery.length === 0 ||
          thread.title.toLowerCase().includes(normalizedQuery) ||
          thread.body.toLowerCase().includes(normalizedQuery)
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [threads, topicFilter, countryFilter, universityFilter, query]);

  const upvote = (threadId: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId ? { ...thread, upvotes: thread.upvotes + 1 } : thread
      )
    );
  };

  const report = (threadId: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId
          ? {
              ...thread,
              reports: thread.reports + 1,
              status: thread.reports + 1 >= 3 ? 'pending' : thread.status,
            }
          : thread
      )
    );
  };

  const createThread = () => {
    if (!newTitle.trim() || !newBody.trim()) return;
    const university = newUniversity ? universityMap.get(newUniversity) : null;
    const thread: CommunityThread = {
      id: `thread-${Date.now()}`,
      title: newTitle.trim(),
      body: newBody.trim(),
      topic: newTopic,
      universityId: newUniversity || null,
      country: newCountry || university?.country || null,
      author: 'Вы',
      createdAt: new Date().toISOString(),
      upvotes: 0,
      reports: 0,
      pinned: false,
      status: 'pending',
      replies: 0,
    };
    setThreads((current) => [thread, ...current]);
    setNewTitle('');
    setNewBody('');
    setNewUniversity('');
    setNewCountry('');
    setNewTopic('Опыт поступления');
    setIsComposeOpen(false);
  };

  const activeUniversity = universityFilter !== 'all' ? universityMap.get(universityFilter) : null;

  return (
    <div className="mt-7 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[14px] font-medium text-ink">Сообщество</h2>
          <p className="mt-1 text-[11.5px] text-ink-3">
            Высокий сигнал вместо флуда: треды по вузам, странам и темам.
          </p>
        </div>
        <button type="button" onClick={() => setIsComposeOpen(true)} className="btn-primary btn-sm">
          <Plus size={13} />
          Новый тред
        </button>
      </div>

      {activeUniversity && (
        <div className="flex flex-wrap items-center gap-2 border border-line bg-white/[0.02] px-3 py-2">
          <span className="text-[9.5px] uppercase tracking-[0.14em] text-ink-3">
            Фильтр по вузу
          </span>
          <span className="badge badge-accent">{activeUniversity.nameRu}</span>
          <button
            type="button"
            onClick={() => {
              setUniversityFilter('all');
              onClearFilter?.();
            }}
            className="ml-auto inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-ink-3 transition-colors hover:text-ink"
          >
            <X size={12} />
            Сбросить
          </button>
        </div>
      )}

      <div className="panel grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск вопросов"
            aria-label="Поиск по тредам"
            className="field pl-9"
          />
        </div>

        <select
          value={universityFilter}
          onChange={(event) => setUniversityFilter(event.target.value)}
          aria-label="Университет"
          className="field"
        >
          <option value="all">Все университеты</option>
          {universities.map((university) => (
            <option key={university.id} value={university.id}>
              {university.nameRu}
            </option>
          ))}
        </select>

        <select
          value={countryFilter}
          onChange={(event) => setCountryFilter(event.target.value)}
          aria-label="Страна"
          className="field"
        >
          <option value="all">Все страны</option>
          {countryOptions.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={topicFilter}
          onChange={(event) => setTopicFilter(event.target.value as 'all' | CommunityTopic)}
          aria-label="Тема"
          className="field"
        >
          <option value="all">Все темы</option>
          {TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTopicFilter('all')}
          className={`shrink-0 border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.12em] transition-colors ${
            topicFilter === 'all'
              ? 'border-ink bg-accent-soft text-ink'
              : 'border-line text-ink-3 hover:border-line-strong hover:text-ink-2'
          }`}
        >
          Все темы
        </button>
        {TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => setTopicFilter(topic)}
            className={`shrink-0 border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.12em] transition-colors ${
              topicFilter === topic
                ? 'border-ink bg-accent-soft text-ink'
                : 'border-line text-ink-3 hover:border-line-strong hover:text-ink-2'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {visibleThreads.length === 0 ? (
        <div className="panel border-dashed px-6 py-14 text-center">
          <p className="text-[13px] text-ink-2">Пока тихо</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-ink-3">
            Начните первый тред по этому вузу или теме — сообщество подхватит.
          </p>
          <button
            type="button"
            onClick={() => setIsComposeOpen(true)}
            className="btn-secondary btn-sm mt-5"
          >
            <Plus size={13} />
            Создать тред
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {visibleThreads.map((thread) => {
            const university = thread.universityId
              ? universityMap.get(thread.universityId)
              : null;
            return (
              <article key={thread.id} className="panel panel-hover px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                  {thread.pinned && (
                    <span className="badge badge-accent">
                      <Pin size={10} />
                      закреплено
                    </span>
                  )}
                  <span className="badge badge-neutral">{thread.topic}</span>
                  {university && (
                    <span className="badge badge-neutral">{university.nameRu}</span>
                  )}
                  {thread.status === 'pending' && (
                    <span className="badge badge-target">на модерации</span>
                  )}
                  <span className="ml-auto text-[9.5px] uppercase tracking-[0.1em] text-ink-3">
                    {formatDate(thread.createdAt)}
                  </span>
                </div>

                <h3 className="mt-2 text-[13.5px] font-medium leading-snug text-ink">
                  {thread.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink-3">
                  {thread.body}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3">
                  <span className="text-[10px] text-ink-3">{thread.author}</span>
                  <span className="inline-flex items-center gap-1.5 text-[10px] text-ink-3">
                    <MessageSquare size={12} />
                    {thread.replies}
                  </span>

                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => upvote(thread.id)}
                      className="btn-icon h-7 gap-1 px-2 text-[10px]"
                      aria-label="Полезный ответ"
                      title="Полезно"
                    >
                      <ArrowUp size={12} />
                      <span className="tnum">{thread.upvotes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => report(thread.id)}
                      className="btn-icon h-7 w-7 border-transparent text-ink-3 hover:text-danger"
                      aria-label="Пожаловаться"
                      title="Спам или устаревшая информация"
                    >
                      <Flag size={12} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        title="Новый тред"
        description="Вопрос увидят те, кто следит за этим вузом или темой."
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setIsComposeOpen(false)} className="btn-ghost btn-sm">
              Отмена
            </button>
            <button type="button" onClick={createThread} className="btn-primary btn-sm">
              <Send size={13} />
              Опубликовать
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="thread-title" className="label">
              Вопрос
            </label>
            <input
              id="thread-title"
              type="text"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              className="field"
              placeholder="TUM: как получить стипендию?"
            />
          </div>

          <div>
            <label htmlFor="thread-body" className="label">
              Детали
            </label>
            <textarea
              id="thread-body"
              rows={4}
              value={newBody}
              onChange={(event) => setNewBody(event.target.value)}
              className="field"
              placeholder="Профиль, сроки, что уже пробовали…"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="thread-topic" className="label">
                Тема
              </label>
              <select
                id="thread-topic"
                value={newTopic}
                onChange={(event) => setNewTopic(event.target.value as CommunityTopic)}
                className="field"
              >
                {TOPICS.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="thread-university" className="label">
                Университет
              </label>
              <select
                id="thread-university"
                value={newUniversity}
                onChange={(event) => setNewUniversity(event.target.value)}
                className="field"
              >
                <option value="">Без привязки</option>
                {universities.map((university) => (
                  <option key={university.id} value={university.id}>
                    {university.nameRu}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="thread-country" className="label">
              Страна
            </label>
            <select
              id="thread-country"
              value={newCountry}
              onChange={(event) => setNewCountry(event.target.value)}
              className="field"
            >
              <option value="">По университету</option>
              {countryOptions.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <p className="flex items-center gap-1.5 text-[10px] text-ink-3">
            <CheckCircle2 size={12} />
            Новые треды попадают в очередь модерации и видны сразу с пометкой.
          </p>
        </div>
      </Modal>
    </div>
  );
}
