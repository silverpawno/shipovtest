import { useState } from 'react';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  User,
  MapPin,
  BookOpen,
  Award,
  DollarSign,
  Plane,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  countries,
  specialties,
  studyCountries,
  studyCountriesRu,
  financialOptions,
} from '../data/universities';
import { matchUniversities, generateChecklist } from '../lib/matching';
import { supabase } from '../lib/supabase';
import AudioToggle from './AudioToggle';

const steps = [
  { key: 'name', icon: User, title: 'Как вас зовут?', subtitle: 'Имя нужно для профиля и писем.' },
  { key: 'country', icon: MapPin, title: 'Откуда вы?', subtitle: 'Это влияет на доступные программы и визы.' },
  { key: 'specialty', icon: BookOpen, title: 'Что хотите изучать?', subtitle: 'Направление задаёт основу подбора.' },
  { key: 'academic', icon: Award, title: 'Академический профиль', subtitle: 'GPA и IELTS — ключевые параметры расчёта.' },
  { key: 'finance', icon: DollarSign, title: 'Бюджет на обучение', subtitle: 'Показываем только реалистичные варианты.' },
  { key: 'destinations', icon: Plane, title: 'Желаемые страны', subtitle: 'Можно выбрать несколько направлений.' },
] as const;

const choiceBase =
  'rounded-[10px] border px-4 py-3.5 text-left text-[12.5px] font-medium leading-snug transition-all duration-200';
const choiceActive = 'border-accent/40 bg-accent-soft text-ink';
const choiceIdle =
  'border-line bg-white/[0.02] text-ink-2 hover:border-line-strong hover:bg-white/[0.04]';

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
      case 'name':
        return fullName.trim().length > 0;
      case 'country':
        return country.length > 0;
      case 'specialty':
        return specialty.length > 0;
      case 'academic':
        return gpa !== '' && ielts !== '' && Number(gpa) > 0 && Number(ielts) >= 0;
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

    const gpaNumber = Number(gpa);
    const ieltsNumber = Number(ielts);

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        country,
        specialty,
        gpa: gpaNumber,
        ielts_score: ieltsNumber,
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

    const matches = matchUniversities({
      gpa: gpaNumber,
      ieltsScore: ieltsNumber,
      specialty,
      desiredCountries: destinations,
      financialSituation: finance,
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

    if (uniRows.length > 0) {
      await supabase.from('saved_universities').delete().eq('user_id', user.id);
      await supabase.from('saved_universities').insert(uniRows);
    }

    const checklist = generateChecklist({
      gpa: gpaNumber,
      ieltsScore: ieltsNumber,
      specialty,
      desiredCountries: destinations,
      financialSituation: finance,
    });

    await supabase.from('checklist_items').delete().eq('user_id', user.id);
    await supabase.from('checklist_items').insert(
      checklist.map((item) => ({
        user_id: user.id,
        title: item.title,
        description: item.description,
        deadline: item.deadline,
        category: item.category,
      }))
    );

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
  const StepIcon = step.icon;
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="fixed left-0 right-0 top-0 z-30 border-b border-line bg-[#0d1117]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center gap-5 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-line bg-surface-solid text-accent">
              <GraduationCap size={15} />
            </span>
            <span className="hidden text-[13px] font-semibold tracking-tight text-ink sm:block">
              EduCompass
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-ink-3">
              <span className="tnum">
                Шаг {String(currentStep + 1).padStart(2, '0')} /{' '}
                {String(steps.length).padStart(2, '0')}
              </span>
              <span className="tnum text-ink-2">{Math.round(progress)}%</span>
            </div>
            <div
              className="h-[3px] overflow-hidden rounded-full bg-white/[0.07]"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Прогресс анкеты"
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <AudioToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-12 pt-28 sm:px-8">
        <div className="w-full max-w-lg">
          <div className="mb-8 flex items-start gap-4">
            <span className="icon-tile mt-0.5 h-11 w-11 rounded-[12px]">
              <StepIcon size={19} />
            </span>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-3">
                Настройка профиля
              </p>
              <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
                {step.title}
              </h1>
              <p className="mt-1 text-[12px] text-ink-3">{step.subtitle}</p>
            </div>
          </div>

          <div className="panel min-h-[250px] p-5 sm:p-6">
            {step.key === 'name' && (
              <input
                autoFocus
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && canProceed() && next()}
                placeholder="Ваше полное имя"
                aria-label="Полное имя"
                className="field h-12 text-[14px]"
              />
            )}

            {step.key === 'country' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {countries.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCountry(item)}
                    className={`${choiceBase} ${country === item ? choiceActive : choiceIdle}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {step.key === 'specialty' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {specialties.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSpecialty(item)}
                    className={`${choiceBase} ${specialty === item ? choiceActive : choiceIdle}`}
                  >
                    {item}
                  </button>
                ))}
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
                  <p className="mt-1.5 text-[10.5px] text-ink-3">Формат: 4.20</p>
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
                  <p className="mt-1.5 text-[10.5px] text-ink-3">
                    Укажите 0, если ещё не сдавали IELTS.
                  </p>
                </div>
              </div>
            )}

            {step.key === 'finance' && (
              <div className="space-y-2">
                {financialOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFinance(option.value)}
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
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                      {active && <Check size={13} className="shrink-0 text-accent" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-[10px] border border-[rgba(226,146,146,0.22)] bg-[rgba(226,146,146,0.07)] px-3.5 py-2.5 text-[11.5px] text-danger">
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
              <ChevronLeft size={14} />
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
              {!saving && <ChevronRight size={15} />}
            </button>
          </div>

          <p className="mt-6 text-center text-[10.5px] leading-relaxed text-ink-3">
            Данные нужны только для расчёта шансов. Их можно изменить в профиле.
          </p>
        </div>
      </main>
    </div>
  );
}
