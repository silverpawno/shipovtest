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
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import earthAlbedo from '../assets/earth-albedo.jpg';
import {
  GLOBE_REGIONS,
  type GlobeRegion,
  type GlobeRegionConfig,
} from '../lib/regions';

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
        color="#9db0ff"
        size={0.012}
        transparent
        opacity={0.34}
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
        <sphereGeometry args={[highlighted ? 0.024 : 0.016, 16, 16]} />
        <meshBasicMaterial color={highlighted ? '#c7d2ff' : '#8d9ab3'} />
      </mesh>

      <mesh>
        <sphereGeometry args={[highlighted ? 0.046 : 0.032, 16, 16]} />
        <meshBasicMaterial
          color="#9db0ff"
          transparent
          opacity={highlighted ? 0.16 : 0.07}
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
          <div className="pointer-events-none select-none whitespace-nowrap rounded-full border border-line-strong bg-[#0d1117]/90 px-2.5 py-1 text-[10px] font-medium tracking-wide text-ink shadow-float backdrop-blur-md">
            {region.label}
          </div>
        </Html>
      )}
    </group>
  );
}

function GlobeMesh({
  activeRegion,
  onRegionSelect,
  paused,
  animate,
}: {
  activeRegion?: GlobeRegion | null;
  onRegionSelect?: (region: GlobeRegion) => void;
  paused: boolean;
  animate: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const surfaceMap = useTexture(earthAlbedo);

  useLayoutEffect(() => {
    if (surfaceMap) {
      surfaceMap.colorSpace = THREE.SRGBColorSpace;
      surfaceMap.anisotropy = 4;
      surfaceMap.needsUpdate = true;
    }
  }, [surfaceMap]);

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
      group.rotation.y += smoothDelta * 0.045;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.18, -0.52, -0.045]}>
      <mesh>
        <sphereGeometry args={[1.6, 64, 64]} />
        <meshStandardMaterial
          map={surfaceMap}
          color="#9aa7be"
          roughness={0.86}
          metalness={0.06}
        />
      </mesh>

      {/* Атмосферный ореол без жёсткой границы */}
      <mesh scale={1.035}>
        <sphereGeometry args={[1.6, 48, 48]} />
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
              float rim = pow(1.0 - max(dot(vNormal, vViewDirection), 0.0), 3.2);
              gl_FragColor = vec4(0.44, 0.56, 1.0, rim * 0.32);
            }
          `}
        />
      </mesh>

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

function GlobeFallback({ onRegionSelect }: { onRegionSelect?: (region: GlobeRegion) => void }) {
  const positions: Record<GlobeRegion, string> = {
    europe: 'left-[57%] top-[26%]',
    asia: 'left-[68%] top-[50%]',
    'north-america': 'left-[27%] top-[39%]',
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="relative aspect-square w-[72%] max-w-[420px]">
        <div className="absolute inset-0 rounded-full border border-white/10 bg-[radial-gradient(circle_at_34%_28%,#2b3652_0%,#161c2d_46%,#0d1117_76%)] shadow-[inset_-30px_-20px_70px_rgba(0,0,0,0.65),0_0_120px_rgba(93,112,196,0.16)]" />
        <div className="absolute inset-[8%] rounded-full border border-white/[0.04]" />
        {GLOBE_REGIONS.map((region) => (
          <button
            key={region.id}
            type="button"
            onClick={() => onRegionSelect?.(region.id)}
            className={`absolute ${positions[region.id]} -translate-x-1/2 -translate-y-1/2`}
            tabIndex={-1}
          >
            <span className="block h-2 w-2 rounded-full bg-accent shadow-[0_0_18px_rgba(157,176,255,0.8)]" />
          </button>
        ))}
      </div>
    </div>
  );
}

interface Globe3DProps {
  activeRegion?: GlobeRegion | null;
  onRegionSelect?: (region: GlobeRegion) => void;
  className?: string;
  paused?: boolean;
}

export default function Globe3D({
  activeRegion = null,
  onRegionSelect,
  className = '',
  paused = false,
}: Globe3DProps) {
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
      className={`relative select-none ${className}`}
      role="img"
      aria-label="Вращающийся глобус с регионами обучения: Европа, Азия и Северная Америка"
    >
      <div
        className="absolute inset-0"
        aria-hidden="true"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 50% 47%, #000 56%, rgba(0,0,0,0.92) 66%, transparent 80%)',
          maskImage:
            'radial-gradient(circle at 50% 47%, #000 56%, rgba(0,0,0,0.92) 66%, transparent 80%)',
        }}
      >
        {webglOk ? (
          <GlobeErrorBoundary fallback={fallback}>
            <Canvas
              camera={{ position: [0, 0, 5.5], fov: 38 }}
              dpr={[1, 1.8]}
              style={{ background: 'transparent' }}
              gl={{
                antialias: true,
                alpha: true,
                premultipliedAlpha: false,
                powerPreference: 'low-power',
              }}
              onCreated={({ gl, scene }) => {
                gl.setClearColor(0x000000, 0);
                scene.background = null;
              }}
              frameloop={active ? 'always' : 'never'}
            >
              <ambientLight intensity={0.7} />
              <directionalLight position={[-4.5, 3, 5]} intensity={1.7} color="#e6ebff" />
              <directionalLight position={[4, -2, -4]} intensity={0.35} color="#7f8fff" />

              <Suspense fallback={null}>
                <GlobeMesh
                  activeRegion={activeRegion}
                  onRegionSelect={onRegionSelect}
                  paused={!active}
                  animate={animate}
                />
              </Suspense>

              <StarField />

              <OrbitControls
                enableZoom
                enablePan={false}
                minDistance={3.3}
                maxDistance={6.4}
                rotateSpeed={0.42}
                enableDamping
                dampingFactor={0.06}
                minPolarAngle={Math.PI / 3.1}
                maxPolarAngle={(Math.PI * 2) / 3}
              />
            </Canvas>
          </GlobeErrorBoundary>
        ) : (
          fallback
        )}
      </div>

    </div>
  );
}
