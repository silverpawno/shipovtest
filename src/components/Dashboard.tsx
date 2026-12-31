import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  ChevronRight,
  Circle,
  Clock,
  Command,
  Compass,
  DollarSign,
  FileText,
  FolderOpen,
  Home,
  Kanban,
  ListChecks,
  LogOut,
  MapPin,
  MessageSquare,
  MessagesSquare,
  PenLine,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  studyCountries,
  studyCountriesRu,
  financialOptions,
  countries as originCountries,
  specialties as profileSpecialties,
} from '../data/universities';
import { COMMUNITY_SEED } from '../data/communitySeed';
import {
  estimateUniversityMatch,
  matchUniversities,
  pendingChecklistItems,
  summarizeTiers,
  type MatchInput,
} from '../lib/matching';
import { loadDocuments } from '../lib/documentsStore';
import { downloadIcs } from '../lib/calendar';
import { buildApplicantCardData } from '../lib/share';
import { recordUniversityView, useUniversities } from '../lib/universityStore';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  daysUntil,
  formatApplicationDeadline,
  formatBudget,
  formatGpa,
  formatIelts,
  formatMoney,
  formatShortDate,
} from '../lib/format';
import {
  analyzeResume,
  buildEssayDraft,
  essayDraftToText,
  type EssayDraft,
  type ResumeReview,
} from '../lib/aiTools';
import type {
  ChecklistItem,
  CommunityThread,
  SavedUniversity,
  University,
  UniversityCategory,
} from '../types';
import UniversityDetailModal from './UniversityDetailModal';
import AudioToggle from './AudioToggle';
import VectorLogo from './VectorLogo';
import Modal from './ui/Modal';
import ThemeToggle from './ThemeToggle';
import WhatIfSimulator from './WhatIfSimulator';
import WeeklyReadiness from './WeeklyReadiness';
import DeadlineCalendar from './DeadlineCalendar';
import DocumentsVault from './DocumentsVault';
import CommunityThreads from './CommunityThreads';
import CommandPalette, { type PaletteCommand } from './CommandPalette';
import ShareProfileCard from './ShareProfileCard';

type AppStage = 'research' | 'essay' | 'submitted' | 'accepted';
type TabId =
  | 'ai'
  | 'catalog'
  | 'pipeline'
  | 'documents'
  | 'portfolio'
  | 'compare'
  | 'insights'
  | 'community';
type AiMode = 'resume' | 'essay';

interface DashboardProps {
  onOpenHome?: () => void;
}

interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  description: string;
  date: string;
}

const CATEGORY_META: Record<
  UniversityCategory,
  { label: string; badge: string; icon: typeof Shield; hint: string; bar: string }
> = {
  Safety: {
    label: 'Запас',
    badge: 'badge-safety',
    icon: Shield,
    hint: 'Высокий шанс',
    bar: 'bg-safety',
  },
  Target: {
    label: 'Цель',
    badge: 'badge-target',
    icon: Target,
    hint: 'Реалистичная цель',
    bar: 'bg-target',
  },
  Reach: {
    label: 'Мечта',
    badge: 'badge-reach',
    icon: TrendingUp,
    hint: 'Амбициозный выбор',
    bar: 'bg-reach',
  },
};

const STAGES: Array<{ id: AppStage; label: string; hint: string; dot: string }> = [
  { id: 'research', label: 'Изучение', hint: 'Собираете требования', dot: 'bg-ink-3' },
  { id: 'essay', label: 'Эссе и документы', hint: 'Готовите пакет', dot: 'bg-target' },
  { id: 'submitted', label: 'Заявка отправлена', hint: 'Ждёте ответа', dot: 'bg-accent' },
  { id: 'accepted', label: 'Оффер', hint: 'Есть зачисление', dot: 'bg-safety' },
];

const CHECKLIST_CATEGORY: Record<string, string> = {
  Documents: 'Документы',
  Tests: 'Тесты',
  Applications: 'Заявки',
  Finance: 'Финансы',
};

const TABS: Array<{ id: TabId; label: string; icon: typeof Compass }> = [
  { id: 'ai', label: 'Обзор', icon: Compass },
  { id: 'catalog', label: 'Каталог', icon: ListChecks },
  { id: 'pipeline', label: 'Трекер', icon: Kanban },
  { id: 'documents', label: 'Документы', icon: FolderOpen },
  { id: 'portfolio', label: 'Портфолио', icon: Briefcase },
  { id: 'compare', label: 'Сравнение', icon: ArrowLeftRight },
  { id: 'insights', label: 'Аналитика', icon: Sparkles },
  { id: 'community', label: 'Сообщество', icon: MessagesSquare },
];

const SAMPLE_RESUME = `Опыт
Исследовательский проект по анализу городского трафика, 6 месяцев.
Собрал датасет из 12 000 записей, подготовил визуализацию и представил результаты на университетской конференции.
Организовал команду из 4 человек, распределил задачи и подготовил финальную презентацию.

Образование
11 класс, физико-математическое направление. GPA 4.2.
Курсы по Python и статистике.

Навыки
Python, Pandas, визуализация данных, академическое письмо, английский C1.`;

const SAMPLE_ESSAY_NOTES =
  'Хочу изучать Computer Science в Германии. Меня интересует устойчивый транспорт и анализ данных. В школе сделал проект по трафику, участвовал в олимпиаде по информатике. Хочу попасть в TUM.';

function getFirstName(name: string | null | undefined): string {
  if (!name) return 'студент';
  return name.trim().split(/\s+/)[0];
}

function deadlineTone(days: number | null): string {
  if (days === null) return 'text-ink-3';
  if (days < 0) return 'text-danger';
  if (days <= 14) return 'text-target';
  return 'text-ink-3';
}

export default function Dashboard({ onOpenHome }: DashboardProps) {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const allUniversities = useUniversities();

  const [universities, setUniversities] = useState<SavedUniversity[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [gpaScale, setGpaScale] = useLocalStorage<4 | 5>('vector-gpa-scale', 4);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [communityFilter, setCommunityFilter] = useState<string | null>(null);
  const [communityThreads] = useLocalStorage<CommunityThread[]>(
    'vector-community-threads',
    COMMUNITY_SEED
  );
  const [selectedUni, setSelectedUni] = useState<{
    uni: University;
    category: UniversityCategory;
    matchScore: number;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('ai');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [maxBudget, setMaxBudget] = useState<number>(50000);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [specialty, setSpecialty] = useState(profile?.specialty || '');
  const [gpa, setGpa] = useState(profile?.gpa?.toFixed(2) || '');
  const [ielts, setIelts] = useState(profile?.ielts_score?.toFixed(1) || '');
  const [finance, setFinance] = useState(profile?.financial_situation || 'medium');
  const [desiredCountries, setDesiredCountries] = useState<string[]>(
    profile?.desired_countries || []
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uniNotes, setUniNotes] = useState<Record<string, string>>({});
  const [uniStages, setUniStages] = useState<Record<string, AppStage>>({});
  const [activeNoteUniId, setActiveNoteUniId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteStage, setNoteStage] = useState<AppStage>('research');

  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const [newPortfolioTitle, setNewPortfolioTitle] = useState('');
  const [newPortfolioCategory, setNewPortfolioCategory] = useState('Academic');
  const [newPortfolioDesc, setNewPortfolioDesc] = useState('');

  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiMode, setAiMode] = useState<AiMode>('resume');
  const [resumeText, setResumeText] = useState('');
  const [resumeReview, setResumeReview] = useState<ResumeReview | null>(null);
  const [essayPrompt, setEssayPrompt] = useState('');
  const [essayNotes, setEssayNotes] = useState('');
  const [essayDraft, setEssayDraft] = useState<EssayDraft | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setCountry(profile.country || '');
      setSpecialty(profile.specialty || '');
      setGpa(profile.gpa?.toFixed(2) || '');
      setIelts(profile.ielts_score?.toFixed(1) || '');
      setFinance(profile.financial_situation || 'medium');
      setDesiredCountries(profile.desired_countries || []);
    }
  }, [profile]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const [uniRes, checkRes, portfolioRes] = await Promise.all([
        supabase
          .from('saved_universities')
          .select('*')
          .eq('user_id', user.id)
          .order('match_score', { ascending: false }),
        supabase
          .from('checklist_items')
          .select('*')
          .eq('user_id', user.id)
          .order('deadline', { ascending: true }),
        supabase.from('user_portfolio').select('*').eq('user_id', user.id),
      ]);

      const unis = (uniRes.data as SavedUniversity[]) || [];
      setUniversities(unis);
      setChecklist((checkRes.data as ChecklistItem[]) || []);

      const notesMap: Record<string, string> = {};
      const stagesMap: Record<string, AppStage> = {};
      unis.forEach((item: SavedUniversity & { note?: string; stage?: AppStage }) => {
        if (item.note) notesMap[item.university_id] = item.note;
        if (item.stage) stagesMap[item.university_id] = item.stage;
      });
      setUniNotes(notesMap);
      setUniStages(stagesMap);
      setPortfolio((portfolioRes.data as PortfolioItem[]) || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const matchInput = useMemo<MatchInput>(
    () => ({
      gpa: profile?.gpa ?? 0,
      gpaScale,
      ieltsScore: profile?.ielts_score ?? 0,
      specialty: profile?.specialty ?? '',
      desiredCountries: profile?.desired_countries ?? [],
      financialSituation: profile?.financial_situation ?? 'medium',
    }),
    [profile, gpaScale]
  );

  // Категория в каталоге уважает выбранный бюджетный фильтр, а не только анкету.
  const catalogMatchInput = useMemo<MatchInput>(
    () => ({ ...matchInput, budgetUsd: maxBudget >= 50000 ? undefined : maxBudget }),
    [matchInput, maxBudget]
  );

  // Счётчик просмотров для системной аналитики /admin.
  useEffect(() => {
    if (selectedUni) recordUniversityView(selectedUni.uni.id);
  }, [selectedUni]);

  // Переход из лендинга по кнопке «Обсудить этот вуз» в треды сообщества.
  useEffect(() => {
    try {
      const pending = window.localStorage.getItem('vector-open-community');
      if (pending) {
        setCommunityFilter(pending);
        setActiveTab('community');
        window.localStorage.removeItem('vector-open-community');
      }
    } catch {
      // ignore
    }
  }, []);

  // Command Palette: Cmd/Ctrl + K.
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsCommandOpen((current) => !current);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const catalogSpecialties = useMemo(() => {
    const specs = new Set<string>();
    allUniversities.forEach((university) =>
      university.specialties.forEach((item) => specs.add(item))
    );
    return Array.from(specs);
  }, [allUniversities]);

  const filteredCatalogUniversities = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return allUniversities.filter((university) => {
      const matchesSearch =
        university.name.toLowerCase().includes(query) ||
        university.nameRu.toLowerCase().includes(query) ||
        university.city.toLowerCase().includes(query);
      const matchesCountry = selectedCountry === 'all' || university.country === selectedCountry;
      const matchesSpecialty =
        selectedSpecialty === 'all' || university.specialties.includes(selectedSpecialty);
      const matchesBudget = university.tuitionUsd <= maxBudget;
      return matchesSearch && matchesCountry && matchesSpecialty && matchesBudget;
    });
  }, [allUniversities, searchQuery, selectedCountry, selectedSpecialty, maxBudget]);

  const completedItems = checklist.filter((item) => item.is_completed).length;
  const totalItems = checklist.length;
  const checklistProgress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const categoryCounts = useMemo(
    () =>
      (['Safety', 'Target', 'Reach'] as UniversityCategory[]).reduce(
        (acc, category) => {
          acc[category] = universities.filter((item) => item.category === category).length;
          return acc;
        },
        { Safety: 0, Target: 0, Reach: 0 } as Record<UniversityCategory, number>
      ),
    [universities]
  );

  const averageMatch = useMemo(() => {
    if (universities.length === 0) return 0;
    return Math.round(
      universities.reduce((sum, item) => sum + item.match_score, 0) / universities.length
    );
  }, [universities]);

  const compareUniversities = useMemo(
    () =>
      compareIds
        .map((id) => allUniversities.find((university) => university.id === id))
        .filter((university): university is University => Boolean(university)),
    [allUniversities, compareIds]
  );

  const profileStrength = useMemo(() => {
    const checks = [
      { label: 'Имя', done: Boolean(profile?.full_name) },
      { label: 'Страна', done: Boolean(profile?.country) },
      { label: 'Направление', done: Boolean(profile?.specialty) },
      { label: 'GPA', done: (profile?.gpa ?? 0) > 0 },
      { label: 'IELTS', done: (profile?.ielts_score ?? 0) > 0 },
      { label: 'Целевые страны', done: (profile?.desired_countries?.length ?? 0) > 0 },
      { label: 'Портфолио', done: portfolio.length > 0 },
      { label: 'Шаги', done: totalItems > 0 && completedItems === totalItems },
    ];
    const done = checks.filter((check) => check.done).length;

    return {
      done,
      total: checks.length,
      percent: Math.round((done / checks.length) * 100),
      missing: checks.filter((check) => !check.done).map((check) => check.label),
    };
  }, [profile, portfolio.length, completedItems, totalItems]);

  // Сводка по тирам для Share-карточки: учитывает бюджет и целевые страны.
  const tierSummary = useMemo(
    () => summarizeTiers(matchInput, allUniversities),
    [matchInput, allUniversities]
  );

  const shareData = useMemo(
    () =>
      buildApplicantCardData({
        fullName: profile?.full_name,
        countries: (profile?.desired_countries ?? []).map(
          (item) => studyCountriesRu[item] || item
        ),
        averageChance: universities.length > 0 ? averageMatch : tierSummary.average,
        strength: profileStrength.percent,
        tiers: tierSummary.tiers,
        totalUniversities: universities.length || tierSummary.total,
        gpa: `${formatGpa(profile?.gpa)} / ${gpaScale}.0`,
        ielts: formatIelts(profile?.ielts_score),
      }),
    [profile, universities.length, averageMatch, tierSummary, profileStrength.percent, gpaScale]
  );

  const nearestTasks = useMemo(
    () =>
      checklist
        .filter((item) => !item.is_completed && item.deadline)
        .sort((a, b) => new Date(a.deadline || '').getTime() - new Date(b.deadline || '').getTime())
        .slice(0, 4),
    [checklist]
  );

  const nextDeadline = nearestTasks[0];
  const nextAction =
    (profile?.ielts_score ?? 0) > 0 && (profile?.ielts_score ?? 0) < 6.5
      ? 'Поднять IELTS до 6.5'
      : portfolio.length === 0
        ? 'Добавить первый проект'
        : completedItems < totalItems
          ? 'Закрыть ближайший шаг'
          : 'Подать заявки в 3–5 вузов';

  const desiredCountriesLabel = useMemo(() => {
    const list = profile?.desired_countries ?? [];
    if (list.length === 0) return 'Не выбраны';
    return list.map((item) => studyCountriesRu[item] || item).join(', ');
  }, [profile]);

  const insights = useMemo(() => {
    const result: Array<{ title: string; text: string; tone: 'neutral' | 'warning' }> = [];

    if ((profile?.ielts_score ?? 0) > 0 && (profile?.ielts_score ?? 0) < 6.5) {
      result.push({
        title: 'Поднять IELTS до 6.5',
        text: 'Это откроет большинство программ категории «Цель» в Европе и Азии.',
        tone: 'warning',
      });
    }

    if (portfolio.length === 0) {
      result.push({
        title: 'Добавить 2 проекта в портфолио',
        text: 'Даже небольшой измеримый результат усиливает мотивационное письмо.',
        tone: 'neutral',
      });
    }

    if (categoryCounts.Reach > categoryCounts.Safety) {
      result.push({
        title: 'Сбалансировать портфель заявок',
        text: 'Добавьте больше программ категории «Запас», чтобы снизить риск пустого результата.',
        tone: 'warning',
      });
    }

    if (checklistProgress < 60 && totalItems > 0) {
      result.push({
        title: 'Закрыть ближайшие задачи',
        text: `Выполнено ${completedItems} из ${totalItems}. Начните с документов и тестов.`,
        tone: 'neutral',
      });
    }

    if (result.length === 0) {
      result.push({
        title: 'Профиль в хорошей форме',
        text: 'Продолжайте закрывать чек-лист и уточняйте дедлайны по выбранным программам.',
        tone: 'neutral',
      });
    }

    return result.slice(0, 3);
  }, [
    profile,
    portfolio,
    categoryCounts,
    checklistProgress,
    completedItems,
    totalItems,
  ]);

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    try {
      if (!event.target.files || event.target.files.length === 0 || !user) return;
      setUploadingImage(true);
      const file = event.target.files[0];
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = (loadEvent) => {
        const image = new Image();
        image.src = loadEvent.target?.result as string;

        image.onload = async () => {
          const canvas = document.createElement('canvas');
          const maxSize = 200;
          let width = image.width;
          let height = image.height;

          if (width > height) {
            if (width > maxSize) {
              height *= maxSize / width;
              width = maxSize;
            }
          } else if (height > maxSize) {
            width *= maxSize / height;
            height = maxSize;
          }

          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext('2d');
          context?.drawImage(image, 0, 0, width, height);
          const base64String = canvas.toDataURL('image/jpeg', 0.85);

          await supabase.from('profiles').update({ avatar_url: base64String }).eq('id', user.id);
          if (refreshProfile) await refreshProfile();
          setUploadingImage(false);
        };
      };
    } catch {
      setUploadingImage(false);
    }
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setSavingProfile(true);

    await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        country,
        specialty,
        gpa: gpa ? parseFloat(gpa) : null,
        ielts_score: ielts ? parseFloat(ielts) : null,
        financial_situation: finance,
        desired_countries: desiredCountries,
      })
      .eq('id', user.id);

    if (refreshProfile) await refreshProfile();
    setIsProfileOpen(false);
    setSavingProfile(false);
  };

  const toggleDesiredCountry = (value: string) => {
    setDesiredCountries((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const toggleChecklistItem = async (item: ChecklistItem) => {
    const newCompleted = !item.is_completed;
    setChecklist((current) =>
      current.map((entry) =>
        entry.id === item.id ? { ...entry, is_completed: newCompleted } : entry
      )
    );

    const { error } = await supabase
      .from('checklist_items')
      .update({ is_completed: newCompleted })
      .eq('id', item.id);

    // Откатываем оптимистичное изменение, если запись не сохранилась.
    if (error) {
      setChecklist((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, is_completed: item.is_completed } : entry
        )
      );
    }
  };

  const openNoteModal = (uniId: string) => {
    setActiveNoteUniId(uniId);
    setNoteText(uniNotes[uniId] || '');
    setNoteStage(uniStages[uniId] || 'research');
  };

  const saveNoteAndStage = async (uniId: string, newNote: string, newStage: AppStage) => {
    if (!user) return;
    setUniNotes((current) => ({ ...current, [uniId]: newNote }));
    setUniStages((current) => ({ ...current, [uniId]: newStage }));
    setActiveNoteUniId(null);

    await supabase
      .from('saved_universities')
      .update({ note: newNote, stage: newStage })
      .eq('user_id', user.id)
      .eq('university_id', uniId);
  };

  const addPortfolioItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !newPortfolioTitle) return;

    const newItem = {
      user_id: user.id,
      title: newPortfolioTitle,
      category: newPortfolioCategory,
      description: newPortfolioDesc,
      date: new Date().toISOString().split('T')[0],
    };

    const { data, error } = await supabase
      .from('user_portfolio')
      .insert(newItem)
      .select()
      .single();

    if (!error && data) {
      setPortfolio((current) => [data as PortfolioItem, ...current]);
      setNewPortfolioTitle('');
      setNewPortfolioDesc('');
      setNewPortfolioCategory('Academic');
      setIsPortfolioModalOpen(false);
    }
  };

  const deletePortfolioItem = async (id: string) => {
    setPortfolio((current) => current.filter((item) => item.id !== id));
    await supabase.from('user_portfolio').delete().eq('id', id);
  };

  const regenerateMatches = async () => {
    if (!user || !profile) return;
    setRegenerating(true);

    const matches = matchUniversities({
      gpa: profile.gpa ?? 0,
      ieltsScore: profile.ielts_score ?? 0,
      specialty: profile.specialty ?? 'Other',
      desiredCountries: profile.desired_countries ?? [],
      financialSituation: profile.financial_situation ?? 'medium',
    });

    const uniRows = matches.map((match) => ({
      user_id: user.id,
      university_id: match.id,
      university_name: match.name,
      country: match.country,
      category: match.category,
      match_score: match.matchScore,
      tuition_fee: match.tuitionUsd,
    }));

    await supabase.from('saved_universities').delete().eq('user_id', user.id);
    if (uniRows.length > 0) await supabase.from('saved_universities').insert(uniRows);

    // Синхронизация без потери отметок: добавляем только новые шаги.
    const { data: existingChecklist } = await supabase
      .from('checklist_items')
      .select('title')
      .eq('user_id', user.id);

    const newItems = pendingChecklistItems(
      (existingChecklist ?? []).map((item) => item.title as string),
      {
        gpa: profile.gpa ?? 0,
        ieltsScore: profile.ielts_score ?? 0,
        specialty: profile.specialty ?? 'Other',
        desiredCountries: profile.desired_countries ?? [],
        financialSituation: profile.financial_situation ?? 'medium',
      }
    );

    if (newItems.length > 0) {
      await supabase.from('checklist_items').insert(
        newItems.map((item) => ({
          user_id: user.id,
          title: item.title,
          description: item.description,
          deadline: item.deadline,
          category: item.category,
        }))
      );
    }

    await fetchData();
    setRegenerating(false);
  };

  // Стабильная ссылка на актуальную функцию подбора для командной палитры.
  const regenerateRef = useRef(regenerateMatches);
  regenerateRef.current = regenerateMatches;

  const openAiWorkspace = (mode: AiMode) => {
    setAiMode(mode);
    setIsAiOpen(true);
  };

  const runResumeReview = () => {
    setResumeReview(analyzeResume(resumeText));
  };

  const runEssayDraft = () => {
    setEssayDraft(buildEssayDraft(essayPrompt, essayNotes));
  };

  const copyEssayDraft = async () => {
    if (!essayDraft || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(essayDraftToText(essayDraft));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const resetCatalogFilters = () => {
    setSearchQuery('');
    setSelectedCountry('all');
    setSelectedSpecialty('all');
    setMaxBudget(50000);
  };

  const toggleCompare = (universityId: string) => {
    setCompareIds((current) => {
      if (current.includes(universityId)) {
        return current.filter((id) => id !== universityId);
      }
      if (current.length >= 3) return current;
      return [...current, universityId];
    });
  };

  const activeNoteUniversity =
    universities.find((item) => item.university_id === activeNoteUniId) || null;

  const activeNoteFullName =
    allUniversities.find((item) => item.id === activeNoteUniId)?.nameRu ||
    activeNoteUniversity?.university_name ||
    'Университет';

  const paletteCommands = useMemo<PaletteCommand[]>(() => {
    const items: PaletteCommand[] = [];

    TABS.forEach((tab) => {
      items.push({
        id: `tab-${tab.id}`,
        label: `Открыть: ${tab.label}`,
        hint: 'раздел кабинета',
        group: 'Разделы',
        action: () => setActiveTab(tab.id),
      });
    });

    items.push(
      {
        id: 'action-share',
        label: 'Поделиться профилем',
        hint: 'Applicant Card',
        group: 'Быстрые действия',
        action: () => setIsShareOpen(true),
      },
      {
        id: 'action-project',
        label: 'Добавить проект',
        hint: 'портфолио',
        group: 'Быстрые действия',
        action: () => setIsPortfolioModalOpen(true),
      },
      {
        id: 'action-calendar',
        label: 'Экспорт календаря',
        hint: '.ics со всеми дедлайнами',
        group: 'Быстрые действия',
        action: () => downloadIcs(allUniversities),
      },
      {
        id: 'action-regenerate',
        label: 'Пересчитать подбор',
        hint: 'обновить шансы',
        group: 'Быстрые действия',
        action: () => {
          void regenerateRef.current();
        },
      },
      {
        id: 'action-resume',
        label: 'Аудит резюме',
        hint: 'AI-инструмент',
        group: 'Быстрые действия',
        action: () => openAiWorkspace('resume'),
      },
      {
        id: 'action-essay',
        label: 'Каркас эссе',
        hint: 'AI-инструмент',
        group: 'Быстрые действия',
        action: () => openAiWorkspace('essay'),
      }
    );

    allUniversities.forEach((university) => {
      items.push({
        id: `uni-${university.id}`,
        label: university.nameRu,
        hint: `${university.countryRu} · #${university.qsRank} QS`,
        group: 'Университеты',
        keywords: `${university.name} ${university.city}`,
        action: () => {
          const match = estimateUniversityMatch(university, matchInput);
          setSelectedUni({
            uni: university,
            category: match.category,
            matchScore: match.matchScore,
          });
        },
      });
    });

    loadDocuments().forEach((document) => {
      items.push({
        id: `doc-${document.id}`,
        label: document.title,
        hint: 'документ · Application Vault',
        group: 'Документы',
        action: () => setActiveTab('documents'),
      });
    });

    communityThreads
      .filter((thread) => thread.status !== 'removed')
      .forEach((thread) => {
        items.push({
          id: `thread-${thread.id}`,
          label: thread.title,
          hint: thread.topic,
          group: 'Сообщество',
          action: () => {
            setCommunityFilter(thread.universityId ?? null);
            setActiveTab('community');
          },
        });
      });

    return items;
  }, [allUniversities, matchInput, communityThreads]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <div className="flex items-center gap-3 text-[12px] text-ink-3">
          <RefreshCw size={15} className="animate-spin text-accent" />
          Синхронизируем профиль…
        </div>
      </div>
    );
  }

  const tabCounts: Record<TabId, number | null> = {
    ai: universities.length,
    catalog: allUniversities.length,
    pipeline: universities.length,
    documents: loadDocuments().length,
    portfolio: portfolio.length,
    compare: compareIds.length,
    insights: null,
    community: communityThreads.filter((thread) => thread.status !== 'removed').length,
  };

  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="wrap flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VectorLogo markSize={30} wordmarkClassName="text-[19px]" />
            <span className="badge badge-neutral hidden sm:inline-flex">кабинет</span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenHome && (
              <button
                type="button"
                onClick={onOpenHome}
                className="btn-ghost btn-sm"
                title="На главную"
              >
                <Home size={16} />
                <span className="hidden sm:inline">Главная</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="btn-icon"
              title="Командная палитра (Ctrl/Cmd + K)"
              aria-label="Открыть командную палитру"
            >
              <Command size={15} />
            </button>
            <ThemeToggle />
            <AudioToggle />

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 transition-colors hover:border-line-strong"
              aria-label="Открыть настройки профиля"
            >
              <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-surface-raised text-[11px] font-semibold text-ink-2">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : profile?.full_name?.[0]?.toUpperCase() ? (
                  profile.full_name[0].toUpperCase()
                ) : (
                  <User size={13} />
                )}
              </span>
              <span className="hidden max-w-[130px] truncate text-[12px] font-medium text-ink-2 sm:block">
                {profile?.full_name || 'Профиль'}
              </span>
            </button>

            <button
              type="button"
              onClick={signOut}
              title="Выйти"
              aria-label="Выйти из аккаунта"
              className="btn-icon"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="wrap py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Кабинет · {todayLabel}</p>
            <h1 className="mt-2.5 text-[27px] font-semibold tracking-[-0.035em] text-ink sm:text-[33px]">
              {getFirstName(profile?.full_name)}, добрый день.
            </h1>
            <p className="mt-1.5 text-[12.5px] text-ink-3">
              {universities.length > 0
                ? `${universities.length} вузов в подборе · средний шанс ${averageMatch}%`
                : 'Профиль готов — запустите первый подбор университетов.'}
            </p>
          </div>

          {activeTab === 'ai' && (
            <div className="flex flex-wrap gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                className="btn-secondary btn-sm"
              >
                <Share2 size={13} />
                Поделиться профилем
              </button>
              <button
                type="button"
                onClick={regenerateMatches}
                disabled={regenerating}
                className="btn-secondary btn-sm"
              >
                <RefreshCw size={13} className={regenerating ? 'animate-spin' : ''} />
                {regenerating ? 'Пересчитываем…' : 'Пересчитать подбор'}
              </button>
            </div>
          )}
        </div>

        {/* Profile summary bar */}
        <section className="panel mt-7 px-5 py-4 sm:px-6" aria-label="Сводка профиля">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <dl className="grid flex-1 grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: 'GPA', value: `${formatGpa(profile?.gpa)} / ${gpaScale}.0` },
                { label: 'IELTS', value: formatIelts(profile?.ielts_score) },
                { label: 'Бюджет', value: formatBudget(profile?.financial_situation) },
                { label: 'Направление', value: profile?.specialty || '—' },
                { label: 'Целевые страны', value: desiredCountriesLabel },
              ].map((metric) => (
                <div key={metric.label} className="min-w-0">
                  <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-3">
                    {metric.label}
                  </dt>
                  <dd className="metric-value mt-1.5 text-[14px] font-medium leading-snug text-ink">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="btn-secondary btn-sm self-start lg:self-auto"
            >
              <Pencil size={13} />
              Редактировать
            </button>
          </div>
        </section>

        {/* Unified tabs */}
        <nav
          className="no-scrollbar mt-8 flex gap-6 overflow-x-auto border-b border-line"
          aria-label="Разделы кабинета"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                data-active={isActive}
                aria-current={isActive ? 'page' : undefined}
                className="tab-item"
              >
                <Icon size={17} />
                {tab.label}
                {tabCounts[tab.id] !== null && (
                  <span className="tnum text-[10.5px] text-ink-3">{tabCounts[tab.id]}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Overview hub + AI matching */}
        {activeTab === 'ai' && (
          <div className="tab-panel mt-7 space-y-8">
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Средний шанс',
                    value: `${averageMatch}%`,
                    note: 'по вашему подбору',
                  },
                  {
                    label: 'Готовность',
                    value: `${checklistProgress}%`,
                    note: totalItems > 0 ? `${completedItems}/${totalItems} шагов` : 'нет шагов',
                  },
                  {
                    label: 'Ближайший дедлайн',
                    value: nextDeadline
                      ? `${Math.max(0, daysUntil(nextDeadline.deadline) ?? 0)} дн.`
                      : '—',
                    note: nextDeadline
                      ? formatShortDate(new Date(nextDeadline.deadline || ''))
                      : 'всё спокойно',
                  },
                  {
                    label: 'Проекты',
                    value: String(portfolio.length),
                    note: 'в портфолио',
                  },
                ].map((metric) => (
                  <div key={metric.label} className="glass-panel px-4 py-4">
                    <p className="text-[9px] uppercase tracking-[0.18em] text-ink-3">
                      {metric.label}
                    </p>
                    <p className="metric-value mt-2 text-[26px] font-semibold leading-none text-ink">
                      {metric.value}
                    </p>
                    <p className="mt-1.5 text-[10px] text-ink-3">{metric.note}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
                <section className="glass-panel p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                      Быстрый старт
                    </h2>
                    <span className="text-[9px] uppercase tracking-[0.14em] text-ink-3">
                      ежедневный маршрут
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {[
                      {
                        icon: FileText,
                        title: 'Аудит резюме',
                        note: 'Структура и результаты',
                        action: () => openAiWorkspace('resume'),
                      },
                      {
                        icon: PenLine,
                        title: 'Каркас эссе',
                        note: 'Четыре смысловых блока',
                        action: () => openAiWorkspace('essay'),
                      },
                      {
                        icon: ArrowLeftRight,
                        title: 'Сравнить вузы',
                        note: 'До трёх программ рядом',
                        action: () => setActiveTab('catalog'),
                      },
                      {
                        icon: Clock,
                        title: 'Дедлайны',
                        note: 'Шаги и сроки',
                        action: () => setActiveTab('pipeline'),
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          type="button"
                          onClick={item.action}
                          className="group flex items-center gap-3 border border-line px-3 py-3 text-left transition-colors hover:border-line-strong hover:bg-white/[0.03]"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line text-ink-2">
                            <Icon size={18} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[11.5px] font-medium text-ink">
                              {item.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[9.5px] uppercase tracking-[0.1em] text-ink-3">
                              {item.note}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="glass-panel p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                      Сила профиля
                    </h2>
                    <span className="metric-value text-[24px] font-semibold leading-none text-ink">
                      {profileStrength.percent}%
                    </span>
                  </div>

                  <div
                    className="mt-3 h-[3px] w-full bg-line"
                    role="progressbar"
                    aria-valuenow={profileStrength.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full bg-ink transition-all duration-500"
                      style={{ width: `${profileStrength.percent}%` }}
                    />
                  </div>

                  <p className="mt-3 text-[10.5px] leading-relaxed text-ink-3">
                    Следующий шаг: <span className="text-ink-2">{nextAction}</span>
                  </p>
                  {profileStrength.missing.length > 0 && (
                    <p className="mt-1.5 text-[9.5px] uppercase leading-relaxed tracking-[0.08em] text-ink-3">
                      Не хватает: {profileStrength.missing.slice(0, 3).join(' · ')}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsProfileOpen(true)}
                    className="btn-secondary btn-sm mt-4"
                  >
                    <Pencil size={13} />
                    Дозаполнить профиль
                  </button>
                </section>
              </div>

              <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
                <section className="glass-panel p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                      Персональные рекомендации
                    </h2>
                    <span className="text-[9px] uppercase tracking-[0.14em] text-ink-3">
                      под ваш профиль
                    </span>
                  </div>

                  <div className="mt-3 divide-y divide-line border-t border-line">
                    {insights.map((insight, index) => (
                      <div key={insight.title} className="flex gap-3 py-3">
                        <span className="tnum pt-0.5 text-[9px] tracking-[0.14em] text-ink-3">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-medium text-ink">{insight.title}</p>
                          <p className="mt-1 text-[10.5px] leading-relaxed text-ink-3">
                            {insight.text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <WeeklyReadiness baseStrength={profileStrength.percent} />
              </div>
            </div>

            <WhatIfSimulator
              baseInput={matchInput}
              universities={allUniversities}
              onOpenUniversity={(universityId) => {
                const university = allUniversities.find((item) => item.id === universityId);
                if (!university) return;
                const match = estimateUniversityMatch(university, matchInput);
                setSelectedUni({
                  uni: university,
                  category: match.category,
                  matchScore: match.matchScore,
                });
              }}
            />

            <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[14px] font-medium text-ink">Рекомендованные программы</h2>
                <span className="text-[11px] text-ink-3">
                  <span className="tnum">{universities.length}</span> в подборе
                </span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {(['Safety', 'Target', 'Reach'] as UniversityCategory[]).map((category) => {
                  const meta = CATEGORY_META[category];
                  const Icon = meta.icon;
                  return (
                    <div key={category} className="panel-flat px-3.5 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`badge ${meta.badge}`}>
                          <Icon size={11} />
                          {meta.label}
                        </span>
                        <span className="metric-value text-[19px] font-semibold text-ink">
                          {categoryCounts[category]}
                        </span>
                      </div>
                      <p className="mt-2 text-[10.5px] text-ink-3">{meta.hint}</p>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {universities.length === 0 ? (
                  <div className="panel-flat border-dashed px-6 py-12 text-center">
                    <p className="text-[13px] text-ink-2">Пока нет подобранных вузов</p>
                    <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-ink-3">
                      Нажмите «Пересчитать подбор», чтобы сопоставить профиль с программами.
                    </p>
                    <button
                      type="button"
                      onClick={regenerateMatches}
                      className="btn-primary btn-sm mt-5"
                    >
                      Запустить подбор
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                ) : (
                  universities.map((item) => {
                    const fullUniversity = allUniversities.find(
                      (university) => university.id === item.university_id
                    );
                    const meta = CATEGORY_META[item.category];
                    const Icon = meta.icon;
                    const note = uniNotes[item.university_id];

                    return (
                      <article
                        key={item.id}
                        className="panel panel-hover group px-4 py-4 sm:px-5"
                      >
                        <div className="flex items-start gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`badge ${meta.badge}`}>
                                <Icon size={11} />
                                {meta.label}
                              </span>
                              <span className="tnum text-[11px] text-ink-3">
                                {item.match_score}% совпадение
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (fullUniversity) {
                                  setSelectedUni({
                                    uni: fullUniversity,
                                    category: item.category,
                                    matchScore: item.match_score,
                                  });
                                }
                              }}
                              className="mt-2 block text-left"
                            >
                              <h3 className="text-[14px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                                {fullUniversity?.nameRu || item.university_name}
                              </h3>
                              <p className="mt-0.5 truncate text-[11px] text-ink-3">
                                {fullUniversity?.name || item.university_name} ·{' '}
                                {studyCountriesRu[item.country] || item.country}
                              </p>
                            </button>

                            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-ink-3">
                              <span className="inline-flex items-center gap-1.5">
                                <DollarSign size={13} />
                                <span className="tnum">
                                  {formatMoney(item.tuition_fee)} / год
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar size={13} />
                                до {formatApplicationDeadline(item.university_id)}
                              </span>
                              {fullUniversity && (
                                <span className="hidden items-center gap-1.5 sm:inline-flex">
                                  <BookOpen size={13} />
                                  {fullUniversity.specialtiesRu[0]}
                                </span>
                              )}
                            </div>

                            {note && (
                              <p className="mt-3 rounded-none border border-line bg-white/[0.02] px-2.5 py-2 text-[11px] leading-relaxed text-ink-2">
                                {note}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <button
                              type="button"
                              onClick={() => openNoteModal(item.university_id)}
                              className="btn-icon"
                              aria-label="Заметка и этап заявки"
                              title="Заметка и этап"
                            >
                              <MessageSquare size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (fullUniversity) {
                                  setSelectedUni({
                                    uni: fullUniversity,
                                    category: item.category,
                                    matchScore: item.match_score,
                                  });
                                }
                              }}
                              className="btn-icon"
                              aria-label="Открыть карточку университета"
                              title="Открыть"
                            >
                              <ArrowUpRight size={14} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>

            <aside className="space-y-5 lg:sticky lg:top-24">
              <section className="panel p-5" aria-label="Шаги поступления">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                    Шаги поступления
                  </h2>
                  <span className="tnum text-[11px] text-ink-3">
                    {completedItems}/{totalItems}
                  </span>
                </div>

                <div className="mt-3">
                  <div
                    className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.07]"
                    role="progressbar"
                    aria-valuenow={checklistProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Прогресс подготовки"
                  >
                    <div
                      className="h-full rounded-full bg-safety transition-all duration-500"
                      style={{ width: `${checklistProgress}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10.5px] text-ink-3">
                    <span>{checklistProgress}% готовности</span>
                    <span>{totalItems - completedItems} осталось</span>
                  </div>
                </div>

                <div className="mt-4 space-y-1">
                  {checklist.length === 0 ? (
                    <p className="py-3 text-[11.5px] leading-relaxed text-ink-3">
                      Задачи появятся после пересчёта подбора.
                    </p>
                  ) : (
                    checklist.map((item) => {
                      const days = daysUntil(item.deadline);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleChecklistItem(item)}
                          aria-pressed={item.is_completed}
                          className="group flex w-full items-start gap-2.5 rounded-none px-1.5 py-2 text-left transition-colors hover:bg-white/[0.03]"
                        >
                          <span
                            className={`mt-0.5 shrink-0 ${
                              item.is_completed ? 'text-safety' : 'text-ink-3'
                            }`}
                          >
                            {item.is_completed ? <Check size={16} /> : <Circle size={16} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-[11.5px] leading-snug ${
                                item.is_completed
                                  ? 'text-ink-3 line-through'
                                  : 'text-ink-2'
                              }`}
                            >
                              {item.title}
                            </span>
                            <span className="mt-0.5 flex items-center gap-2 text-[10px] text-ink-3">
                              <span>{CHECKLIST_CATEGORY[item.category] || item.category}</span>
                              {days !== null && !item.is_completed && (
                                <>
                                  <span className="h-0.5 w-0.5 rounded-full bg-ink-3" />
                                  <span className={`tnum ${deadlineTone(days)}`}>
                                    {days < 0
                                      ? `просрочено на ${Math.abs(days)} дн.`
                                      : days === 0
                                        ? 'сегодня'
                                        : `${days} дн.`}
                                  </span>
                                </>
                              )}
                            </span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="panel p-2" aria-label="AI-инструменты">
                <p className="px-3 pb-2 pt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-3">
                  AI-инструменты
                </p>

                <button
                  type="button"
                  onClick={() => openAiWorkspace('resume')}
                  className="tool-row"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-white/[0.03] text-ink-2">
                    <FileText size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium text-ink">Аудит резюме</span>
                    <span className="block truncate text-[10.5px] text-ink-3">
                      Структура, результаты, глаголы
                    </span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-ink-3" />
                </button>

                <button
                  type="button"
                  onClick={() => openAiWorkspace('essay')}
                  className="tool-row"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-white/[0.03] text-ink-2">
                    <PenLine size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium text-ink">Помощь с эссе</span>
                    <span className="block truncate text-[10.5px] text-ink-3">
                      Каркас и первые абзацы
                    </span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-ink-3" />
                </button>
              </section>
            </aside>
            </div>
          </div>
        )}

        {/* Catalog */}
        {activeTab === 'catalog' && (
          <div className="mt-7 space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[14px] font-medium text-ink">Каталог университетов</h2>
                <p className="mt-1 text-[11.5px] text-ink-3">
                  Шанс рассчитан по вашему профилю — без ручных настроек.
                </p>
              </div>
              <span className="tnum text-[11px] text-ink-3">
                Найдено {filteredCatalogUniversities.length}
              </span>
            </div>

            <div className="panel grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Вуз или город"
                  aria-label="Поиск университета"
                  className="field pl-9"
                />
              </div>

              <select
                value={selectedCountry}
                onChange={(event) => setSelectedCountry(event.target.value)}
                aria-label="Страна"
                className="field"
              >
                <option value="all">Все страны</option>
                {Object.entries(studyCountriesRu).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={selectedSpecialty}
                onChange={(event) => setSelectedSpecialty(event.target.value)}
                aria-label="Специальность"
                className="field"
              >
                <option value="all">Все специальности</option>
                {catalogSpecialties.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                value={maxBudget}
                onChange={(event) => setMaxBudget(Number(event.target.value))}
                aria-label="Бюджет"
                className="field"
              >
                <option value={50000}>Бюджет: любой</option>
                <option value={10000}>До $10 000 / год</option>
                <option value={20000}>До $20 000 / год</option>
                <option value={35000}>До $35 000 / год</option>
              </select>
            </div>

            {filteredCatalogUniversities.length === 0 ? (
              <div className="panel-flat border-dashed px-6 py-14 text-center">
                <p className="text-[13px] text-ink-2">Ничего не найдено</p>
                <p className="mt-1.5 text-[11.5px] text-ink-3">
                  Ослабьте фильтры или измените запрос.
                </p>
                <button
                  type="button"
                  onClick={resetCatalogFilters}
                  className="btn-secondary btn-sm mt-5"
                >
                  Сбросить фильтры
                </button>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredCatalogUniversities.map((university) => {
                  const match = estimateUniversityMatch(university, catalogMatchInput);
                  const meta = CATEGORY_META[match.category];
                  const Icon = meta.icon;

                  return (
                    <article
                      key={university.id}
                      className="panel panel-hover group flex flex-col overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedUni({
                            uni: university,
                            category: match.category,
                            matchScore: match.matchScore,
                          })
                        }
                        className="flex-1 px-5 py-4 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`badge ${meta.badge}`}>
                            <Icon size={13} />
                            {meta.label}
                          </span>
                          <span className="tnum text-[11px] text-ink-3">
                            {match.matchScore}%
                          </span>
                          <span className="badge badge-neutral ml-auto">
                            <MapPin size={12} />
                            {university.countryRu}, {university.cityRu}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-[14px] font-medium leading-snug text-ink">
                          {university.nameRu}
                        </h3>
                        <p className="mt-0.5 truncate text-[11px] text-ink-3">
                          {university.name}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {university.specialtiesRu.slice(0, 2).map((item) => (
                            <span
                              key={item}
                              className="rounded-none border border-line px-2 py-0.5 text-[10px] text-ink-3"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </button>

                      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-3">
                          <span className="inline-flex items-center gap-1.5">
                            <DollarSign size={13} />
                            <span className="tnum">{formatMoney(university.tuitionUsd)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={13} />
                            до {formatApplicationDeadline(university.id)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => toggleCompare(university.id)}
                            aria-pressed={compareIds.includes(university.id)}
                            aria-label={`Сравнить ${university.nameRu}`}
                            title="Добавить к сравнению"
                            className={`btn-icon ${
                              compareIds.includes(university.id)
                                ? 'border-ink text-ink'
                                : ''
                            }`}
                          >
                            <ArrowLeftRight size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setSelectedUni({
                                uni: university,
                                category: match.category,
                                matchScore: match.matchScore,
                              })
                            }
                            className="btn-icon"
                            aria-label={`Открыть ${university.nameRu}`}
                          >
                            <ArrowUpRight size={15} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Pipeline */}
        {activeTab === 'pipeline' && (
          <div className="tab-panel mt-7 space-y-5">
            <div>
              <h2 className="text-[14px] font-medium text-ink">Трекер заявок</h2>
              <p className="mt-1 text-[11.5px] text-ink-3">
                Откройте карточку университета, чтобы сменить этап или добавить заметку.
              </p>
            </div>

            <DeadlineCalendar
              universities={
                universities.length > 0
                  ? universities
                      .map((item) =>
                        allUniversities.find((university) => university.id === item.university_id)
                      )
                      .filter((university): university is University => Boolean(university))
                  : allUniversities
              }
              onOpenUniversity={(universityId) => {
                const university = allUniversities.find((item) => item.id === universityId);
                if (!university) return;
                const match = estimateUniversityMatch(university, matchInput);
                setSelectedUni({
                  uni: university,
                  category: match.category,
                  matchScore: match.matchScore,
                });
              }}
            />

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {STAGES.map((stage) => {
                const stageUniversities = universities.filter(
                  (item) => (uniStages[item.university_id] || 'research') === stage.id
                );

                return (
                  <section key={stage.id} className="panel-flat p-3">
                    <div className="flex items-start justify-between gap-2 px-1 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                          <h3 className="text-[12px] font-medium text-ink">{stage.label}</h3>
                        </div>
                        <p className="mt-1 pl-3.5 text-[10px] text-ink-3">{stage.hint}</p>
                      </div>
                      <span className="tnum text-[11px] text-ink-3">
                        {stageUniversities.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {stageUniversities.length === 0 ? (
                        <div className="rounded-none border border-dashed border-line px-3 py-6 text-center text-[10.5px] text-ink-3">
                          Пусто
                        </div>
                      ) : (
                        stageUniversities.map((item) => {
                          const meta = CATEGORY_META[item.category];
                          const fullUniversity = allUniversities.find(
                            (university) => university.id === item.university_id
                          );

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => openNoteModal(item.university_id)}
                              className="w-full border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-raised"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className={`badge ${meta.badge}`}>{meta.label}</span>
                                <span className="tnum text-[10px] text-ink-3">
                                  {item.match_score}%
                                </span>
                              </div>
                              <p className="mt-1.5 text-[11.5px] font-medium leading-snug text-ink">
                                {fullUniversity?.nameRu || item.university_name}
                              </p>
                              <p className="mt-0.5 text-[10px] text-ink-3">
                                {studyCountriesRu[item.country] || item.country}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* Documents */}
        {activeTab === 'documents' && (
          <div className="tab-panel">
            <DocumentsVault
              universities={allUniversities}
              onOpenResume={() => openAiWorkspace('resume')}
              onOpenEssay={() => openAiWorkspace('essay')}
            />
          </div>
        )}

        {/* Portfolio */}
        {activeTab === 'portfolio' && (
          <div className="tab-panel mt-7 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[14px] font-medium text-ink">Портфолио</h2>
                <p className="mt-1 text-[11.5px] text-ink-3">
                  Проекты, олимпиады и достижения — материал для эссе и резюме.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPortfolioModalOpen(true)}
                className="btn-primary btn-sm self-start sm:self-auto"
              >
                <Plus size={13} />
                Добавить
              </button>
            </div>

            {portfolio.length === 0 ? (
              <div className="panel-flat border-dashed px-6 py-14 text-center">
                <p className="text-[13px] text-ink-2">Портфолио пока пусто</p>
                <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-ink-3">
                  Начните с одного проекта: роль, срок и измеримый результат. Этого достаточно
                  для первого черновика.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPortfolioModalOpen(true)}
                  className="btn-secondary btn-sm mt-5"
                >
                  <Plus size={13} />
                  Добавить проект
                </button>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {portfolio.map((item) => (
                  <article key={item.id} className="panel flex flex-col px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="badge badge-neutral">{item.category}</span>
                      <button
                        type="button"
                        onClick={() => deletePortfolioItem(item.id)}
                        className="btn-icon h-7 w-7 border-transparent text-ink-3 hover:text-danger"
                        aria-label={`Удалить ${item.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <h3 className="mt-3 text-[13px] font-medium leading-snug text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-[11.5px] leading-relaxed text-ink-3">
                      {item.description || 'Без описания'}
                    </p>

                    <p className="mt-4 border-t border-line pt-3 text-[10px] text-ink-3">
                      {item.date}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Compare */}
        {activeTab === 'compare' && (
          <div className="tab-panel mt-7 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[14px] font-medium text-ink">Сравнение университетов</h2>
                <p className="mt-1 text-[11.5px] text-ink-3">
                  До трёх программ рядом: шанс, стоимость, требования и дедлайн.
                </p>
              </div>
              {compareUniversities.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalog')}
                    className="btn-secondary btn-sm"
                  >
                    <Plus size={13} />
                    Добавить
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareIds([])}
                    className="btn-ghost btn-sm"
                  >
                    Очистить
                  </button>
                </div>
              )}
            </div>

            {compareUniversities.length === 0 ? (
              <div className="glass-panel px-6 py-14 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center border border-line text-ink-2">
                  <ArrowLeftRight size={24} />
                </span>
                <p className="mt-5 text-[13px] text-ink-2">Пока ничего не выбрано</p>
                <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-ink-3">
                  Откройте каталог и добавьте до трёх университетов кнопкой сравнения.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="btn-primary btn-sm mt-5"
                >
                  Перейти в каталог
                  <ArrowUpRight size={13} />
                </button>
              </div>
            ) : (
              <>
                <div
                  className={`grid gap-3 ${
                    compareUniversities.length === 1 ? '' : 'md:grid-cols-2 xl:grid-cols-3'
                  }`}
                >
                  {compareUniversities.map((university) => {
                    const match = estimateUniversityMatch(university, matchInput);
                    const meta = CATEGORY_META[match.category];
                    const Icon = meta.icon;

                    return (
                      <article key={university.id} className="glass-panel flex flex-col p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`badge ${meta.badge}`}>
                            <Icon size={13} />
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(university.id)}
                            aria-label={`Убрать ${university.nameRu} из сравнения`}
                            className="btn-icon h-7 w-7 border-transparent text-ink-3 hover:text-danger"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        <h3 className="mt-3 font-display text-[14px] font-medium leading-snug text-ink">
                          {university.nameRu}
                        </h3>
                        <p className="mt-1 text-[10.5px] text-ink-3">
                          {university.countryRu} · {university.cityRu}
                        </p>

                        <div className="mt-4 grid grid-cols-2 border-l border-t border-line">
                          <div className="border-b border-r border-line px-3 py-2.5">
                            <p className="metric-value text-[18px] font-semibold leading-none text-ink">
                              {match.matchScore}%
                            </p>
                            <p className="mt-1 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
                              шанс
                            </p>
                          </div>
                          <div className="border-b border-r border-line px-3 py-2.5">
                            <p className="metric-value text-[18px] font-semibold leading-none text-ink">
                              {formatMoney(university.tuitionUsd)}
                            </p>
                            <p className="mt-1 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
                              в год
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedUni({
                              uni: university,
                              category: match.category,
                              matchScore: match.matchScore,
                            })
                          }
                          className="btn-secondary btn-sm mt-4"
                        >
                          Открыть карточку
                          <ArrowUpRight size={13} />
                        </button>
                      </article>
                    );
                  })}
                </div>

                <div className="overflow-x-auto border border-line">
                  <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-line">
                        <th className="w-40 px-4 py-3 text-[9px] font-medium uppercase tracking-[0.16em] text-ink-3">
                          Параметр
                        </th>
                        {compareUniversities.map((university) => (
                          <th
                            key={university.id}
                            className="px-4 py-3 text-[11px] font-medium text-ink"
                          >
                            {university.nameRu}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(
                        [
                          {
                            label: 'Шанс',
                            get: (university: University) =>
                              `${estimateUniversityMatch(university, matchInput).matchScore}%`,
                          },
                          {
                            label: 'Категория',
                            get: (university: University) =>
                              CATEGORY_META[
                                estimateUniversityMatch(university, matchInput).category
                              ].label,
                          },
                          {
                            label: 'Обучение / год',
                            get: (university: University) => formatMoney(university.tuitionUsd),
                          },
                          {
                            label: 'QS рейтинг',
                            get: (university: University) => `#${university.qsRank}`,
                          },
                          {
                            label: 'Мин. GPA',
                            get: (university: University) => university.minGpa.toFixed(2),
                          },
                          {
                            label: 'Мин. IELTS',
                            get: (university: University) => university.minIelts.toFixed(1),
                          },
                          {
                            label: 'Локация',
                            get: (university: University) =>
                              `${university.countryRu}, ${university.cityRu}`,
                          },
                          {
                            label: 'Специальности',
                            get: (university: University) =>
                              university.specialtiesRu.slice(0, 2).join(', '),
                          },
                          {
                            label: 'Дедлайн',
                            get: (university: University) =>
                              formatApplicationDeadline(university.id),
                          },
                        ] as Array<{ label: string; get: (university: University) => string }>
                      ).map((row) => (
                        <tr key={row.label} className="border-b border-line last:border-0">
                          <th className="px-4 py-3 text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-3">
                            {row.label}
                          </th>
                          {compareUniversities.map((university) => (
                            <td
                              key={university.id}
                              className="px-4 py-3 text-[11.5px] text-ink-2"
                            >
                              {row.get(university)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-3">
                  Сравнение ограничено тремя программами. Данные носят справочный характер.
                </p>
              </>
            )}
          </div>
        )}

        {/* Insights */}
        {activeTab === 'insights' && (
          <div className="tab-panel mt-7 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'Средний шанс', value: `${averageMatch}%`, note: 'по подбору' },
                { label: 'Готовность', value: `${checklistProgress}%`, note: 'чек-лист' },
                {
                  label: 'Заявок в работе',
                  value: String(universities.length),
                  note: 'в трекере',
                },
                {
                  label: 'Проектов',
                  value: String(portfolio.length),
                  note: 'в портфолио',
                },
              ].map((metric) => (
                <div key={metric.label} className="panel px-5 py-4">
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-3">
                    {metric.label}
                  </p>
                  <p className="metric-value mt-2 text-[28px] font-semibold leading-none text-ink">
                    {metric.value}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-ink-3">{metric.note}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <section className="panel px-5 py-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[13px] font-medium text-ink">Распределение шансов</h2>
                  <span className="tnum text-[11px] text-ink-3">{universities.length} вузов</span>
                </div>

                <div className="mt-5 space-y-4">
                  {(['Safety', 'Target', 'Reach'] as UniversityCategory[]).map((category) => {
                    const meta = CATEGORY_META[category];
                    const count = categoryCounts[category];
                    const width = universities.length
                      ? Math.round((count / universities.length) * 100)
                      : 0;

                    return (
                      <div key={category}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-ink-2">{meta.label}</span>
                          <span className="tnum text-ink-3">
                            {count} · {width}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full ${meta.bar} transition-all duration-500`}
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-5 border-t border-line pt-4 text-[11px] leading-relaxed text-ink-3">
                  Сбалансированный портфель: 30–40% «Запас», 40–50% «Цель», 15–25% «Мечта».
                </p>
              </section>

              <section className="panel px-5 py-5">
                <h2 className="text-[13px] font-medium text-ink">Ближайшие дедлайны</h2>

                <div className="mt-4 space-y-2.5">
                  {nearestTasks.length === 0 ? (
                    <p className="text-[11.5px] leading-relaxed text-ink-3">
                      Активных дедлайнов нет. Проверьте шаги после пересчёта подбора.
                    </p>
                  ) : (
                    nearestTasks.map((task) => {
                      const days = daysUntil(task.deadline);
                      return (
                        <div
                          key={task.id}
                          className="flex items-start justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[11.5px] text-ink-2">{task.title}</p>
                            <p className="mt-0.5 text-[10px] text-ink-3">
                              {task.deadline ? formatShortDate(new Date(task.deadline)) : '—'}
                            </p>
                          </div>
                          <span className={`tnum shrink-0 text-[10.5px] ${deadlineTone(days)}`}>
                            {days === null
                              ? '—'
                              : days < 0
                                ? 'просрочено'
                                : days === 0
                                  ? 'сегодня'
                                  : `${days} дн.`}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            <section className="panel px-5 py-5">
              <h2 className="text-[13px] font-medium text-ink">Что усилит профиль</h2>
              <div className="mt-4 grid gap-2.5 md:grid-cols-3">
                {insights.map((insight) => (
                  <div
                    key={insight.title}
                    className="rounded-none border border-line bg-white/[0.02] px-3.5 py-3"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          insight.tone === 'warning' ? 'bg-target' : 'bg-accent'
                        }`}
                      />
                      <p className="text-[11.5px] font-medium text-ink">{insight.title}</p>
                    </div>
                    <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink-3">
                      {insight.text}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Community */}
        {activeTab === 'community' && (
          <div className="tab-panel">
            <CommunityThreads
              universities={allUniversities}
              initialUniversityId={communityFilter}
              onClearFilter={() => setCommunityFilter(null)}
            />
          </div>
        )}
      </main>

      {/* Profile modal */}
      <Modal
        open={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title="Профиль"
        description="Эти данные используются для расчёта шансов и подбора программ."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsProfileOpen(false)}
              className="btn-ghost btn-sm"
            >
              Отмена
            </button>
            <button
              type="submit"
              form="profile-form"
              disabled={savingProfile}
              className="btn-primary btn-sm"
            >
              <Save size={13} />
              {savingProfile ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </>
        }
      >
        <form id="profile-form" onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-line bg-surface-raised text-[15px] font-semibold text-ink-2">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : profile?.full_name?.[0]?.toUpperCase() ? (
                profile.full_name[0].toUpperCase()
              ) : (
                <User size={17} />
              )}
            </span>
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="btn-secondary btn-sm"
              >
                <Upload size={13} />
                {uploadingImage ? 'Загрузка…' : 'Загрузить фото'}
              </button>
              <p className="mt-1 text-[10px] text-ink-3">JPG или PNG, до 2 МБ</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <div>
            <label htmlFor="profile-name" className="label">
              Имя
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="field"
              placeholder="Ваше имя"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="profile-gpa" className="label mb-0">
                  GPA
                </label>
                <div
                  role="group"
                  aria-label="Шкала GPA"
                  className="inline-flex border border-line"
                >
                  {([4, 5] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => setGpaScale(scale)}
                      aria-pressed={gpaScale === scale}
                      className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.1em] transition-colors ${
                        gpaScale === scale
                          ? 'bg-ink text-bg'
                          : 'text-ink-3 hover:text-ink-2'
                      }`}
                    >
                      {scale}.0
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="profile-gpa"
                type="number"
                step="0.01"
                min="0"
                max={gpaScale}
                inputMode="decimal"
                value={gpa}
                onChange={(event) => setGpa(event.target.value)}
                className="field tnum"
                placeholder={gpaScale === 5 ? '4.60' : '3.80'}
              />
              <p className="mt-1.5 text-[10px] text-ink-3">
                Шкала {gpaScale}.0 · для расчёта приводится к 4.0
              </p>
            </div>
            <div>
              <label htmlFor="profile-ielts" className="label">
                IELTS
              </label>
              <input
                id="profile-ielts"
                type="number"
                step="0.5"
                min="0"
                max="9"
                inputMode="decimal"
                value={ielts}
                onChange={(event) => setIelts(event.target.value)}
                className="field tnum"
                placeholder="7.0"
              />
              <p className="mt-1.5 text-[10px] text-ink-3">Формат: 7.0</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-country" className="label">
                Откуда вы
              </label>
              <select
                id="profile-country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="field"
              >
                <option value="">Не указано</option>
                {originCountries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="profile-specialty" className="label">
                Направление
              </label>
              <select
                id="profile-specialty"
                value={specialty}
                onChange={(event) => setSpecialty(event.target.value)}
                className="field"
              >
                <option value="">Не указано</option>
                {profileSpecialties.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="profile-finance" className="label">
              Бюджет в год
            </label>
            <select
              id="profile-finance"
              value={finance}
              onChange={(event) => setFinance(event.target.value)}
              className="field"
            >
              {financialOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="label">Целевые страны</span>
            <div className="flex flex-wrap gap-1.5">
              {studyCountries.map((item) => {
                const active = desiredCountries.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleDesiredCountry(item)}
                    aria-pressed={active}
                    className={`rounded-full border px-2.5 py-1 text-[10.5px] transition-all ${
                      active
                        ? 'border-accent/40 bg-accent-soft text-accent'
                        : 'border-line text-ink-3 hover:border-line-strong hover:text-ink-2'
                    }`}
                  >
                    {studyCountriesRu[item] || item}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Note / stage modal */}
      <Modal
        open={Boolean(activeNoteUniId)}
        onClose={() => setActiveNoteUniId(null)}
        title="Заметка и этап"
        description={activeNoteFullName}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActiveNoteUniId(null)}
              className="btn-ghost btn-sm"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeNoteUniId) saveNoteAndStage(activeNoteUniId, noteText, noteStage);
              }}
              className="btn-primary btn-sm"
            >
              <Save size={13} />
              Сохранить
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="note-stage" className="label">
              Этап заявки
            </label>
            <select
              id="note-stage"
              value={noteStage}
              onChange={(event) => setNoteStage(event.target.value as AppStage)}
              className="field"
            >
              <option value="research">Изучение</option>
              <option value="essay">Эссе и документы</option>
              <option value="submitted">Заявка отправлена</option>
              <option value="accepted">Оффер получен</option>
            </select>
          </div>

          <div>
            <label htmlFor="note-text" className="label">
              Личная заметка
            </label>
            <textarea
              id="note-text"
              rows={4}
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="Требования, контакты, вопросы к приёмной комиссии…"
              className="field"
            />
          </div>
        </div>
      </Modal>

      {/* Portfolio modal */}
      <Modal
        open={isPortfolioModalOpen}
        onClose={() => setIsPortfolioModalOpen(false)}
        title="Новое достижение"
        description="Коротко: что сделали, зачем и с каким результатом."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsPortfolioModalOpen(false)}
              className="btn-ghost btn-sm"
            >
              Отмена
            </button>
            <button type="submit" form="portfolio-form" className="btn-primary btn-sm">
              <Plus size={13} />
              Добавить
            </button>
          </>
        }
      >
        <form id="portfolio-form" onSubmit={addPortfolioItem} className="space-y-4">
          <div>
            <label htmlFor="portfolio-title" className="label">
              Название
            </label>
            <input
              id="portfolio-title"
              type="text"
              required
              value={newPortfolioTitle}
              onChange={(event) => setNewPortfolioTitle(event.target.value)}
              className="field"
              placeholder="Например, проект по анализу трафика"
            />
          </div>

          <div>
            <label htmlFor="portfolio-category" className="label">
              Категория
            </label>
            <select
              id="portfolio-category"
              value={newPortfolioCategory}
              onChange={(event) => setNewPortfolioCategory(event.target.value)}
              className="field"
            >
              <option value="Academic">Академическое</option>
              <option value="Extracurricular">Внеучебное / волонтёрство</option>
              <option value="Tech & Design">Технологии и дизайн</option>
            </select>
          </div>

          <div>
            <label htmlFor="portfolio-description" className="label">
              Описание
            </label>
            <textarea
              id="portfolio-description"
              rows={4}
              value={newPortfolioDesc}
              onChange={(event) => setNewPortfolioDesc(event.target.value)}
              className="field"
              placeholder="Роль, срок, измеримый результат"
            />
          </div>
        </form>
      </Modal>

      {/* AI workspace modal */}
      <Modal
        open={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        title="AI-воркспейс"
        description="Черновой разбор без отправки данных на сервер."
        size="lg"
      >
        <div className="mb-5 flex w-fit gap-1 rounded-full border border-line bg-white/[0.025] p-1">
          {[
            { id: 'resume' as AiMode, label: 'Резюме', icon: FileText },
            { id: 'essay' as AiMode, label: 'Эссе', icon: PenLine },
          ].map((item) => {
            const Icon = item.icon;
            const active = aiMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAiMode(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-all ${
                  active
                    ? 'bg-surface-raised text-ink shadow-float'
                    : 'text-ink-3 hover:text-ink-2'
                }`}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </div>

        {aiMode === 'resume' && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="resume-text" className="label mb-0">
                  Текст резюме
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResumeText(SAMPLE_RESUME);
                    setResumeReview(null);
                  }}
                  className="text-[10.5px] text-ink-3 transition-colors hover:text-ink-2"
                >
                  Заполнить примером
                </button>
              </div>
              <textarea
                id="resume-text"
                rows={8}
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                placeholder="Вставьте черновик резюме: опыт, образование, проекты, навыки…"
                className="field"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-[10.5px] leading-relaxed text-ink-3">
                Локальная эвристика: структура, цифры и глаголы действия.
              </p>
              <button
                type="button"
                onClick={runResumeReview}
                disabled={resumeText.trim().length < 20}
                className="btn-primary btn-sm"
              >
                <Sparkles size={13} />
                Разобрать
              </button>
            </div>

            {resumeReview && (
              <div className="panel-flat px-4 py-4">
                <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-ink-3">
                      Оценка черновика
                    </p>
                    <p className="metric-value mt-1 text-[32px] font-semibold leading-none text-ink">
                      {resumeReview.score}
                      <span className="text-[14px] text-ink-3"> / 100</span>
                    </p>
                  </div>
                  <span
                    className={`badge ${
                      resumeReview.score >= 75
                        ? 'badge-safety'
                        : resumeReview.score >= 55
                          ? 'badge-target'
                          : 'badge-reach'
                    }`}
                  >
                    {resumeReview.score >= 75
                      ? 'сильная база'
                      : resumeReview.score >= 55
                        ? 'есть что усилить'
                        : 'нужен черновик'}
                  </span>
                </div>

                <p className="mt-4 text-[12px] leading-relaxed text-ink-2">
                  {resumeReview.summary}
                </p>

                <div className="mt-4 space-y-3">
                  {resumeReview.checks.map((check) => (
                    <div key={check.label} className="flex items-start gap-2.5">
                      <span
                        className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                          check.status === 'pass'
                            ? 'bg-safety'
                            : check.status === 'warn'
                              ? 'bg-target'
                              : 'bg-danger'
                        }`}
                      />
                      <div>
                        <p className="text-[11.5px] font-medium text-ink">{check.label}</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-3">
                          {check.hint}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {aiMode === 'essay' && (
          <div className="space-y-5">
            <div>
              <label htmlFor="essay-prompt" className="label">
                Тема или вопрос программы
              </label>
              <input
                id="essay-prompt"
                type="text"
                value={essayPrompt}
                onChange={(event) => setEssayPrompt(event.target.value)}
                placeholder="Почему эта программа подходит вашей цели?"
                className="field"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="essay-notes" className="label mb-0">
                  Ваши факты и детали
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setEssayNotes(SAMPLE_ESSAY_NOTES);
                    setEssayDraft(null);
                  }}
                  className="text-[10.5px] text-ink-3 transition-colors hover:text-ink-2"
                >
                  Заполнить примером
                </button>
              </div>
              <textarea
                id="essay-notes"
                rows={5}
                value={essayNotes}
                onChange={(event) => setEssayNotes(event.target.value)}
                placeholder="Проекты, мотивация, страна, конкретные курсы…"
                className="field"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-[10.5px] leading-relaxed text-ink-3">
                Каркас не пишет историю за вас — он задаёт структуру.
              </p>
              <button
                type="button"
                onClick={runEssayDraft}
                disabled={essayNotes.trim().length < 10}
                className="btn-primary btn-sm"
              >
                <PenLine size={13} />
                Собрать каркас
              </button>
            </div>

            {essayDraft && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[13px] font-medium text-ink">{essayDraft.title}</h3>
                  <button
                    type="button"
                    onClick={copyEssayDraft}
                    className="btn-secondary btn-sm"
                  >
                    <FileText size={12} />
                    {copied ? 'Скопировано' : 'Копировать'}
                  </button>
                </div>

                {essayDraft.paragraphs.map((paragraph) => (
                  <div
                    key={paragraph.label}
                    className="rounded-none border border-line bg-white/[0.02] px-3.5 py-3"
                  >
                    <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-ink-3">
                      {paragraph.label}
                    </p>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-2">
                      {paragraph.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {selectedUni && (
        <UniversityDetailModal
          university={selectedUni.uni}
          category={selectedUni.category}
          matchScore={selectedUni.matchScore}
          input={matchInput}
          onClose={() => setSelectedUni(null)}
          onDiscuss={(universityId) => {
            setSelectedUni(null);
            setCommunityFilter(universityId);
            setActiveTab('community');
          }}
        />
      )}

      <CommandPalette
        open={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        commands={paletteCommands}
      />

      <ShareProfileCard
        open={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        data={shareData}
      />
    </div>
  );
}
