import { useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Link2,
  PenLine,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { DocumentStatus, University, VaultDocument } from '../types';
import {
  DEFAULT_DOCUMENTS,
  DOCUMENT_CATEGORY_LABEL,
  DOCUMENT_STATUS_META,
  documentReadiness,
} from '../lib/documentsStore';
import { intakeDate, intakeFor } from '../lib/costs';
import { formatShortDate } from '../lib/format';
import { useLocalStorage } from '../hooks/useLocalStorage';
import Modal from './ui/Modal';

interface DocumentsVaultProps {
  universities: University[];
  onOpenResume: () => void;
  onOpenEssay: () => void;
}

const STATUS_ORDER: DocumentStatus[] = ['draft', 'review', 'ready', 'sent'];

const CATEGORY_ORDER: VaultDocument['category'][] = [
  'Identity',
  'Academic',
  'Tests',
  'Recommendations',
  'Essays',
];

/**
 * ДОКУМЕНТЫ — Application Vault.
 * Все артефакты поступления в одном месте: статусы, версии, дедлайн,
 * привязка к университету и быстрый переход в AI-инструменты.
 */
export default function DocumentsVault({
  universities,
  onOpenResume,
  onOpenEssay,
}: DocumentsVaultProps) {
  const [documents, setDocuments] = useLocalStorage<VaultDocument[]>(
    'vector-vault-documents',
    DEFAULT_DOCUMENTS
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<VaultDocument['category']>('Essays');
  const [newUniversity, setNewUniversity] = useState('');

  const readiness = useMemo(() => documentReadiness(documents), [documents]);

  const counts = useMemo(() => {
    return STATUS_ORDER.reduce(
      (acc, status) => {
        acc[status] = documents.filter((document) => document.status === status).length;
        return acc;
      },
      { draft: 0, review: 0, ready: 0, sent: 0 } as Record<DocumentStatus, number>
    );
  }, [documents]);

  const universityMap = useMemo(() => {
    const map = new Map<string, University>();
    universities.forEach((university) => map.set(university.id, university));
    return map;
  }, [universities]);

  const updateDocument = (id: string, patch: Partial<VaultDocument>) => {
    setDocuments((current) =>
      current.map((document) =>
        document.id === id
          ? { ...document, ...patch, updatedAt: new Date().toISOString() }
          : document
      )
    );
  };

  const cycleStatus = (document: VaultDocument) => {
    const index = STATUS_ORDER.indexOf(document.status);
    const next = STATUS_ORDER[(index + 1) % STATUS_ORDER.length];
    updateDocument(document.id, { status: next });
  };

  const startEditing = (document: VaultDocument) => {
    setEditingId(document.id);
    setNoteDraft(document.versionNote);
  };

  const saveNote = (id: string) => {
    updateDocument(id, { versionNote: noteDraft });
    setEditingId(null);
  };

  const addDocument = () => {
    if (!newTitle.trim()) return;
    const document: VaultDocument = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      status: 'draft',
      versionNote: '',
      deadline: null,
      universityId: newUniversity || null,
      updatedAt: new Date().toISOString(),
    };
    setDocuments((current) => [document, ...current]);
    setNewTitle('');
    setNewUniversity('');
    setNewCategory('Essays');
    setIsAddOpen(false);
  };

  const removeDocument = (id: string) => {
    setDocuments((current) => current.filter((document) => document.id !== id));
  };

  return (
    <div className="mt-7 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[14px] font-medium text-ink">Application Vault</h2>
          <p className="mt-1 text-[11.5px] text-ink-3">
            Паспорт, транскрипт, IELTS, CV, рекомендации и эссе — со статусами и версиями.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onOpenResume} className="btn-secondary btn-sm">
            <Sparkles size={13} />
            Аудит резюме
          </button>
          <button type="button" onClick={onOpenEssay} className="btn-secondary btn-sm">
            <PenLine size={13} />
            Каркас эссе
          </button>
          <button type="button" onClick={() => setIsAddOpen(true)} className="btn-primary btn-sm">
            <Plus size={13} />
            Документ
          </button>
        </div>
      </div>

      <section className="panel px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="metric-value tnum text-[26px] font-semibold leading-none text-ink">
              {readiness}%
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-ink-3">Готовность пакета</p>
              <p className="mt-0.5 text-[10.5px] text-ink-3">
                {counts.ready + counts.sent} из {documents.length} закрыто
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {STATUS_ORDER.map((status) => (
              <div key={status} className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${DOCUMENT_STATUS_META[status].dot}`} />
                <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink-3">
                  {DOCUMENT_STATUS_META[status].label}
                </span>
                <span className="tnum text-[11px] text-ink-2">{counts[status]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 h-[3px] w-full bg-line">
          <div
            className="h-full bg-ink transition-all duration-500"
            style={{ width: `${readiness}%` }}
          />
        </div>
      </section>

      <div className="space-y-2">
        {CATEGORY_ORDER.map((category) => {
          const categoryDocuments = documents.filter((document) => document.category === category);
          if (categoryDocuments.length === 0) return null;
          return (
            <section key={category} className="panel">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <h3 className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-ink-3">
                  {DOCUMENT_CATEGORY_LABEL[category]}
                </h3>
                <span className="tnum text-[10px] text-ink-3">{categoryDocuments.length}</span>
              </div>

              <div className="divide-y divide-line">
                {categoryDocuments.map((document) => {
                  const meta = DOCUMENT_STATUS_META[document.status];
                  const university = document.universityId
                    ? universityMap.get(document.universityId)
                    : null;
                  const deadline = university
                    ? formatShortDate(intakeDate(intakeFor(university.id)))
                    : '—';
                  const isEditing = editingId === document.id;

                  return (
                    <div key={document.id} className="px-4 py-3">
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => cycleStatus(document)}
                              className={`badge ${meta.badge}`}
                              title="Переключить статус"
                            >
                              <span className={`h-1 w-1 rounded-full ${meta.dot}`} />
                              {meta.label}
                            </button>
                            {university && (
                              <span className="badge badge-neutral">
                                <Link2 size={10} />
                                {university.nameRu}
                              </span>
                            )}
                            <span className="tnum text-[10px] text-ink-3">до {deadline}</span>
                          </div>

                          <h4 className="mt-1.5 text-[12.5px] font-medium leading-snug text-ink">
                            {document.title}
                          </h4>

                          {isEditing ? (
                            <div className="mt-2 flex items-start gap-2">
                              <textarea
                                rows={2}
                                value={noteDraft}
                                onChange={(event) => setNoteDraft(event.target.value)}
                                className="field min-h-[52px] flex-1 py-2 text-[11px]"
                                placeholder="Что изменилось в этой версии?"
                              />
                              <button
                                type="button"
                                onClick={() => saveNote(document.id)}
                                className="btn-icon"
                                aria-label="Сохранить заметку версии"
                              >
                                <Save size={13} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditing(document)}
                              className="mt-1 block text-left text-[10.5px] leading-relaxed text-ink-3 transition-colors hover:text-ink-2"
                            >
                              {document.versionNote || 'Добавить заметку к версии…'}
                            </button>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <select
                            value={document.universityId ?? ''}
                            onChange={(event) =>
                              updateDocument(document.id, {
                                universityId: event.target.value || null,
                              })
                            }
                            aria-label="Привязать к университету"
                            className="field h-8 max-w-[190px] px-2 text-[10px]"
                          >
                            <option value="">Без университета</option>
                            {universities.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.nameRu}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => cycleStatus(document)}
                            className="btn-icon h-8 w-8"
                            aria-label="Следующий статус"
                            title="Следующий статус"
                          >
                            <Check size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDocument(document.id)}
                            className="btn-icon h-8 w-8 border-transparent text-ink-3 hover:text-danger"
                            aria-label={`Удалить ${document.title}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <p className="text-[9.5px] uppercase tracking-[0.1em] text-ink-3">
        Статусы и версии сохраняются локально. Файлы не загружаются на сервер.
      </p>

      <Modal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Новый документ"
        description="Например, эссе под конкретный университет или дополнительная рекомендация."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setIsAddOpen(false)} className="btn-ghost btn-sm">
              Отмена
            </button>
            <button type="button" onClick={addDocument} className="btn-primary btn-sm">
              <Plus size={13} />
              Добавить
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="vault-title" className="label">
              Название
            </label>
            <input
              id="vault-title"
              type="text"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              className="field"
              placeholder="Motivation Essay — TUM"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vault-category" className="label">
                Категория
              </label>
              <select
                id="vault-category"
                value={newCategory}
                onChange={(event) =>
                  setNewCategory(event.target.value as VaultDocument['category'])
                }
                className="field"
              >
                {CATEGORY_ORDER.map((category) => (
                  <option key={category} value={category}>
                    {DOCUMENT_CATEGORY_LABEL[category]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vault-university" className="label">
                Университет
              </label>
              <select
                id="vault-university"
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

          <p className="flex items-center gap-1.5 text-[10px] text-ink-3">
            <FileText size={12} />
            Дедлайн подтянется из окна подачи выбранного университета.
          </p>
        </div>
      </Modal>
    </div>
  );
}
