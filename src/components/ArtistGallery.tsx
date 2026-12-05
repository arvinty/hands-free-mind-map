import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DESTINATION_BY_ID,
  GALLERY_FOV,
  type DestinationId,
  type GalleryDestinationId,
} from '../registry/destinations';
import type { NavigationSource } from '../state/useNavigationController';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ArtistGalleryProps {
  visible: boolean;
  activeDestination: GalleryDestinationId;
  onNavigate: (destination: DestinationId, source: NavigationSource) => void;
}

function createPlaqueTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F7F2E8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(30, 58, 50, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#1E3A32';
  ctx.font = '600 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, 66);

  ctx.fillStyle = '#6A756E';
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 116);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createCeramicGlazeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm raw stoneware base
  ctx.fillStyle = '#E5DAC8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal wheel-thrown grain
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(120, 102, 82, 0.045)' : 'rgba(255, 250, 240, 0.05)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Restrained glaze bands (muted slate-green, warm terracotta, soft cream, muted plum)
  const bands: Array<{ y: number; h: number; color: string }> = [
    { y: 74, h: 46, color: '#2E4A42' },
    { y: 126, h: 10, color: '#B3543A' },
    { y: 185, h: 72, color: '#D6C7B2' },
    { y: 264, h: 28, color: '#69577E' },
    { y: 298, h: 8, color: '#B3543A' },
    { y: 365, h: 52, color: '#39554C' },
  ];

  for (const band of bands) {
    ctx.fillStyle = band.color;
    ctx.fillRect(0, band.y, 512, band.h);
  }

  // Soft ceramic speckle
  for (let i = 0; i < 600; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = 'rgba(55, 42, 32, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function Plinth({
  x,
  title,
  subtitle,
  onClick,
}: {
  x: number;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  const plaqueTex = useMemo(() => createPlaqueTexture(title, subtitle), [title, subtitle]);

  useEffect(() => {
    return () => plaqueTex.dispose();
  }, [plaqueTex]);

  return (
    <group position={[x, 0, 0]} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Main plinth column */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 1.12, 1.65]} />
        <meshStandardMaterial color="#F1EAE0" roughness={0.86} metalness={0.02} />
      </mesh>
      {/* Subtle plinth base reveal */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[1.74, 0.08, 1.74]} />
        <meshStandardMaterial color="#D9CEBC" roughness={0.9} />
      </mesh>
      {/* Top cap */}
      <mesh position={[0, 1.135, 0]} receiveShadow>
        <boxGeometry args={[1.7, 0.03, 1.7]} />
        <meshStandardMaterial color="#F8F4EC" roughness={0.75} />
      </mesh>
      {/* Readable front plinth label */}
      <mesh position={[0, 0.72, 0.832]}>
        <planeGeometry args={[1.24, 0.38]} />
        <meshStandardMaterial map={plaqueTex} roughness={0.65} />
      </mesh>
    </group>
  );
}

/** 1. Glass Sculpture: Folded/twisted translucent ribbon at x = -5 */
function GlassSculpture({
  reducedMotion,
  onClick,
}: {
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const ribbonGeometry = useMemo(() => {
    const uSegs = 140;
    const vSegs = 16;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= uSegs; i++) {
      const t = (i / uSegs) * Math.PI * 2;
      // Sculptural folded figure-8 vertical ribbon
      const cx = Math.sin(t) * 0.62 + Math.sin(2 * t) * 0.14;
      const cy = Math.cos(t) * 0.68 + Math.sin(3 * t) * 0.12;
      const cz = Math.sin(2 * t) * 0.42;

      // Smooth tangent approx
      const eps = 0.005;
      const t2 = t + eps;
      const tx = Math.sin(t2) * 0.62 + Math.sin(2 * t2) * 0.14 - cx;
      const ty = Math.cos(t2) * 0.68 + Math.sin(3 * t2) * 0.12 - cy;
      const tz = Math.sin(2 * t2) * 0.42 - cz;
      const tangent = new THREE.Vector3(tx, ty, tz).normalize();

      const up = new THREE.Vector3(0, 1, 0);
      const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const binormal = new THREE.Vector3().crossVectors(side, tangent).normalize();

      const twist = t * 1.5;
      const width = 0.24;

      for (let j = 0; j <= vSegs; j++) {
        const s = (j / vSegs - 0.5) * 2; // -1 to 1
        const offset = new THREE.Vector3()
          .addScaledVector(side, Math.cos(twist) * s * width)
          .addScaledVector(binormal, Math.sin(twist) * s * width);
        positions.push(cx + offset.x, cy + offset.y, cz + offset.z);
      }
    }

    const row = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => ribbonGeometry.dispose();
  }, [ribbonGeometry]);

  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.18;
  });

  return (
    <group
      ref={groupRef}
      position={[-5, 2.02, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <mesh geometry={ribbonGeometry} castShadow>
        <meshPhysicalMaterial
          color="#8EC0CA"
          roughness={0.08}
          metalness={0.12}
          transparent
          opacity={0.76}
          ior={1.48}
          clearcoat={1}
          clearcoatRoughness={0.05}
          iridescence={0.65}
          iridescenceIOR={1.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Subtle dark brass mounting pin on plinth */}
      <mesh position={[0, -0.82, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.12, 24]} />
        <meshStandardMaterial color="#3B3A37" roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  );
}

/** 2. Ceramic Vessel: Lathed vase with restrained glaze bands at x = 0 */
function CeramicVessel({
  reducedMotion,
  onClick,
}: {
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const { latheGeometry, glazeTexture } = useMemo(() => {
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.34, 0.0),
      new THREE.Vector2(0.38, 0.12),
      new THREE.Vector2(0.56, 0.42),
      new THREE.Vector2(0.64, 0.78),
      new THREE.Vector2(0.56, 1.12),
      new THREE.Vector2(0.34, 1.38),
      new THREE.Vector2(0.24, 1.56),
      new THREE.Vector2(0.28, 1.72),
      new THREE.Vector2(0.24, 1.74),
      new THREE.Vector2(0.19, 1.56),
    ];
    const geo = new THREE.LatheGeometry(profile, 48);
    geo.computeVertexNormals();
    const tex = createCeramicGlazeTexture();
    return { latheGeometry: geo, glazeTexture: tex };
  }, []);

  useEffect(() => {
    return () => {
      latheGeometry.dispose();
      glazeTexture.dispose();
    };
  }, [latheGeometry, glazeTexture]);

  useFrame((_, delta) => {
    if (reducedMotion || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.1;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={latheGeometry}
      position={[0, 1.15, 0]}
      castShadow
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <meshStandardMaterial map={glazeTexture} roughness={0.44} metalness={0.05} />
    </mesh>
  );
}

/** 3. Mechanical Core: Interlocking rings and machined details at x = 5 */
function MechanicalCore({
  reducedMotion,
  onClick,
}: {
  reducedMotion: boolean;
  onClick: () => void;
}) {
  const outerRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y += delta * 0.22;
      outerRingRef.current.rotation.z += delta * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x += delta * 0.34;
      innerRingRef.current.rotation.y -= delta * 0.16;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * 0.45;
    }
  });

  const pinAngles = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * Math.PI * 2);

  return (
    <group
      position={[5, 2.02, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Stand cradle */}
      <mesh position={[0, -0.82, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 0.12, 24]} />
        <meshStandardMaterial color="#34383B" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, -0.62, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 0.32, 16]} />
        <meshStandardMaterial color="#34383B" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* Outer machined brass ring with radial pins */}
      <group ref={outerRingRef}>
        <mesh castShadow>
          <torusGeometry args={[0.68, 0.075, 18, 48]} />
          <meshStandardMaterial color="#A8864E" roughness={0.28} metalness={0.86} />
        </mesh>
        {pinAngles.map((angle, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(angle) * 0.77, Math.sin(angle) * 0.77, 0]}
            rotation={[0, 0, angle + Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.028, 0.028, 0.12, 10]} />
            <meshStandardMaterial color="#3B3F44" roughness={0.35} metalness={0.82} />
          </mesh>
        ))}
      </group>

      {/* Interlocking gunmetal gimbal ring */}
      <group ref={innerRingRef} rotation={[Math.PI / 3, 0, Math.PI / 5]}>
        <mesh castShadow>
          <torusGeometry args={[0.47, 0.06, 16, 42]} />
          <meshStandardMaterial color="#3F454B" roughness={0.32} metalness={0.85} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.31, 0.036, 14, 36]} />
          <meshStandardMaterial color="#C2A36B" roughness={0.26} metalness={0.88} />
        </mesh>
      </group>

      {/* Faceted inner core */}
      <mesh ref={coreRef} castShadow>
        <octahedronGeometry args={[0.19, 0]} />
        <meshStandardMaterial color="#1E3A32" roughness={0.24} metalness={0.62} />
      </mesh>
    </group>
  );
}

/** Persistent gallery camera with smooth retargeting interpolation */
function GalleryCameraRig({
  activeDestination,
  reducedMotion,
}: {
  activeDestination: GalleryDestinationId;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const currentPosRef = useRef(new THREE.Vector3(0, 4.6, 12));
  const currentLookRef = useRef(new THREE.Vector3(0, 1.4, 0));
  const targetPosRef = useRef(new THREE.Vector3(0, 4.6, 12));
  const targetLookRef = useRef(new THREE.Vector3(0, 1.4, 0));

  useEffect(() => {
    const preset = DESTINATION_BY_ID[activeDestination].camera!;
    targetPosRef.current.set(...preset.position);
    targetLookRef.current.set(...preset.target);

    if (reducedMotion) {
      currentPosRef.current.copy(targetPosRef.current);
      currentLookRef.current.copy(targetLookRef.current);
      camera.position.copy(currentPosRef.current);
      camera.lookAt(currentLookRef.current);
    }
  }, [activeDestination, camera, reducedMotion]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(0.05, delta);
    const alpha = 1 - Math.exp(-5.6 * dt);

    currentPosRef.current.lerp(targetPosRef.current, alpha);
    currentLookRef.current.lerp(targetLookRef.current, alpha);

    // Keep transitions safely in front of plinths
    if (currentPosRef.current.z < 5.0) {
      currentPosRef.current.z = 5.0;
    }

    camera.position.copy(currentPosRef.current);
    camera.lookAt(currentLookRef.current);
  });

  return null;
}

function ExhibitionRoom() {
  return (
    <group>
      {/* Honed warm limestone floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 24]} />
        <meshStandardMaterial color="#DDD3C2" roughness={0.82} metalness={0.04} />
      </mesh>
      {/* Back gallery wall */}
      <mesh position={[0, 4.5, -4.4]} receiveShadow>
        <planeGeometry args={[28, 10]} />
        <meshStandardMaterial color="#F2ECE1" roughness={0.92} />
      </mesh>
      {/* Subtle architectural baseboard */}
      <mesh position={[0, 0.12, -4.35]}>
        <boxGeometry args={[28, 0.24, 0.1]} />
        <meshStandardMaterial color="#D4C9B6" roughness={0.85} />
      </mesh>
      {/* Left and right enclosure walls */}
      <mesh position={[-11, 4.5, 4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[22, 10]} />
        <meshStandardMaterial color="#EAE2D4" roughness={0.94} />
      </mesh>
      <mesh position={[11, 4.5, 4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[22, 10]} />
        <meshStandardMaterial color="#EAE2D4" roughness={0.94} />
      </mesh>
      {/* Subtle framed wall alcoves behind each artwork for visual rhythm */}
      {[-5, 0, 5].map((x) => (
        <mesh key={x} position={[x, 2.75, -4.36]}>
          <planeGeometry args={[3.4, 4.2]} />
          <meshStandardMaterial color="#EAE1D3" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

export function ArtistGallery({
  visible,
  activeDestination,
  onNavigate,
}: ArtistGalleryProps) {
  const reducedMotion = useReducedMotion();
  const isWide = activeDestination === 'artist-gallery';
  const activeDef = DESTINATION_BY_ID[activeDestination];

  return (
    <div
      className={`gallery-viewport ${visible ? '' : 'gallery-viewport--hidden'}`}
      aria-hidden={!visible}
      data-gallery-destination={activeDestination}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: GALLERY_FOV, position: [0, 4.6, 12], near: 0.1, far: 60 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={['#EFE8DC']} />
        <fog attach="fog" args={['#EFE8DC', 18, 34]} />

        {/* Consistent museum lighting */}
        <ambientLight intensity={0.72} color="#FFF8EE" />
        <hemisphereLight args={['#FFFDF8', '#C9BDA9', 0.45]} />
        <directionalLight
          position={[4, 9, 8]}
          intensity={1.15}
          color="#FFF7EA"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
        />
        <pointLight position={[-5, 4.8, 3.2]} intensity={14} distance={12} color="#F2FBFF" />
        <pointLight position={[0, 4.8, 3.2]} intensity={14} distance={12} color="#FFF4E6" />
        <pointLight position={[5, 4.8, 3.2]} intensity={16} distance={12} color="#FFF6E2" />

        <GalleryCameraRig activeDestination={activeDestination} reducedMotion={reducedMotion} />

        <ExhibitionRoom />

        <Plinth
          x={-5}
          title="Glass Sculpture"
          subtitle="Folded Translucent Ribbon"
          onClick={() => onNavigate('glass-sculpture', 'click')}
        />
        <GlassSculpture
          reducedMotion={reducedMotion}
          onClick={() => onNavigate('glass-sculpture', 'click')}
        />

        <Plinth
          x={0}
          title="Ceramic Vessel"
          subtitle="Lathed Stoneware & Glaze"
          onClick={() => onNavigate('ceramic-vessel', 'click')}
        />
        <CeramicVessel
          reducedMotion={reducedMotion}
          onClick={() => onNavigate('ceramic-vessel', 'click')}
        />

        <Plinth
          x={5}
          title="Mechanical Core"
          subtitle="Interlocking Brass & Steel"
          onClick={() => onNavigate('mechanical-core', 'click')}
        />
        <MechanicalCore
          reducedMotion={reducedMotion}
          onClick={() => onNavigate('mechanical-core', 'click')}
        />
      </Canvas>

      {/* Gallery entry introduction */}
      {isWide ? (
        <div className="gallery-intro-banner" role="status">
          <p className="gallery-intro-text">
            Imagine you’re a 3D artist presenting your work. With Gemini, you can move through your
            portfolio hands-free.
          </p>
        </div>
      ) : (
        <div className="gallery-artwork-caption" role="status">
          <div className="gallery-artwork-caption__eyebrow">Artist Gallery</div>
          <h2 className="gallery-artwork-caption__title">{activeDef.visibleHeading}</h2>
        </div>
      )}
    </div>
  );
}
