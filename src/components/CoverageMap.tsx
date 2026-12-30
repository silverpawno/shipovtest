import { useMemo } from 'react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { FeatureCollection } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldTopologyRaw from 'world-atlas/countries-110m.json?raw';
import { GLOBE_REGIONS, type GlobeRegion } from '../lib/regions';

interface CoverageMapProps {
  activeRegion: GlobeRegion | null;
  onSelect: (region: GlobeRegion) => void;
  onHover?: (region: GlobeRegion | null) => void;
}

type WorldTopology = Topology<{ countries: GeometryCollection }>;

const MAP_WIDTH = 960;
const MAP_HEIGHT = 470;

const worldTopology = JSON.parse(worldTopologyRaw) as WorldTopology;
const worldCountries = feature(
  worldTopology,
  worldTopology.objects.countries
) as unknown as FeatureCollection;

export default function CoverageMap({ activeRegion, onSelect, onHover }: CoverageMapProps) {
  const { countriesPath, graticulePath, spherePath, markers } = useMemo(() => {
    const nextProjection = geoNaturalEarth1().fitExtent(
      [
        [18, 18],
        [MAP_WIDTH - 18, MAP_HEIGHT - 18],
      ],
      { type: 'Sphere' } as never
    );

    const nextPath = geoPath(nextProjection);

    return {
      countriesPath: nextPath,
      graticulePath: nextPath(geoGraticule10()) ?? '',
      spherePath: nextPath({ type: 'Sphere' } as never) ?? '',
      markers: GLOBE_REGIONS.map((region) => {
        const point = nextProjection([region.lng, region.lat]);
        return {
          ...region,
          x: point?.[0] ?? 0,
          y: point?.[1] ?? 0,
        };
      }),
    };
  }, []);

  return (
    <svg
      viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      className="block h-auto w-full"
      role="img"
      aria-label="Карта мира с регионами обучения: Европа, Азия и Северная Америка"
    >
      <path d={spherePath} fill="rgba(245,245,240,0.015)" stroke="var(--line)" />

      <path
        d={graticulePath}
        fill="none"
        stroke="rgba(245,245,240,0.055)"
        strokeWidth="0.5"
      />

      {worldCountries.features.map((country, index) => (
        <path
          key={index}
          d={countriesPath(country) ?? ''}
          fill="rgba(245,245,240,0.07)"
          stroke="rgba(245,245,240,0.32)"
          strokeWidth="0.55"
          strokeLinejoin="round"
        />
      ))}

      {markers.map((marker) => {
        const isActive = activeRegion === marker.id;
        return (
          <g
            key={marker.id}
            role="button"
            tabIndex={0}
            aria-label={marker.label}
            aria-pressed={isActive}
            className="cursor-pointer outline-none"
            onClick={() => onSelect(marker.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(marker.id);
              }
            }}
            onMouseEnter={() => onHover?.(marker.id)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(marker.id)}
            onBlur={() => onHover?.(null)}
          >
            <circle cx={marker.x} cy={marker.y} r={22} fill="transparent" />

            <circle
              cx={marker.x}
              cy={marker.y}
              r={isActive ? 12 : 9}
              fill="none"
              stroke={isActive ? 'var(--text)' : 'rgba(245,245,240,0.45)'}
              strokeWidth="1"
            />
            <circle
              cx={marker.x}
              cy={marker.y}
              r={isActive ? 3 : 2.3}
              fill={isActive ? 'var(--text)' : 'rgba(245,245,240,0.8)'}
            />

            <path
              d={`M${marker.x - 16} ${marker.y}H${marker.x - 5}M${marker.x + 5} ${marker.y}H${marker.x + 16}M${marker.x} ${marker.y - 16}V${marker.y - 5}M${marker.x} ${marker.y + 5}V${marker.y + 16}`}
              stroke={isActive ? 'var(--text)' : 'rgba(245,245,240,0.28)'}
              strokeWidth="0.8"
            />

            <text
              x={marker.x}
              y={marker.y + 27}
              textAnchor="middle"
              className="hidden sm:block"
              fill={isActive ? 'var(--text)' : 'rgba(198,198,192,0.72)'}
              fontSize="9"
              letterSpacing="1.6"
              style={{ textTransform: 'uppercase' }}
            >
              {marker.label.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
