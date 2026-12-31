import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowUpRight, FileText, PenLine } from 'lucide-react';
import { GLOBE_REGIONS, type GlobeRegion } from '../lib/regions';
import AuthModal from './AuthModal';
import AudioToggle from './AudioToggle';
import ThemeToggle from './ThemeToggle';
import VectorLogo from './VectorLogo';
import CoverageMap from './CoverageMap';
import UniversityDetailModal from './UniversityDetailModal';
import PublicApplicantCard from './PublicApplicantCard';
import { decodeApplicantLink } from '../lib/share';
import { useUniversities } from '../lib/universityStore';
import { formatMoney } from '../lib/format';
import { estimateUniversityMatch, type MatchInput } from '../lib/matching';
import type { UniversityCategory } from '../types';

const Globe3D = lazy(() => import('./Globe3D'));

function GlobeSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="aspect-square w-[62%] animate-pulse rounded-full border border-line bg-[radial-gradient(circle_at_34%_28%,#26262b_0%,#141417_52%,#0a0a0c_78%)]" />
    </div>
  );
}

const REGION_COUNTRIES: Record<GlobeRegion, string[]> = {
  europe: ['UK', 'Germany', 'Netherlands', 'Hungary', 'Poland', 'Italy', 'France', 'Sweden'],
  asia: ['South Korea', 'Japan', 'China', 'Malaysia'],
  'north-america': ['USA', 'Canada'],
};

const REGION_GRANT: Record<GlobeRegion, string> = {
  europe: 'гранты и обучение от €0',
  asia: 'стипендии до 100%',
  'north-america': 'need-based помощь',
};

const TIERS: Array<{
  category: UniversityCategory;
  label: string;
  range: string;
  text: string;
  detail: string;
}> = [
  {
    category: 'Safety',
    label: 'Запас',
    range: '75–100%',
    text: 'Высокая вероятность',
    detail: 'Профиль уже закрывает требования. Основа спокойного портфеля заявок.',
  },
  {
    category: 'Target',
    label: 'Цель',
    range: '55–74%',
    text: 'Реалистичная цель',
    detail: 'Небольшой разрыв закрывается эссе, тестами и портфолио.',
  },
  {
    category: 'Reach',
    label: 'Мечта',
    range: '0–54%',
    text: 'Амбициозный рывок',
    detail: 'Сильные программы с высоким порогом. Подавайте, если готовы усилить заявку.',
  },
];

const PREVIEW_IDS = ['tum', 'mit', 'harvard'];
const TIER_BADGES: Record<UniversityCategory, { label: string; badge: string }> = {
  Safety: { label: 'Запас', badge: 'badge-safety' },
  Target: { label: 'Цель', badge: 'badge-target' },
  Reach: { label: 'Мечта', badge: 'badge-reach' },
};
const SAMPLE_PROFILE: MatchInput = {
  gpa: 2.8,
  ieltsScore: 5.5,
  specialty: 'Компьютерные науки',
  desiredCountries: [],
  financialSituation: 'low',
};

const PROS = [
  'Три категории вместо одной непонятной цифры.',
  'Расчёт по вашему профилю, а не по «среднему студенту».',
  'Каждая карточка связана с требованиями и дедлайном.',
];

const CONS = [
  'Не гарантируем поступление — шанс остаётся вероятностным.',
  'Не обещаем «гарантированные» гранты и обходные пути.',
  'Требования нужно сверять на официальном сайте вуза.',
];

interface LandingPageProps {
  isAuthenticated?: boolean;
  onOpenWorkspace?: () => void;
}

export default function LandingPage({
  isAuthenticated = false,
  onOpenWorkspace,
}: LandingPageProps) {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [activeRegion, setActiveRegion] = useState<GlobeRegion | null>(null);
  const [hoverRegion, setHoverRegion] = useState<GlobeRegion | null>(null);
  const [selectedUniversityId, setSelectedUniversityId] = useState<string | null>(null);
  const [sharedCard, setSharedCard] = useState(() =>
    typeof window === 'undefined' ? null : decodeApplicantLink(window.location.search)
  );

  const universities = useUniversities();
  const selectedUniversity = selectedUniversityId
    ? universities.find((university) => university.id === selectedUniversityId) ?? null
    : null;
  const selectedMatch = selectedUniversity
    ? estimateUniversityMatch(selectedUniversity, SAMPLE_PROFILE)
    : null;

  const openAuth = (mode: 'signin' | 'signup') => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const regionStats = useMemo(
    () =>
      GLOBE_REGIONS.map((region) => ({
        ...region,
        count: universities.filter((university) =>
          REGION_COUNTRIES[region.id].includes(university.country)
        ).length,
        grant: REGION_GRANT[region.id],
      })),
    [universities]
  );

  const countryCount = useMemo(
    () => new Set(universities.map((university) => university.country)).size,
    [universities]
  );

  const previewUniversities = useMemo(
    () =>
      PREVIEW_IDS.map((id) => {
        const university = universities.find((item) => item.id === id);
        if (!university) return null;
        const match = estimateUniversityMatch(university, SAMPLE_PROFILE);
        return {
          university,
          tier: { ...TIER_BADGES[match.category], score: match.matchScore },
        };
      }).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [universities]
  );

  const displayRegion = hoverRegion ?? activeRegion;
  const displayRegionData = regionStats.find((region) => region.id === displayRegion);

  const selectRegion = (region: GlobeRegion) => {
    setActiveRegion((current) => (current === region ? null : region));
  };

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <a href="#top" aria-label="VECTOR. — на главную">
            <VectorLogo markSize={30} wordmarkClassName="text-[18px]" />
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Основная навигация">
            <a href="#how" className="link-quiet">
              Как считается
            </a>
            <a href="#clarity" className="link-quiet">
              Плюсы и минусы
            </a>
            <a href="#catalog" className="link-quiet">
              Каталог
            </a>
            <a href="#ai" className="link-quiet">
              AI
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AudioToggle />
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="btn-primary btn-sm"
              >
                Кабинет
                <ArrowUpRight size={13} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('signin')}
                  className="btn-ghost btn-sm hidden sm:inline-flex"
                >
                  Войти
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="btn-primary btn-sm"
                >
                  Начать
                  <ArrowUpRight size={12} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="border-b border-line">
          <div className="wrap grid items-center gap-10 pb-12 pt-12 sm:pt-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:pb-10 lg:pt-20">
            <div className="relative z-10 min-w-0">
              <div className="flex flex-col gap-2 border-b border-line pb-3.5 text-[9.5px] uppercase tracking-[0.24em] text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span>Admissions intelligence</span>
                <span className="tnum">
                  {universities.length} программ · {countryCount} стран
                </span>
              </div>

              <h1 className="display-mega mt-8 text-ink sm:mt-10">
                VECTOR<span className="text-ink-3">.</span>
              </h1>

              <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-ink-2 sm:text-[16px]">
                Сопоставляем ваш профиль — GPA, IELTS, бюджет и направление — с программами
                мира. На выходе три честные категории: запас, цель и мечта.
              </p>
              <p className="mt-4 max-w-lg text-[12.5px] leading-relaxed text-ink-3">
                Без «топ-10» и обещаний. Вы видите, где шанс высокий, где нужен рывок, и что
                именно усилит заявку.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      onClick={onOpenWorkspace}
                      className="btn-primary"
                    >
                      Открыть кабинет
                      <ArrowUpRight size={14} />
                    </button>
                    <a href="#how" className="btn-secondary">
                      Как это работает
                    </a>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openAuth('signup')}
                      className="btn-primary"
                    >
                      Создать профиль
                      <ArrowUpRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuth('signin')}
                      className="btn-secondary"
                    >
                      Войти в кабинет
                    </button>
                  </>
                )}
              </div>

              <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-line pt-5 text-[10.5px] uppercase tracking-[0.1em] text-ink-3 sm:flex sm:flex-wrap sm:items-center">
                <span>+ бесплатный профиль</span>
                <span>− без привязки карты</span>
                <span>2 минуты на старт</span>
              </div>
            </div>

            {/* Frameless monochrome globe */}
            <div className="relative -mx-5 min-w-0 sm:mx-0">
              <div className="relative h-[360px] sm:h-[460px] lg:h-[560px]">
                <Suspense fallback={<GlobeSkeleton />}>
                  <Globe3D
                    activeRegion={activeRegion}
                    onRegionSelect={selectRegion}
                    onUniversitySelect={setSelectedUniversityId}
                    className="absolute inset-0 h-full w-full"
                  />
                </Suspense>
              </div>

              <div className="relative z-20 -mt-10 flex flex-col items-center gap-3 px-2 sm:-mt-14">
                <div
                  className="flex flex-wrap items-center justify-center gap-1.5"
                  role="group"
                  aria-label="Регионы обучения"
                >
                  {regionStats.map((region) => {
                    const isActive = activeRegion === region.id;
                    return (
                      <button
                        key={region.id}
                        type="button"
                        onClick={() => selectRegion(region.id)}
                        onMouseEnter={() => setHoverRegion(region.id)}
                        onMouseLeave={() => setHoverRegion(null)}
                        onFocus={() => setHoverRegion(region.id)}
                        onBlur={() => setHoverRegion(null)}
                        aria-pressed={isActive}
                        className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em] transition-colors duration-150 ${
                          isActive
                            ? 'border-ink bg-accent-soft text-ink'
                            : 'border-line text-ink-3 hover:border-line-strong hover:text-ink-2'
                        }`}
                      >
                        <span
                          className={`h-1 w-1 ${isActive ? 'bg-ink' : 'bg-ink-3'}`}
                          aria-hidden="true"
                        />
                        {region.label}
                      </button>
                    );
                  })}
                </div>

                <p
                  aria-live="polite"
                  className="min-h-[16px] text-center text-[9.5px] uppercase leading-relaxed tracking-[0.16em] text-ink-3"
                >
                  {displayRegionData ? (
                    <>
                      <span className="text-ink-2">{displayRegionData.label}</span>
                      <span className="mx-2 text-ink-3/60">/</span>
                      <span className="tnum">{displayRegionData.count} вузов</span>
                      <span className="mx-2 text-ink-3/60">/</span>
                      {displayRegionData.grant}
                    </>
                  ) : (
                    'Поверните глобус или выберите регион'
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Proof strip */}
        <section className="border-b border-line">
          <div className="wrap">
            <dl className="grid grid-cols-2 md:grid-cols-4">
              {[
                { value: String(universities.length), label: 'университетов', note: 'проверенные программы' },
                { value: String(countryCount), label: 'стран', note: 'Европа, Азия, Америка' },
                { value: '3', label: 'категории шансов', note: 'запас / цель / мечта' },
                { value: '$0', label: 'за базовый профиль', note: 'прозрачная цена' },
              ].map((metric, index) => (
                <div
                  key={metric.label}
                  className={`py-7 sm:py-8 ${
                    index > 0 ? 'border-l border-line pl-5 sm:pl-6' : 'pr-5 sm:pr-6'
                  } ${index >= 2 ? 'border-t border-line md:border-t-0' : ''} ${
                    index === 2 ? 'border-l-0 md:border-l' : ''
                  }`}
                >
                  <dt className="metric-value text-[30px] font-semibold leading-none text-ink sm:text-[34px]">
                    {metric.value}
                  </dt>
                  <dd className="mt-2 text-[11px] uppercase tracking-[0.12em] text-ink-2">
                    {metric.label}
                  </dd>
                  <dd className="mt-1 text-[10.5px] text-ink-3">{metric.note}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* How matching works */}
        <section id="how" className="wrap scroll-mt-24 py-20 sm:py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="eyebrow">01 / Как считается шанс</p>
              <h2 className="section-title mt-4 text-[clamp(2rem,4vw,3.25rem)] text-ink">
                Три категории.
                <br />
                Одна ясная стратегия.
              </h2>
            </div>
            <p className="max-w-sm text-[12.5px] leading-relaxed text-ink-3">
              Алгоритм складывает четыре фактора: GPA — 40%, IELTS — 30%, направление — 15%,
              бюджет — 15%. Результат не обещает зачисление — он показывает разрыв между
              профилем и требованиями.
            </p>
          </div>

          <div className="mt-12 grid border-t border-line md:grid-cols-3">
            {TIERS.map((tier, index) => (
              <article
                key={tier.category}
                className={`py-8 md:px-7 md:py-10 ${
                  index > 0 ? 'border-t border-line md:border-l md:border-t-0' : ''
                } ${index === 0 ? 'md:pl-0' : ''} ${index === 2 ? 'md:pr-0' : ''}`}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[9.5px] uppercase tracking-[0.22em] text-ink-3">
                    {String(index + 1).padStart(2, '0')} / {tier.label}
                  </span>
                  <span className="metric-value text-[12px] text-ink-3">{tier.range}</span>
                </div>

                <h3 className="mt-6 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-none tracking-[-0.04em] text-ink">
                  {tier.label}
                </h3>
                <p className="mt-3 text-[12.5px] font-medium uppercase tracking-[0.08em] text-ink-2">
                  {tier.text}
                </p>
                <p className="mt-3 text-[12px] leading-relaxed text-ink-3">{tier.detail}</p>

                <div className="mt-7 flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: 8 }).map((_, dot) => (
                    <span
                      key={dot}
                      className={`h-[3px] flex-1 ${
                        dot < 8 - index * 2 ? 'bg-ink-2' : 'bg-line'
                      }`}
                    />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Clarity: pros / cons + map preview */}
        <section id="clarity" className="scroll-mt-24 border-t border-line">
          <div className="wrap grid gap-12 py-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:py-24">
            <div>
              <p className="eyebrow">02 / Плюсы и минусы</p>
              <h2 className="section-title mt-4 text-[clamp(1.9rem,3.4vw,2.9rem)] text-ink">
                Ясность важнее
                <br />
                обещаний.
              </h2>

              <div className="mt-10 grid gap-8 sm:grid-cols-2">
                <div>
                  <p className="border-b border-line pb-2.5 text-[9.5px] uppercase tracking-[0.22em] text-ink-2">
                    + Плюсы
                  </p>
                  <ul>
                    {PROS.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2.5 border-b border-line py-3 text-[11.5px] leading-relaxed text-ink-3 last:border-0"
                      >
                        <span className="text-ink" aria-hidden="true">
                          +
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="border-b border-line pb-2.5 text-[9.5px] uppercase tracking-[0.22em] text-ink-3">
                    − Минусы
                  </p>
                  <ul>
                    {CONS.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2.5 border-b border-line py-3 text-[11.5px] leading-relaxed text-ink-3 last:border-0"
                      >
                        <span className="text-ink-3" aria-hidden="true">
                          −
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Real world coverage map */}
            <div className="border border-line">
              <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
                <span className="text-[9.5px] uppercase tracking-[0.22em] text-ink-2">
                  Карта покрытия
                </span>
                <span className="tnum text-[9.5px] uppercase tracking-[0.16em] text-ink-3">
                  3 региона · {universities.length} вузов
                </span>
              </div>

              <div className="border-b border-line px-2 py-3 sm:px-3">
                <CoverageMap
                  activeRegion={displayRegion}
                  onSelect={selectRegion}
                  onHover={setHoverRegion}
                />
              </div>

              <div className="divide-y divide-line border-t border-line">
                {regionStats.map((region) => {
                  const isActive = displayRegion === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => selectRegion(region.id)}
                      onMouseEnter={() => setHoverRegion(region.id)}
                      onMouseLeave={() => setHoverRegion(null)}
                      className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors duration-150 ${
                        isActive ? 'bg-accent-soft' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="text-[9px] uppercase tracking-[0.18em] text-ink-3">
                          {region.id === 'europe' ? 'EU' : region.id === 'asia' ? 'AS' : 'NA'}
                        </span>
                        <span className="text-[11.5px] text-ink-2">{region.focus}</span>
                      </span>
                      <span className="tnum shrink-0 text-[10px] text-ink-3">{region.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* AI workspace */}
        <section id="ai" className="scroll-mt-24 border-t border-line">
          <div className="wrap grid items-start gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
            <div>
              <p className="eyebrow">03 / AI-воркспейс</p>
              <h2 className="section-title mt-4 text-[clamp(1.9rem,3.4vw,2.9rem)] text-ink">
                Резюме и эссе —
                <br />
                в одном месте.
              </h2>
              <p className="mt-5 max-w-md text-[13px] leading-relaxed text-ink-2">
                Спокойный редактор без лишних вкладок: разбор резюме по структуре и
                результатам, каркас эссе и понятные следующие шаги.
              </p>

              <ul className="mt-9 border-t border-line">
                {[
                  {
                    icon: FileText,
                    index: '01',
                    title: 'Аудит резюме',
                    text: 'Структура, глаголы действия и измеримые результаты.',
                  },
                  {
                    icon: PenLine,
                    index: '02',
                    title: 'Каркас эссе',
                    text: 'Четыре смысловых блока вместо чистого листа.',
                  },
                  {
                    icon: null,
                    index: '03',
                    title: 'Связка с подбором',
                    text: 'Правки под конкретную программу и её требования.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.title}
                      className="flex items-start gap-4 border-b border-line py-4 last:border-0"
                    >
                      <span className="tnum pt-0.5 text-[9.5px] tracking-[0.16em] text-ink-3">
                        {item.index}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.06em] text-ink">
                          {Icon && <Icon size={17} className="text-ink-3" />}
                          {item.title}
                        </span>
                        <span className="mt-1 block text-[11.5px] leading-relaxed text-ink-3">
                          {item.text}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border border-line">
              <div className="flex items-center justify-between border-b border-line px-4 py-3 text-[9.5px] uppercase tracking-[0.16em]">
                <div className="flex items-center gap-4 text-ink-3">
                  <span className="text-ink">Резюме</span>
                  <span>Эссе</span>
                  <span>Письмо</span>
                </div>
                <span className="tnum text-ink-2">82 / 100</span>
              </div>

              <div className="grid sm:grid-cols-[1fr_168px]">
                <div className="space-y-5 p-5">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-ink-3">Опыт</p>
                    <p className="mt-2 text-[12.5px] font-medium leading-snug text-ink">
                      Исследовательский проект · 6 месяцев
                    </p>
                    <div className="mt-3 space-y-2">
                      <div className="h-px w-[92%] bg-line-strong" />
                      <div className="h-px w-[78%] bg-line-strong" />
                      <div className="h-px w-[64%] bg-line" />
                    </div>
                  </div>

                  <div className="border border-line p-3">
                    <p className="text-[9px] uppercase tracking-[0.2em] text-ink-2">
                      + рекомендация
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3">
                      Добавьте метрику результата: размер выборки, срок или процент улучшения.
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-line pt-3 text-[9.5px] uppercase tracking-[0.14em] text-ink-3">
                    <span>Черновик сохранён</span>
                    <span className="tnum">1 248 знаков</span>
                  </div>
                </div>

                <div className="border-t border-line p-5 sm:border-l sm:border-t-0">
                  <p className="metric-value text-[40px] font-semibold leading-none text-ink">
                    82
                  </p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-ink-3">
                    сильная база
                  </p>

                  <div className="mt-6 divide-y divide-line border-t border-line">
                    {[
                      { label: 'Структура', ok: true },
                      { label: 'Результаты', ok: true },
                      { label: 'Глаголы', ok: false },
                    ].map((check) => (
                      <div
                        key={check.label}
                        className="flex items-center justify-between py-2.5 text-[10.5px]"
                      >
                        <span className="text-ink-2">{check.label}</span>
                        <span
                          className={
                            check.ok
                              ? 'uppercase tracking-[0.12em] text-safety'
                              : 'uppercase tracking-[0.12em] text-target'
                          }
                        >
                          {check.ok ? 'ок' : 'усилить'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Catalog preview */}
        <section id="catalog" className="scroll-mt-24 border-t border-line">
          <div className="wrap grid gap-12 py-20 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16 lg:py-24">
            <div className="max-w-md">
              <p className="eyebrow">04 / Каталог</p>
              <h2 className="section-title mt-4 text-[clamp(1.9rem,3.4vw,2.9rem)] text-ink">
                Фильтры, которые
                <br />
                не мешают думать.
              </h2>
              <p className="mt-5 text-[13px] leading-relaxed text-ink-2">
                Страна, направление и бюджет — без десятка лишних переключателей. В каждой
                строке только то, что влияет на решение: шанс, цена и дедлайн.
              </p>

              <div className="mt-8 flex flex-wrap gap-1.5">
                {['Инженерия', 'Гранты', 'До $20k'].map((filter, index) => (
                  <span
                    key={filter}
                    className={`border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.14em] ${
                      index === 0
                        ? 'border-ink text-ink'
                        : 'border-line text-ink-3'
                    }`}
                  >
                    {filter}
                  </span>
                ))}
                <span className="border border-line px-2.5 py-1 text-[9.5px] uppercase tracking-[0.14em] text-ink-3">
                  ещё
                </span>
              </div>

              <button
                type="button"
                onClick={() => openAuth('signup')}
                className="btn-secondary mt-8"
              >
                Открыть каталог
                <ArrowUpRight size={13} />
              </button>
            </div>

            <div className="border border-line">
              <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
                <span className="text-[9.5px] uppercase tracking-[0.18em] text-ink-3">
                  Пример подбора · {previewUniversities.length} из {universities.length}
                </span>
                <div className="hidden items-center gap-1.5 sm:flex">
                  <span className="border border-line px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] text-ink-3">
                    GPA 2.8
                  </span>
                  <span className="border border-line px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] text-ink-3">
                    IELTS 5.5
                  </span>
                </div>
              </div>

              <div className="divide-y divide-line">
                {previewUniversities.map(({ university, tier }) => (
                  <button
                    key={university.id}
                    type="button"
                    onClick={() => openAuth('signup')}
                    className="group flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-white/[0.02] sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`badge ${tier.badge}`}>{tier.label}</span>
                        <span className="tnum text-[10px] tracking-[0.08em] text-ink-3">
                          {tier.score}%
                        </span>
                      </div>
                      <p className="mt-2 truncate font-display text-[13.5px] font-medium tracking-[-0.01em] text-ink">
                        {university.nameRu}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-ink-3">
                        {university.countryRu} · {university.cityRu}
                      </p>
                    </div>

                    <div className="hidden text-right sm:block">
                      <p className="tnum text-[12px] font-medium text-ink-2">
                        {formatMoney(university.tuitionUsd)}
                      </p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-ink-3">
                        в год
                      </p>
                    </div>

                    <span className="flex h-8 w-8 items-center justify-center border border-line text-ink-3 transition-colors group-hover:border-line-strong group-hover:text-ink">
                      <ArrowUpRight size={13} />
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[9px] uppercase tracking-[0.16em] text-ink-3 sm:px-5">
                <span>Показаны 3 из {universities.length}</span>
                <span>обновлено сегодня</span>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section id="pricing" className="scroll-mt-24 border-t border-line">
          <div className="wrap py-20 text-center sm:py-24">
            <p className="eyebrow">05 / Прозрачно с первого дня</p>
            <h2 className="display mx-auto mt-6 max-w-3xl text-[clamp(2.5rem,6vw,5rem)] text-ink">
              Начните с одного
              <br className="hidden sm:block" /> честного расчёта.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[12.5px] leading-relaxed text-ink-2">
              Базовый профиль, подбор и трекер — бесплатно. Платите только за глубокую
              консультацию, если она действительно нужна.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={isAuthenticated ? onOpenWorkspace : () => openAuth('signup')}
                className="btn-primary"
              >
                {isAuthenticated ? 'Открыть кабинет' : 'Создать профиль'}
                <ArrowUpRight size={14} />
              </button>
              {isAuthenticated ? (
                <a href="#how" className="btn-secondary">
                  Как это работает
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuth('signin')}
                  className="btn-secondary"
                >
                  У меня есть аккаунт
                </button>
              )}
            </div>

            <div className="mx-auto mt-10 flex max-w-lg flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-5 text-[9.5px] uppercase tracking-[0.16em] text-ink-3">
              <span>Без автопродления</span>
              <span>Данные остаются вашими</span>
              <span>Отмена в один клик</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="wrap flex flex-col items-start justify-between gap-6 py-9 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <VectorLogo markSize={24} wordmarkClassName="text-[15px]" />
            <span className="text-[9.5px] uppercase tracking-[0.18em] text-ink-3">© 2026</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="#how" className="link-quiet">
              Как считается
            </a>
            <a href="#catalog" className="link-quiet">
              Каталог
            </a>
            <a href="#pricing" className="link-quiet">
              Тарифы
            </a>
            {isAuthenticated && (
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="link-quiet"
              >
                Кабинет
              </button>
            )}
            <span className="text-[9.5px] uppercase tracking-[0.16em] text-ink-3">
              Сделано для студентов СНГ
            </span>
          </div>
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        initialMode={authMode}
      />

      {sharedCard && (
        <PublicApplicantCard
          data={sharedCard}
          onStart={() => {
            if (isAuthenticated && onOpenWorkspace) {
              onOpenWorkspace();
              return;
            }
            openAuth('signup');
          }}
          onClose={() => {
            setSharedCard(null);
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', window.location.pathname);
            }
          }}
        />
      )}

      {selectedUniversity && selectedMatch && (
        <UniversityDetailModal
          university={selectedUniversity}
          category={selectedMatch.category}
          matchScore={selectedMatch.matchScore}
          input={SAMPLE_PROFILE}
          onClose={() => setSelectedUniversityId(null)}
          onDiscuss={(universityId) => {
            try {
              window.localStorage.setItem('vector-open-community', universityId);
            } catch {
              // ignore
            }
            setSelectedUniversityId(null);
            if (isAuthenticated && onOpenWorkspace) {
              onOpenWorkspace();
              return;
            }
            openAuth('signup');
          }}
        />
      )}
    </div>
  );
}
