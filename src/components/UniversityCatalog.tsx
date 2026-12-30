import { useMemo, useState } from 'react';
import { Search, MapPin, DollarSign, Trophy, ArrowUpRight, Calendar } from 'lucide-react';
import { universities as allUniversities, studyCountriesRu } from '../data/universities';
import { formatApplicationDeadline, formatMoney } from '../lib/format';
import type { University } from '../types';

interface UniversityCatalogProps {
  onSelectUniversity: (university: University) => void;
}

/**
 * Самостоятельный каталог без профиля. В кабинете используется вкладка
 * с персональным расчётом шансов; этот компонент оставлен как переиспользуемый.
 */
export default function UniversityCatalog({ onSelectUniversity }: UniversityCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');

  const specialties = useMemo(() => {
    const values = new Set<string>();
    allUniversities.forEach((university) =>
      university.specialties.forEach((item) => values.add(item))
    );
    return Array.from(values);
  }, []);

  const filteredUniversities = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return allUniversities.filter((university) => {
      const matchesSearch =
        university.name.toLowerCase().includes(query) ||
        university.nameRu.toLowerCase().includes(query) ||
        university.city.toLowerCase().includes(query);
      const matchesCountry =
        selectedCountry === 'all' || university.country === selectedCountry;
      const matchesSpecialty =
        selectedSpecialty === 'all' || university.specialties.includes(selectedSpecialty);
      return matchesSearch && matchesCountry && matchesSpecialty;
    });
  }, [searchQuery, selectedCountry, selectedSpecialty]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[14px] font-medium text-ink">Каталог университетов</h2>
          <p className="mt-1 text-[11.5px] text-ink-3">
            Фильтрация по стране и направлению.
          </p>
        </div>
        <span className="tnum text-[11px] text-ink-3">
          Найдено {filteredUniversities.length}
        </span>
      </div>

      <div className="panel grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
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
          {specialties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {filteredUniversities.length === 0 ? (
        <div className="panel-flat border-dashed px-6 py-14 text-center">
          <p className="text-[13px] text-ink-2">Ничего не найдено</p>
          <p className="mt-1.5 text-[11.5px] text-ink-3">
            Измените запрос или выберите другую страну.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredUniversities.map((university) => (
            <article
              key={university.id}
              className="panel panel-hover flex flex-col overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onSelectUniversity(university)}
                className="flex-1 px-5 py-4 text-left"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-neutral">
                    <MapPin size={10} />
                    {university.countryRu}, {university.cityRu}
                  </span>
                  <span className="badge badge-neutral ml-auto">
                    <Trophy size={10} />
                    <span className="tnum">QS #{university.qsRank}</span>
                  </span>
                </div>

                <h3 className="mt-2.5 text-[14px] font-medium leading-snug text-ink">
                  {university.nameRu}
                </h3>
                <p className="mt-0.5 truncate text-[11px] text-ink-3">{university.name}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {university.specialtiesRu.slice(0, 2).map((item) => (
                    <span
                      key={item}
                      className="rounded-[6px] border border-line px-2 py-0.5 text-[10px] text-ink-3"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </button>

              <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-3">
                  <span className="inline-flex items-center gap-1.5">
                    <DollarSign size={11} />
                    <span className="tnum">{formatMoney(university.tuitionUsd)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={11} />
                    до {formatApplicationDeadline(university.id)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectUniversity(university)}
                  className="btn-icon"
                  aria-label={`Открыть ${university.nameRu}`}
                >
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
