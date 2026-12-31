export type GlobeRegion = 'europe' | 'asia' | 'north-america';

export interface GlobeRegionConfig {
  id: GlobeRegion;
  label: string;
  lat: number;
  lng: number;
  rotationY: number;
  focus: string;
}

export const GLOBE_REGIONS: GlobeRegionConfig[] = [
  {
    id: 'europe',
    label: 'Европа',
    lat: 51,
    lng: 10,
    rotationY: -0.22,
    focus: 'Германия, Нидерланды, Скандинавия',
  },
  {
    id: 'asia',
    label: 'Азия',
    lat: 36,
    lng: 116,
    rotationY: -2.32,
    focus: 'Япония, Корея, Китай, Малайзия',
  },
  {
    id: 'north-america',
    label: 'Северная Америка',
    lat: 42,
    lng: -97,
    rotationY: 1.92,
    focus: 'США и Канада · need-based помощь',
  },
];

/** Страны, которые относятся к каждому региону глобуса. */
export const REGION_COUNTRIES: Record<GlobeRegion, string[]> = {
  europe: ['UK', 'Germany', 'Netherlands', 'Hungary', 'Poland', 'Italy', 'France', 'Sweden'],
  asia: ['South Korea', 'Japan', 'China', 'Malaysia', 'Singapore'],
  'north-america': ['USA', 'Canada'],
};

export function regionForCountry(country: string): GlobeRegion | null {
  const entry = (Object.keys(REGION_COUNTRIES) as GlobeRegion[]).find((region) =>
    REGION_COUNTRIES[region].includes(country)
  );
  return entry ?? null;
}
