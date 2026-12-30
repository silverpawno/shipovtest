import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  countries,
  specialties,
  studyCountries,
  studyCountriesRu,
  financialOptions,
} from '../data/universities';
import { matchUniversities, pendingChecklistItems } from '../lib/matching';
import { supabase } from '../lib/supabase';
import AudioToggle from './AudioToggle';
import VectorLogo from './VectorLogo';

const steps = [
  {
    key: 'profile',
    title: 'Кто вы?',
    subtitle: 'Имя и страна проживания — для профиля и доступа к программам.',
    index: '01',
  },
  {
    key: 'academic',
    title: 'Академический профиль',
    subtitle: 'GPA и IELTS дают 70% расчёта шансов.',
    index: '02',
  },
  {
    key: 'specialty',
    title: 'Что хотите изучать?',
    subtitle: 'Направление задаёт основу подбора и вес заявки.',
    index: '03',
  },
  {
    key: 'finance',
    title: 'Бюджет на обучение',
    subtitle: 'Показываем только те программы, которые реально закрыть.',
    index: '04',
  },
  {
    key: 'destinations',
    title: 'Целевые страны',
    subtitle: 'Можно выбрать несколько направлений.',
    index: '05',
  },
] as const;

const choiceBase =
  'border px-4 py-3 text-left text-[12px] font-medium leading-snug transition-colors duration-150';
const choiceActive = 'border-ink bg-accent-soft text-ink';
const choiceIdle =
  'border-line text-ink-2 hover:border-line-strong hover:bg-white/[0.02]';

export default function Questionnaire() {
  const { user, refreshProfile } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [country, setCountry] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [gpa, setGpa] = useState('');
  const [ielts, setIelts] = useState('');
  const [finance, setFinance] = useState('');
  const [destinations, setDestinations] = useState<string[]>([]);

  const canProceed = () => {
    switch (steps[currentStep].key) {
      case 'profile':
        return fullName.trim().length > 0 && country.length > 0;
      case 'academic':
        return gpa !== '' && ielts !== '' && Number(gpa) > 0 && Number(ielts) >= 0;
      case 'specialty':
        return specialty.length > 0;
      case 'finance':
        return finance.length > 0;
      case 'destinations':
        return destinations.length > 0;
      default:
        return false;
    }
  };

  const toggleDestination = (value: string) => {
    setDestinations((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const handleSubmit = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);

    const input = {
      gpa: Number(gpa),
      ieltsScore: Number(ielts),
      specialty,
      desiredCountries: destinations,
      financialSituation: finance,
    };

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        country,
        specialty,
        gpa: input.gpa,
        ielts_score: input.ieltsScore,
        financial_situation: finance,
        desired_countries: destinations,
        profile_completed: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (profileError) {
      setError('Не удалось сохранить профиль. Попробуйте снова.');
      setSaving(false);
      return;
    }

    const matches = matchUniversities(input);

    const uniRows = matches.map((match) => ({
      user_id: user.id,
      university_id: match.id,
      university_name: match.name,
      country: match.country,
      category: match.category,
      match_score: match.matchScore,
      tuition_fee: match.tuitionUsd,
    }));

    if (uniRows.length > 0) {
      await supabase.from('saved_universities').delete().eq('user_id', user.id);
      await supabase.from('saved_universities').insert(uniRows);
    }

    // Дедупликация: добавляем только отсутствующие шаги, отметки не стираем.
    const { data: existingChecklist } = await supabase
      .from('checklist_items')
      .select('title')
      .eq('user_id', user.id);

    const newItems = pendingChecklistItems(
      (existingChecklist ?? []).map((item) => item.title as string),
      input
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

    await refreshProfile();
    setSaving(false);
  };

  const next = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const back = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="fixed left-0 right-0 top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-2xl items-center gap-5 px-5 py-3.5 sm:px-8">
          <a href="#top" aria-label="VECTOR.">
            <VectorLogo markSize={28} wordmarkClassName="text-[17px]" />
          </a>

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-ink-3">
              <span className="tnum">
                Шаг {String(currentStep + 1).padStart(2, '0')} /{' '}
                {String(steps.length).padStart(2, '0')}
              </span>
              <span className="tnum text-ink-2">{Math.round(progress)}%</span>
            </div>
            <div
              className="h-px overflow-hidden bg-line"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Прогресс анкеты"
            >
              <div
                className="h-full bg-ink transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <AudioToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-12 pt-28 sm:px-8">
        <div className="w-full max-w-lg">
          <div className="border-b border-line pb-5">
            <p className="text-[9px] uppercase tracking-[0.24em] text-ink-3">
              Настройка профиля / {step.index}
            </p>
            <h1 className="section-title mt-3 text-[clamp(1.75rem,5vw,2.5rem)] text-ink">
              {step.title}
            </h1>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-3">{step.subtitle}</p>
          </div>

          <div className="min-h-[250px] border-x border-b border-line p-5 sm:p-6">
            {step.key === 'profile' && (
              <div className="space-y-6">
                <div>
                  <label htmlFor="onboarding-name" className="label">
                    Полное имя
                  </label>
                  <input
                    id="onboarding-name"
                    autoFocus
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && canProceed() && next()}
                    placeholder="Имя и фамилия"
                    className="field h-12 text-[13px]"
                  />
                </div>

                <div>
                  <span className="label">Откуда вы</span>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {countries.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCountry(item)}
                        aria-pressed={country === item}
                        className={`${choiceBase} ${
                          country === item ? choiceActive : choiceIdle
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step.key === 'academic' && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="onboarding-gpa" className="label">
                    Текущий GPA · шкала 0–5
                  </label>
                  <input
                    id="onboarding-gpa"
                    type="number"
                    step="0.01"
                    min="0"
                    max="5"
                    inputMode="decimal"
                    value={gpa}
                    onChange={(event) => setGpa(event.target.value)}
                    placeholder="4.20"
                    className="field tnum h-12"
                  />
                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Формат: 4.20
                  </p>
                </div>
                <div>
                  <label htmlFor="onboarding-ielts" className="label">
                    IELTS · шкала 0–9
                  </label>
                  <input
                    id="onboarding-ielts"
                    type="number"
                    step="0.5"
                    min="0"
                    max="9"
                    inputMode="decimal"
                    value={ielts}
                    onChange={(event) => setIelts(event.target.value)}
                    placeholder="7.0"
                    className="field tnum h-12"
                  />
                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Укажите 0, если ещё не сдавали.
                  </p>
                </div>
              </div>
            )}

            {step.key === 'specialty' && (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {specialties.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSpecialty(item)}
                    aria-pressed={specialty === item}
                    className={`${choiceBase} ${specialty === item ? choiceActive : choiceIdle}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {step.key === 'finance' && (
              <div className="space-y-1.5">
                {financialOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFinance(option.value)}
                    aria-pressed={finance === option.value}
                    className={`${choiceBase} w-full ${
                      finance === option.value ? choiceActive : choiceIdle
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            {step.key === 'destinations' && (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {studyCountries.map((item) => {
                  const active = destinations.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleDestination(item)}
                      aria-pressed={active}
                      className={`${choiceBase} flex items-center justify-between gap-2 ${
                        active ? choiceActive : choiceIdle
                      }`}
                    >
                      {studyCountriesRu[item] || item}
                      {active && <Check size={15} className="shrink-0 text-ink" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 border border-danger/30 bg-transparent px-3.5 py-2.5 text-[11.5px] text-danger">
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={back}
              disabled={currentStep === 0}
              className="btn-ghost btn-sm disabled:opacity-30"
            >
              <ChevronLeft size={13} />
              Назад
            </button>

            <button
              type="button"
              onClick={next}
              disabled={!canProceed() || saving}
              className="btn-primary"
            >
              {saving
                ? 'Считаем шансы…'
                : currentStep === steps.length - 1
                  ? 'Подобрать вузы'
                  : 'Продолжить'}
              {!saving && <ChevronRight size={14} />}
            </button>
          </div>

          <p className="mt-6 text-center text-[10px] uppercase leading-relaxed tracking-[0.14em] text-ink-3">
            Данные нужны только для расчёта шансов. Их можно изменить в профиле.
          </p>
        </div>
      </main>
    </div>
  );
}
