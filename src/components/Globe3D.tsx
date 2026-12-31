import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import earthAlbedo from '../assets/earth-albedo.jpg';
import { createCityLightsTexture } from '../lib/cityLights';
import {
  GLOBE_REGIONS,
  REGION_COUNTRIES,
  type GlobeRegion,
  type GlobeRegionConfig,
} from '../lib/regions';
import { universities } from '../data/universities';
import type { University } from '../types';
import { useTheme } from '../context/ThemeContext';

// Фиксированная оптика: сфера всегда целиком в кадре, зум запрещён.
const GLOBE_RADIUS = 1.6;
const CAMERA_FOV = 38;
const CAMERA_DISTANCE = 6.2;
// Очень медленное «дыхание» Земли: полный оборот ~5 минут.
const AUTO_ROTATE_SPEED = 0.019;

function toPosition(lat: number, lng: number, radius: number): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}

function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '140px' }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, inView };
}

class GlobeErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function StarField() {
  const positions = useMemo(() => {
    const count = 110;
    const array = new Float32Array(count * 3);
    let seed = 17;

    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let index = 0; index < count; index += 1) {
      const radius = 2.35 + random() * 0.95;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      array[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      array[index * 3 + 1] = radius * Math.cos(phi);
      array[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    return array;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#f5f5f0"
        size={0.009}
        transparent
        opacity={0.22}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function RegionMarker({
  region,
  active,
  onSelect,
}: {
  region: GlobeRegionConfig;
  active: boolean;
  onSelect: (region: GlobeRegion) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const position = useMemo(
    () => toPosition(region.lat, region.lng, 1.625),
    [region.lat, region.lng]
  );
  const highlighted = hovered || active;

  return (
    <group position={position}>
      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(region.id);
        }}
      >
        <sphereGeometry args={[0.085, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh>
        <sphereGeometry args={[highlighted ? 0.024 : 0.015, 16, 16]} />
        <meshBasicMaterial color={highlighted ? '#f5f5f0' : '#8f8f97'} />
      </mesh>

      <mesh>
        <sphereGeometry args={[highlighted ? 0.046 : 0.03, 16, 16]} />
        <meshBasicMaterial
          color="#f5f5f0"
          transparent
          opacity={highlighted ? 0.14 : 0.04}
          depthWrite={false}
        />
      </mesh>

      {highlighted && (
        <Html
          position={[0, 0.09, 0]}
          center
          distanceFactor={4.4}
          zIndexRange={[30, 0]}
        >
          <div className="pointer-events-none select-none whitespace-nowrap border border-line-strong bg-[#0a0a0c] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.16em] text-ink">
            {region.label}
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Узел университета на глобусе: светящаяся точка + минималистичный
 * crosshair-label с городом, QS-рейтингом и стоимостью обучения.
 */
function UniversityNode({
  university,
  active,
  colorMode,
  onSelect,
}: {
  university: University;
  active: boolean;
  colorMode: boolean;
  onSelect: (universityId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const position = useMemo(
    () => toPosition(university.lat, university.lng, 1.618),
    [university.lat, university.lng]
  );
  const highlighted = hovered || active;
  const tuitionK = Math.round(university.tuitionUsd / 1000);

  return (
    <group position={position}>
      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(university.id);
        }}
      >
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh>
        <sphereGeometry args={[highlighted ? 0.017 : 0.009, 12, 12]} />
        <meshBasicMaterial
          color={
            highlighted
              ? colorMode
                ? '#FFD9A0'
                : '#F5F5F0'
              : colorMode
                ? '#C9A46A'
                : '#7A7A82'
          }
          transparent
          opacity={active ? 1 : 0.5}
        />
      </mesh>

      {hovered && (
        <Html position={[0, 0.06, 0]} center distanceFactor={4.6} zIndexRange={[40, 0]}>
          <div className="pointer-events-none relative select-none whitespace-nowrap">
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 h-px w-7 -translate-x-1/2 -translate-y-1/2 bg-ink/35"
            />
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 h-7 w-px -translate-x-1/2 -translate-y-1/2 bg-ink/35"
            />
            <div className="crosshair-label border border-line-strong bg-[#0a0a0c] px-2.5 py-1 text-[8.5px] font-medium uppercase tracking-[0.14em] text-ink">
              {university.city.toUpperCase()} · #{university.qsRank} QS · ${tuitionK}k/yr
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function GlobeMesh({
  activeRegion,
  onRegionSelect,
  onUniversitySelect,
  paused,
  animate,
  colorMode,
}: {
  activeRegion?: GlobeRegion | null;
  onRegionSelect?: (region: GlobeRegion) => void;
  onUniversitySelect?: (universityId: string) => void;
  paused: boolean;
  animate: boolean;
  colorMode: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const surfaceMap = useTexture(earthAlbedo);
  const lightsCanvas = useMemo(() => createCityLightsTexture(), []);
  const lightsMap = useMemo(() => new THREE.CanvasTexture(lightsCanvas), [lightsCanvas]);

  useLayoutEffect(() => {
    if (surfaceMap) {
      surfaceMap.colorSpace = THREE.SRGBColorSpace;
      surfaceMap.anisotropy = 4;
      surfaceMap.needsUpdate = true;
    }

    lightsMap.colorSpace = THREE.SRGBColorSpace;
    lightsMap.anisotropy = 4;
    lightsMap.needsUpdate = true;
  }, [surfaceMap, lightsMap]);

  useEffect(() => () => lightsMap.dispose(), [lightsMap]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group || paused) return;

    const smoothDelta = Math.min(delta, 0.04);

    if (activeRegion) {
      const target = GLOBE_REGIONS.find((region) => region.id === activeRegion);
      if (target) {
        const current = group.rotation.y;
        const shortest =
          THREE.MathUtils.euclideanModulo(target.rotationY - current + Math.PI, Math.PI * 2) -
          Math.PI;
        group.rotation.y = current + shortest * Math.min(1, smoothDelta * 4.2);
      }
      return;
    }

    if (animate) {
      group.rotation.y += smoothDelta * AUTO_ROTATE_SPEED;
    }
  });

  return (
    <group ref={groupRef} rotation={[0, -0.52, 0]}>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
        <meshStandardMaterial
          map={surfaceMap}
          color={colorMode ? '#a9b6c9' : '#8f8f8b'}
          roughness={0.98}
          metalness={0.02}
          emissive={colorMode ? '#ffcf8a' : '#ffe7c2'}
          emissiveMap={lightsMap}
          emissiveIntensity={colorMode ? 1.95 : 1.35}
        />
      </mesh>

      {/* Атмосферный ореол без жёсткой границы */}
      <mesh scale={1.035}>
        <sphereGeometry args={[GLOBE_RADIUS, 48, 48]} />
        <shaderMaterial
          transparent
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={`
            varying vec3 vNormal;
            varying vec3 vViewDirection;
            void main() {
              vec4 worldPosition = modelMatrix * vec4(position, 1.0);
              vNormal = normalize(mat3(modelMatrix) * normal);
              vViewDirection = normalize(cameraPosition - worldPosition.xyz);
              gl_Position = projectionMatrix * viewMatrix * worldPosition;
            }
          `}
          fragmentShader={`
            varying vec3 vNormal;
            varying vec3 vViewDirection;
            void main() {
              float rim = pow(1.0 - max(dot(vNormal, vViewDirection), 0.0), 3.6);
              gl_FragColor = vec4(0.96, 0.96, 0.94, rim * 0.36);
            }
          `}
        />
      </mesh>

      {/* Узлы университетов: при выбранном регионе подсвечиваются его вузы */}
      {universities.map((university) => (
        <UniversityNode
          key={university.id}
          university={university}
          active={
            !activeRegion || REGION_COUNTRIES[activeRegion].includes(university.country)
          }
          colorMode={colorMode}
          onSelect={(id) => onUniversitySelect?.(id)}
        />
      ))}

      {GLOBE_REGIONS.map((region) => (
        <RegionMarker
          key={region.id}
          region={region}
          active={activeRegion === region.id}
          onSelect={(id) => onRegionSelect?.(id)}
        />
      ))}
    </group>
  );
}

/**
 * OrbitControls выставляет canvas `touch-action: none`, из-за чего на телефоне
 * страница не скроллится над глобусом. Возвращаем vertical pan после монтирования.
 */
function TouchScrollGuard() {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const element = gl.domElement;
    const previous = element.style.touchAction;
    element.style.touchAction = 'pan-y';
    return () => {
      element.style.touchAction = previous;
    };
  }, [gl]);

  return null;
}

function GlobeFallback({ onRegionSelect }: { onRegionSelect?: (region: GlobeRegion) => void }) {
  const positions: Record<GlobeRegion, string> = {
    europe: 'left-[57%] top-[26%]',
    asia: 'left-[68%] top-[50%]',
    'north-america': 'left-[27%] top-[39%]',
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="relative aspect-square w-[68%] max-w-[420px]">
        <div className="absolute inset-0 rounded-full border border-white/15 bg-[radial-gradient(circle_at_34%_28%,#2c2c30_0%,#151518_46%,#0a0a0c_76%)] shadow-[inset_-30px_-20px_70px_rgba(0,0,0,0.7)]" />
        <div className="absolute inset-[8%] rounded-full border border-white/[0.06]" />
        {GLOBE_REGIONS.map((region) => (
          <button
            key={region.id}
            type="button"
            onClick={() => onRegionSelect?.(region.id)}
            className={`absolute ${positions[region.id]} -translate-x-1/2 -translate-y-1/2`}
            tabIndex={-1}
          >
            <span className="block h-2 w-2 rounded-full bg-ink shadow-[0_0_18px_rgba(245,245,240,0.7)]" />
          </button>
        ))}
      </div>
    </div>
  );
}

interface Globe3DProps {
  activeRegion?: GlobeRegion | null;
  onRegionSelect?: (region: GlobeRegion) => void;
  onUniversitySelect?: (universityId: string) => void;
  className?: string;
  paused?: boolean;
}

export default function Globe3D({
  activeRegion = null,
  onRegionSelect,
  onUniversitySelect,
  className = '',
  paused = false,
}: Globe3DProps) {
  const { mode } = useTheme();
  const { ref, inView } = useInView<HTMLDivElement>();
  const [webglOk] = useState(supportsWebGL);
  const [animate, setAnimate] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setAnimate(!query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  const fallback = <GlobeFallback onRegionSelect={onRegionSelect} />;
  const active = inView && !paused;

  return (
    <div
      ref={ref}
      className={`relative touch-pan-y select-none ${className}`}
      role="img"
      aria-label="Вращающийся глобус с регионами обучения: Европа, Азия и Северная Америка"
    >
      <div
        className="mono-globe absolute inset-0 touch-pan-y"
        aria-hidden="true"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 50% 50%, #000 56%, rgba(0,0,0,0.92) 66%, transparent 80%)',
          maskImage:
            'radial-gradient(circle at 50% 50%, #000 56%, rgba(0,0,0,0.92) 66%, transparent 80%)',
        }}
      >
        {webglOk ? (
          <GlobeErrorBoundary fallback={fallback}>
            <Canvas
              camera={{ position: [0, 0, CAMERA_DISTANCE], fov: CAMERA_FOV }}
              dpr={[1, 1.8]}
              style={{ background: 'transparent', touchAction: 'pan-y' }}
              gl={{
                antialias: true,
                alpha: true,
                premultipliedAlpha: false,
                powerPreference: 'low-power',
              }}
              onCreated={({ gl, scene, camera }) => {
                gl.setClearColor(0x000000, 0);
                scene.background = null;
                camera.position.set(0, 0, CAMERA_DISTANCE);
                camera.lookAt(0, 0, 0);
                camera.updateProjectionMatrix();
              }}
              frameloop={active ? 'always' : 'never'}
            >
              <ambientLight intensity={0.52} />
              <directionalLight position={[-4.5, 3, 5]} intensity={1.75} color="#ffffff" />
              <directionalLight position={[4, -2, -4]} intensity={0.2} color="#c6c6c0" />

              <Suspense fallback={null}>
                <GlobeMesh
                  activeRegion={activeRegion}
                  onRegionSelect={onRegionSelect}
                  onUniversitySelect={onUniversitySelect}
                  paused={!active}
                  animate={animate}
                  colorMode={mode === 'color'}
                />
              </Suspense>

              <StarField />

              <OrbitControls
                enableZoom={false}
                enablePan={false}
                target={[0, 0, 0]}
                minDistance={CAMERA_DISTANCE}
                maxDistance={CAMERA_DISTANCE}
                rotateSpeed={0.42}
                enableDamping
                dampingFactor={0.06}
                minPolarAngle={Math.PI / 3.1}
                maxPolarAngle={(Math.PI * 2) / 3}
              />

              <TouchScrollGuard />
            </Canvas>
          </GlobeErrorBoundary>
        ) : (
          fallback
        )}
      </div>

    </div>
  );
}
