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
