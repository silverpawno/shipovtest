import type { University, UniversityMatch, UniversityCategory } from '@/types';
import { universities } from '@/data/universities';

export interface MatchInput {
  gpa: number;
  ieltsScore: number;
  specialty: string;
  desiredCountries: string[];
  financialSituation: string;
}

const financialCap: Record<string, number> = {
  low: 10000,
  medium: 30000,
  high: 100000,
};

export function categoryFromScore(matchScore: number): UniversityCategory {
  if (matchScore >= 75) return 'Safety';
  if (matchScore >= 55) return 'Target';
  return 'Reach';
}

/**
 * Единая формула шанса поступления — используется и в подборе, и в каталоге,
 * чтобы вероятность в карточке всегда совпадала с категорией.
 */
export function estimateUniversityMatch(
  university: University,
  input: MatchInput
): { matchScore: number; category: UniversityCategory } {
  const cap = financialCap[input.financialSituation] ?? 100000;
  let score = 0;

  const gpaRatio = university.minGpa > 0 ? Math.min(input.gpa / university.minGpa, 1) : 1;
  score += gpaRatio * 40;

  const ieltsRatio =
    university.minIelts > 0 ? Math.min(input.ieltsScore / university.minIelts, 1) : 1;
  score += ieltsRatio * 30;

  const specialty = input.specialty.toLowerCase();
  const specialtyMatch = university.specialtiesRu.some(
    (item) =>
      item.toLowerCase().includes(specialty) || specialty.includes(item.toLowerCase())
  );
  score += specialtyMatch ? 15 : 0;

  const financialFit =
    university.tuitionUsd <= cap
      ? 15
      : Math.max(0, 15 - (university.tuitionUsd - cap) / 5000);
  score += financialFit;

  const matchScore = Math.round(Math.min(score, 100));

  return { matchScore, category: categoryFromScore(matchScore) };
}

export function matchUniversities(input: MatchInput): UniversityMatch[] {
  const scored = universities
    .filter(
      (university) =>
        input.desiredCountries.length === 0 ||
        input.desiredCountries.includes(university.country)
    )
    .map((university) => {
      const { matchScore, category } = estimateUniversityMatch(university, input);
      return { ...university, matchScore, category };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return scored.slice(0, 12);
}

export function generateChecklist(input: MatchInput): Array<{
  title: string;
  description: string;
  deadline: string;
  category: string;
}> {
  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const items: Array<{ title: string; description: string; deadline: string; category: string }> = [
    {
      title: 'Подготовить и перевести аттестат и табель',
      description: 'Соберите школьный аттестат и официальные табели оценок. Заверьте их нотариально и переведите на английский язык.',
      deadline: addDays(45),
      category: 'Documents',
    },
    {
      title: 'Написать мотивационное письмо',
      description: 'Составьте убедительное мотивационное письмо, адаптированное под выбранную специальность и целевые университеты.',
      deadline: addDays(30),
      category: 'Documents',
    },
    {
      title: `Записаться на экзамен IELTS (текущий: ${input.ieltsScore})`,
      description: 'Зарегистрируйтесь на тест IELTS. Большинство университетов требуют минимум 6.5 баллов.',
      deadline: addDays(21),
      category: 'Tests',
    },
    {
      title: 'Запросить 2-3 рекомендательных письма',
      description: 'Попросите преподавателей или работодателей, которые хорошо вас знают, написать рекомендательные письма.',
      deadline: addDays(35),
      category: 'Documents',
    },
    {
      title: 'Подготовить паспорт (срок 18+ мес)',
      description: 'Убедитесь, что ваш загранпаспорт действует минимум 18 месяцев после планируемой даты начала обучения.',
      deadline: addDays(14),
      category: 'Documents',
    },
    {
      title: 'Подать заявки в 3-5 университетов',
      description: 'Отправьте заявки в подобранные университеты категорий «Запас», «Цель» и «Мечта».',
      deadline: addDays(60),
      category: 'Applications',
    },
    {
      title: 'Подготовить финансовые документы',
      description: 'Соберите справки о доходах, спонсорские письма и банковские выписки, необходимые для визы.',
      deadline: addDays(50),
      category: 'Finance',
    },
    {
      title: 'Подать заявки на гранты и стипендии',
      description: 'Найдите и подайте заявки на релевантные стипендии: государственные гранты, университетские программы и фонды.',
      deadline: addDays(40),
      category: 'Finance',
    },
    {
      title: 'Оформить студенческую визу',
      description: 'После зачисления подайте документы на студенческую визу в посольстве страны обучения.',
      deadline: addDays(75),
      category: 'Applications',
    },
  ];

  return items;
}
