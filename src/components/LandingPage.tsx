import { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Compass,
  FileText,
  Globe2,
  PenLine,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { GLOBE_REGIONS, type GlobeRegion } from '../lib/regions';
import AuthModal from './AuthModal';
import AudioToggle from './AudioToggle';
import { universities } from '../data/universities';
import { formatMoney } from '../lib/format';
import { estimateUniversityMatch, type MatchInput } from '../lib/matching';
import type { UniversityCategory } from '../types';

const Globe3D = lazy(() => import('./Globe3D'));

function GlobeSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="aspect-square w-[62%] animate-pulse rounded-full border border-white/[0.04] bg-[radial-gradient(circle_at_34%_28%,rgba(60,74,110,0.45)_0%,rgba(20,25,40,0.65)_48%,rgba(13,17,23,0)_75%)]" />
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
  badge: string;
  icon: typeof Shield;
  text: string;
  detail: string;
}> = [
  {
    category: 'Safety',
    label: 'Запас',
    range: '75–100%',
    badge: 'badge-safety',
    icon: Shield,
    text: 'Высокая вероятность поступления',
    detail: 'Программы, где ваш профиль уже закрывает требования. Основа спокойной стратегии.',
  },
  {
    category: 'Target',
    label: 'Цель',
    range: '55–74%',
    badge: 'badge-target',
    icon: Target,
    text: 'Реалистичная цель',
    detail: 'Небольшой разрыв между профилем и требованиями. Закрывается эссе, тестами и портфолио.',
  },
  {
    category: 'Reach',
    label: 'Мечта',
    range: '0–54%',
    badge: 'badge-reach',
    icon: TrendingUp,
    text: 'Амбициозный рывок',
    detail: 'Сильные университеты с высоким порогом. Подавайте, если готовы усилить заявку.',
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

export default function LandingPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [activeRegion, setActiveRegion] = useState<GlobeRegion | null>(null);
  const [hoverRegion, setHoverRegion] = useState<GlobeRegion | null>(null);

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
    []
  );

  const countryCount = useMemo(
    () => new Set(universities.map((university) => university.country)).size,
    []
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
    []
  );

  const displayRegion = hoverRegion ?? activeRegion;
  const displayRegionData = regionStats.find((region) => region.id === displayRegion);

  const selectRegion = (region: GlobeRegion) => {
    setActiveRegion((current) => (current === region ? null : region));
  };

  return (
    <div className="min-h-screen">
      {/* Верхняя навигация */}
      <header className="sticky top-0 z-40 border-b border-line bg-[#0d1117]/80 backdrop-blur-xl">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 rounded-full text-[14px] font-semibold tracking-tight text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-line bg-surface-solid text-accent">
              <Compass size={16} />
            </span>
            EduCompass
          </a>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Основная навигация">
            <a href="#features" className="link-quiet">
              Возможности
            </a>
            <a href="#catalog" className="link-quiet">
              Каталог
            </a>
            <a href="#pricing" className="link-quiet">
              Тарифы
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <AudioToggle />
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
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero + frameless globe */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(900px 520px at 74% 36%, rgba(93,112,196,0.14), transparent 62%), radial-gradient(620px 380px at 18% 6%, rgba(157,176,255,0.055), transparent 66%)',
            }}
          />

          <div className="wrap relative grid items-center gap-10 pb-10 pt-16 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-4 lg:pb-4 lg:pt-24">
            <div className="relative z-10 max-w-2xl animate-rise">
              <div className="mb-7 flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.17em] text-ink-3">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Подбор университетов · {countryCount} стран
              </div>

              <h1 className="display text-display text-ink">
                Поступление
                <br />
                <span className="text-ink-3">без догадок.</span>
              </h1>

              <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-ink-2 sm:text-[16px]">
                EduCompass сопоставляет ваш профиль с программами мира и раскладывает шансы
                на три понятные категории — от надёжного запаса до амбициозной мечты.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="btn-primary"
                >
                  Создать профиль
                  <ArrowUpRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('signin')}
                  className="btn-secondary"
                >
                  Войти в кабинет
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-3">
                <span className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-safety" />
                  Бесплатный профиль
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-safety" />
                  Без привязки карты
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-safety" />
                  2 минуты на старт
                </span>
              </div>
            </div>

            {/* Глобус растворяется в фоне — без карточки и рамки */}
            <div className="relative -mx-5 sm:mx-0">
              <div className="relative h-[380px] sm:h-[480px] lg:h-[580px]">
                <Suspense fallback={<GlobeSkeleton />}>
                  <Globe3D
                    activeRegion={activeRegion}
                    onRegionSelect={selectRegion}
                    className="absolute inset-0 h-full w-full"
                  />
                </Suspense>
              </div>

              <div className="relative z-20 -mt-14 flex flex-col items-center gap-3 px-2 sm:-mt-16">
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
                        className={`badge transition-all duration-200 ${
                          isActive
                            ? 'border-accent/40 bg-accent-soft text-accent'
                            : 'border-line bg-white/[0.025] text-ink-3 hover:border-line-strong hover:text-ink-2'
                        }`}
                      >
                        <span
                          className={`h-1 w-1 rounded-full ${
                            isActive ? 'bg-accent' : 'bg-ink-3'
                          }`}
                        />
                        {region.label}
                      </button>
                    );
                  })}
                </div>

                <p
                  aria-live="polite"
                  className="min-h-[18px] text-center text-[11px] leading-relaxed text-ink-3"
                >
                  {displayRegionData ? (
                    <>
                      <span className="text-ink-2">{displayRegionData.label}</span>
                      <span className="mx-1.5 text-ink-3/60">·</span>
                      {displayRegionData.count} вузов
                      <span className="mx-1.5 text-ink-3/60">·</span>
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

        {/* Compact proof strip */}
        <section className="wrap">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-7 border-y border-line py-9 md:grid-cols-4">
            {[
              { value: String(universities.length), label: 'университетов', note: 'проверенные программы' },
              { value: String(countryCount), label: 'стран', note: 'Европа, Азия, Америка' },
              { value: '100%', label: 'дедлайнов', note: 'в одном трекере' },
              { value: '$0', label: 'за базовый профиль', note: 'прозрачная цена' },
            ].map((metric) => (
              <div key={metric.label} className="border-t border-line pt-4">
                <dt className="metric-value text-[28px] font-semibold text-ink sm:text-[32px]">
                  {metric.value}
                </dt>
                <dd className="mt-1 text-[12px] font-medium text-ink-2">{metric.label}</dd>
                <dd className="mt-0.5 text-[11px] text-ink-3">{metric.note}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Feature showcase */}
        <section id="features" className="wrap scroll-mt-24 py-20 sm:py-24">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="eyebrow">Шансы, а не обещания</p>
              <h2 className="mt-4 text-section text-ink">
                Три категории.
                <br />
                Одна ясная стратегия.
              </h2>
            </div>
            <p className="max-w-sm text-[13px] leading-relaxed text-ink-3">
              Алгоритм считает вероятность по GPA, IELTS, специальности и бюджету. Вы видите
              не «топ-10», а честную картину своего портфеля заявок.
            </p>
          </div>

          <div className="mt-12 grid border-t border-line md:grid-cols-3">
            {TIERS.map((tier, index) => {
              const Icon = tier.icon;
              return (
                <article
                  key={tier.category}
                  className={`py-8 md:px-7 md:py-9 ${
                    index > 0 ? 'border-t border-line md:border-l md:border-t-0' : ''
                  } ${index === 0 ? 'md:pl-0' : ''} ${index === 2 ? 'md:pr-0' : ''}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className={`badge ${tier.badge}`}>
                      <Icon size={12} />
                      {tier.label}
                    </span>
                    <span className="metric-value text-[13px] font-medium text-ink-3">
                      {tier.range}
                    </span>
                  </div>
                  <h3 className="mt-5 text-[15px] font-medium text-ink">{tier.text}</h3>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-3">{tier.detail}</p>
                </article>
              );
            })}
          </div>

          {/* AI workspace */}
          <div className="mt-20 grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="eyebrow">AI-воркспейс</p>
              <h2 className="mt-4 text-section text-ink">Резюме и эссе — в одном месте.</h2>
              <p className="mt-5 max-w-md text-[14px] leading-relaxed text-ink-2">
                Спокойный редактор без лишних вкладок: разбор резюме по структуре и
                результатам, черновик эссе и понятные следующие шаги.
              </p>

              <ul className="mt-8 space-y-5">
                {[
                  {
                    icon: FileText,
                    title: 'Аудит резюме',
                    text: 'Проверка структуры, глаголов действия и измеримых результатов.',
                  },
                  {
                    icon: PenLine,
                    title: 'Каркас эссе',
                    text: 'Четыре смысловых блока вместо чистого листа и общих фраз.',
                  },
                  {
                    icon: Sparkles,
                    title: 'Связка с подбором',
                    text: 'Правки под конкретную программу и её требования.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title} className="flex gap-3.5">
                      <span className="icon-tile">
                        <Icon size={15} />
                      </span>
                      <div>
                        <p className="text-[13px] font-medium text-ink">{item.title}</p>
                        <p className="mt-1 text-[12px] leading-relaxed text-ink-3">{item.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="flex items-center gap-4 text-[12px]">
                  <span className="font-medium text-ink">Резюме</span>
                  <span className="text-ink-3">Эссе</span>
                  <span className="text-ink-3">Письмо</span>
                </div>
                <span className="badge badge-neutral tnum">82 / 100</span>
              </div>

              <div className="grid sm:grid-cols-[1fr_178px]">
                <div className="space-y-4 p-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-ink-3">Опыт</p>
                    <p className="mt-2 text-[13px] font-medium leading-snug text-ink">
                      Исследовательский проект · 6 месяцев
                    </p>
                    <div className="mt-3 space-y-2">
                      <div className="h-1.5 w-[92%] rounded-full bg-white/[0.06]" />
                      <div className="h-1.5 w-[78%] rounded-full bg-white/[0.06]" />
                      <div className="h-1.5 w-[64%] rounded-full bg-white/[0.06]" />
                    </div>
                  </div>

                  <div className="rounded-[10px] border border-line bg-white/[0.02] p-3">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-accent">
                      <Sparkles size={12} />
                      Рекомендация
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-3">
                      Добавьте метрику результата: размер выборки, срок или процент улучшения.
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink-3">
                    <span>Черновик сохранён</span>
                    <span className="tnum">1 248 знаков</span>
                  </div>
                </div>

                <div className="border-t border-line p-5 sm:border-l sm:border-t-0">
                  <p className="metric-value text-[38px] font-semibold leading-none text-ink">82</p>
                  <p className="mt-1 text-[11px] text-ink-3">сильная база</p>

                  <div className="mt-5 space-y-3">
                    {[
                      { label: 'Структура', ok: true },
                      { label: 'Результаты', ok: true },
                      { label: 'Глаголы', ok: false },
                    ].map((check) => (
                      <div
                        key={check.label}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span className="text-ink-2">{check.label}</span>
                        <span
                          className={
                            check.ok ? 'text-safety' : 'text-target'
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

        {/* Catalog showcase */}
        <section id="catalog" className="scroll-mt-24 border-t border-line">
          <div className="wrap grid gap-12 py-20 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16 lg:py-24">
            <div className="max-w-md">
              <p className="eyebrow">Каталог</p>
              <h2 className="mt-4 text-section text-ink">
                Фильтры, которые
                <br />
                не мешают думать.
              </h2>
              <p className="mt-5 text-[14px] leading-relaxed text-ink-2">
                Страна, специальность и бюджет — без десятка лишних переключателей.
                В каждой карточке только то, что влияет на решение: шанс, цена и дедлайн.
              </p>

              <div className="mt-8 flex flex-wrap gap-2">
                {['Инженерия', 'Гранты', 'До $20k'].map((filter, index) => (
                  <span
                    key={filter}
                    className={`badge ${
                      index === 0
                        ? 'border-accent/30 bg-accent-soft text-accent'
                        : 'border-line bg-white/[0.025] text-ink-3'
                    }`}
                  >
                    {filter}
                  </span>
                ))}
                <span className="badge border-line bg-white/[0.025] text-ink-3">
                  <SlidersHorizontal size={11} />
                  Ещё
                </span>
              </div>

              <button
                type="button"
                onClick={() => openAuth('signup')}
                className="btn-secondary mt-8"
              >
                Открыть каталог
                <ArrowUpRight size={14} />
              </button>
            </div>

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2 text-[12px] text-ink-3">
                  <Globe2 size={14} />
                  Пример подбора · {previewUniversities.length} из {universities.length}
                </div>
                <div className="hidden items-center gap-1.5 sm:flex">
                  <span className="badge border-line bg-white/[0.025] text-ink-3">GPA 2.8</span>
                  <span className="badge border-line bg-white/[0.025] text-ink-3">IELTS 5.5</span>
                </div>
              </div>

              <div className="divide-y divide-line">
                {previewUniversities.map(({ university, tier }) => (
                  <button
                    key={university.id}
                    type="button"
                    onClick={() => openAuth('signup')}
                    className="group flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-white/[0.025] sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`badge ${tier.badge}`}>{tier.label}</span>
                        <span className="tnum text-[11px] text-ink-3">{tier.score}%</span>
                      </div>
                      <p className="mt-1.5 truncate text-[13.5px] font-medium text-ink">
                        {university.nameRu}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        {university.countryRu} · {university.cityRu}
                      </p>
                    </div>

                    <div className="hidden text-right sm:block">
                      <p className="tnum text-[12px] font-medium text-ink-2">
                        {formatMoney(university.tuitionUsd)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-3">в год</p>
                    </div>

                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-3 transition-all group-hover:border-line-strong group-hover:text-ink">
                      <ArrowUpRight size={14} />
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[11px] text-ink-3 sm:px-5">
                <span>Показаны 3 из {universities.length}</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-safety" />
                  обновлено сегодня
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* CTA / transparent pricing */}
        <section id="pricing" className="scroll-mt-24 border-t border-line">
          <div className="wrap py-20 text-center sm:py-24">
            <p className="eyebrow">Прозрачно с первого дня</p>
            <h2 className="display mx-auto mt-5 max-w-2xl text-display-sm text-ink">
              Начните с одного
              <br className="hidden sm:block" /> честного расчёта.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-[13.5px] leading-relaxed text-ink-2">
              Базовый профиль, подбор и трекер — бесплатно. Платите только за глубокую
              консультацию, если она действительно нужна.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuth('signup')}
                className="btn-primary"
              >
                Создать профиль
                <ArrowUpRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => openAuth('signin')}
                className="btn-secondary"
              >
                У меня есть аккаунт
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-ink-3">
              <span>Без автопродления</span>
              <span className="hidden h-3 w-px bg-line sm:block" />
              <span>Данные остаются вашими</span>
              <span className="hidden h-3 w-px bg-line sm:block" />
              <span>Отмена в один клик</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="wrap flex flex-col items-start justify-between gap-6 py-9 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[9px] border border-line bg-surface-solid text-ink-2">
              <Compass size={14} />
            </span>
            <span className="text-[13px] font-medium text-ink">EduCompass</span>
            <span className="text-[11px] text-ink-3">© 2026</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-ink-3">
            <a href="#features" className="link-quiet text-[11px]">
              Возможности
            </a>
            <a href="#catalog" className="link-quiet text-[11px]">
              Каталог
            </a>
            <a href="#pricing" className="link-quiet text-[11px]">
              Тарифы
            </a>
            <span className="text-ink-3/70">Сделано для студентов СНГ</span>
          </div>
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        initialMode={authMode}
      />
    </div>
  );
}
