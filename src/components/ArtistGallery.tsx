import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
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

const SCROLL_INTERVAL_MS = 2600;
const WIDE_CAM_POS = new THREE.Vector3(7, 26, 106);
const WIDE_CAM_TARGET = new THREE.Vector3(7, 2, -6);
const WIDE_SKY_COLOR = new THREE.Color('#18222F');

type AssetDestinationId = 'mecha-bot' | 'wild-fox' | 'combat-trooper';

interface GameAssetConfig {
  id: AssetDestinationId;
  index: number;
  worldX: number;
  assetUrl: string;
  envUrl?: string;
  envTargetSpan: number;
  envYOffset: number;
  envXOffset?: number;
  envZOffset?: number;
  envRotationY: number;
  envHidePattern?: RegExp;
  envMaterialGrade?: 'dystopian' | 'snowy';
  title: string;
  environmentName: string;
  category: string;
  description: string;
  specs: string[];
  accentColor: string;
  skyColor: string;
  lightColor: string;
  targetHeight: number;
  modelFacingOffset: number;
  idleClip: string;
  showcaseClips: string[];
  camOffset: [number, number, number];
  lookOffset: [number, number, number];
}

// All 3 imported environments are placed seamlessly edge-to-edge in the same continuous
// 3D space (zero empty gap between them) so the camera glides straight from world to world.
const ASSET_CONFIGS: readonly GameAssetConfig[] = [
  {
    id: 'mecha-bot',
    index: 0,
    worldX: -46,
    assetUrl: '/models/RobotExpressive.glb',
    envUrl: '/models/environments/space_ship_hallway.glb',
    envTargetSpan: 34,
    envYOffset: -0.1,
    envRotationY: 0,
    title: 'Mecha Bot',
    environmentName: 'Spaceship Corridor',
    category: 'Hub Companion · Sci-Fi Guide NPC',
    description:
      'Stationed inside an imported sci-fi spaceship corridor to act as an expressive hub companion—using 14 blended skeletal & morph animations to greet players and guide missions.',
    specs: ['14 Animation Clips', 'Morph Emotes', 'Sci-Fi Hub NPC'],
    accentColor: '#38BDF8',
    skyColor: '#0D1826',
    lightColor: '#BAE6FD',
    targetHeight: 2.15,
    modelFacingOffset: 0.08,
    idleClip: 'Dance',
    showcaseClips: ['Dance', 'Wave', 'Jump', 'Punch', 'ThumbsUp'],
    camOffset: [-0.85, 2.35, 5.6],
    lookOffset: [0.45, 1.35, 0],
  },
  {
    id: 'wild-fox',
    index: 1,
    worldX: 0,
    assetUrl: '/models/Fox.glb',
    envTargetSpan: 44,
    envYOffset: 0,
    envXOffset: 0,
    envZOffset: 0,
    envRotationY: 0,
    title: 'Stylized Fox',
    environmentName: 'Snowy Pine Forest',
    category: 'Open-World Wildlife · Winter Forest Guide',
    description:
      'Roams a snow-covered pine woodland with a frozen pond, snow-capped boulders, and falling snow—blending survey, walk, and sprint cycles for open-world wildlife exploration.',
    specs: ['3 Locomotion Cycles', 'Snowy Pine Biome', 'Wildlife AI'],
    accentColor: '#E07A38',
    skyColor: '#DCEAF2',
    lightColor: '#F0F9FF',
    targetHeight: 1.05,
    modelFacingOffset: 0.48,
    idleClip: 'Run',
    showcaseClips: ['Run', 'Survey', 'Walk'],
    camOffset: [-0.55, 1.35, 3.6],
    lookOffset: [0.25, 0.55, 0],
  },
  {
    id: 'combat-trooper',
    index: 2,
    worldX: 56,
    assetUrl: '/models/Soldier.glb',
    envUrl: '/models/environments/fps_arena.glb',
    envTargetSpan: 44,
    envYOffset: -2.4,
    envXOffset: 4.5,
    envZOffset: -11.5,
    envRotationY: 0.25,
    envMaterialGrade: 'dystopian',
    title: 'Combat Trooper',
    environmentName: 'Rundown Urban Combat Arena',
    category: 'Playable Squad Rig · Tactical Shooter Arena',
    description:
      'Deployed in an open-licensed concrete urban combat arena with weathered brutalist walls, stairs, and cover corridors—matching the trooper’s realistic PBR tactical rig.',
    specs: ['Humanoid PBR Rig', 'Urban Combat Arena', 'Blended Locomotion'],
    accentColor: '#E05A3A',
    skyColor: '#252226',
    lightColor: '#FDE68A',
    targetHeight: 1.85,
    modelFacingOffset: Math.PI - 0.16,
    idleClip: 'Run',
    showcaseClips: ['Run', 'Walk', 'Idle'],
    camOffset: [-0.85, 2.15, 5.2],
    lookOffset: [0.42, 1.2, 0],
  },
] as const;

// Preload all characters and imported 3D environments (with Draco enabled)
for (const cfg of ASSET_CONFIGS) {
  useGLTF.preload(cfg.assetUrl, true);
  if (cfg.envUrl) {
    useGLTF.preload(cfg.envUrl, true);
  }
}

/** Original MIT-licensed Snowy Pine Forest biome for Stylized Fox */
function SnowyPineForestEnvironment({ reducedMotion }: { reducedMotion: boolean }) {
  const snowRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (reducedMotion || !snowRef.current) return;
    snowRef.current.children.forEach((flake, idx) => {
      const t = state.clock.elapsedTime * 0.55 + idx * 0.9;
      flake.position.y = 5.2 - ((t * 0.9) % 5.1);
    });
  });

  const pines: Array<[number, number, number]> = [
    [-4.8, -2.6, 1.25],
    [-2.8, -4.8, 1.45],
    [0.2, -6.4, 1.55],
    [3.4, -4.5, 1.35],
    [5.4, -2.2, 1.2],
    [-7.2, -5.4, 1.7],
    [-4.8, -8.2, 1.9],
    [6.4, -6.2, 1.75],
    [8.2, -3.6, 1.5],
    [-8.4, -1.2, 1.4],
    [-6.6, 1.8, 1.15],
    [7.4, 1.4, 1.25],
    [-1.8, -9.2, 2.05],
    [2.6, -9.4, 1.95],
    [-9.8, -7.2, 2.1],
    [9.8, -7.8, 2.05],
    [-12.5, -4.0, 1.85],
    [12.5, -4.5, 1.8],
  ];

  const rocks: Array<[number, number, number]> = [
    [-2.9, -0.6, 0.52],
    [3.1, -1.2, 0.58],
    [-1.9, -3.0, 0.48],
    [2.2, -2.9, 0.52],
    [-4.6, 0.8, 0.65],
  ];

  return (
    <group>
      {/* Frozen glacial pond behind the clearing */}
      <mesh position={[1.4, 0.015, -3.4]} rotation={[-Math.PI / 2, 0, 0.25]} receiveShadow>
        <circleGeometry args={[2.5, 24]} />
        <meshStandardMaterial color="#9FD3EE" roughness={0.14} metalness={0.22} />
      </mesh>

      {/* Snow-dusted frosted pine trees */}
      {pines.map(([tx, tz, sc], idx) => (
        <group key={`sp-${idx}`} position={[tx, 0, tz]} scale={sc}>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.25, 1.2, 6]} />
            <meshStandardMaterial color="#5A4639" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0, 1.75, 0]} castShadow>
            <coneGeometry args={[1.22, 1.85, 6]} />
            <meshStandardMaterial color="#2E574F" roughness={0.88} flatShading />
          </mesh>
          <mesh position={[0, 2.7, 0]} castShadow>
            <coneGeometry args={[0.92, 1.6, 6]} />
            <meshStandardMaterial color="#3B6B62" roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 3.45, 0]} castShadow>
            <coneGeometry args={[0.58, 1.2, 6]} />
            <meshStandardMaterial color="#E6F2F8" roughness={0.82} flatShading />
          </mesh>
        </group>
      ))}

      {/* Snow-capped boulders */}
      {rocks.map(([rx, rz, rs], idx) => (
        <mesh
          key={`sr-${idx}`}
          position={[rx, rs * 0.34, rz]}
          rotation={[idx * 0.7, idx * 1.1, 0.2]}
          scale={[rs * 1.35, rs * 0.8, rs]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#CFDCE5" roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* Gently falling snow particles */}
      <group ref={snowRef}>
        {[
          [-2.8, 3.8, -1.2],
          [2.4, 2.6, -0.8],
          [-1.2, 4.4, -2.5],
          [1.6, 1.9, 1.1],
          [-3.4, 3.1, 0.9],
          [3.1, 4.1, -1.9],
          [0.2, 3.5, -3.2],
          [-0.6, 2.2, 1.6],
          [2.0, 4.8, 0.4],
          [-2.2, 1.5, -2.0],
        ].map(([sx, sy, sz], idx) => (
          <mesh key={`flk-${idx}`} position={[sx, sy, sz]}>
            <sphereGeometry args={[0.055, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Loads an imported online .glb 3D environment, normalizes it, and plays any embedded world animations */
function ImportedEnvironment({
  url,
  targetSpan,
  yOffset,
  xOffset = 0,
  zOffset = 0,
  rotationY,
  hidePattern,
  materialGrade,
  reducedMotion,
}: {
  url: string;
  targetSpan: number;
  yOffset: number;
  xOffset?: number;
  zOffset?: number;
  rotationY: number;
  hidePattern?: RegExp;
  materialGrade?: 'dystopian' | 'snowy';
  reducedMotion: boolean;
}) {
  const gltf = useGLTF(url, true);
  const envRef = useRef<THREE.Group>(null);
  const { actions } = useAnimations(gltf.animations, envRef);

  useEffect(() => {
    if (reducedMotion) return;
    const firstAction = Object.values(actions).find((a): a is THREE.AnimationAction => Boolean(a));
    if (firstAction) {
      firstAction.reset().fadeIn(0.3).play();
    }
    return () => {
      if (firstAction) firstAction.stop();
    };
  }, [actions, reducedMotion]);

  const normalized = useMemo(() => {
    gltf.scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const dystopianPalette = ['#3C3938', '#4E4A47', '#323030', '#59524C', '#45413E'];
    let meshIdx = 0;

    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const shouldHide = Boolean(hidePattern && hidePattern.test(mesh.name));
        mesh.visible = !shouldHide;
        if (!shouldHide) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          if (materialGrade === 'dystopian') {
            if (/glass|window|lamp|light/i.test(mesh.name)) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: '#5C4332',
                emissive: new THREE.Color('#E08E26'),
                emissiveIntensity: 0.9,
                roughness: 0.4,
              });
            } else if (/cotto|roof/i.test(mesh.name)) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: '#2D2928',
                roughness: 0.95,
                metalness: 0.1,
              });
            } else {
              mesh.material = new THREE.MeshStandardMaterial({
                color: dystopianPalette[meshIdx % dystopianPalette.length],
                roughness: 0.93,
                metalness: 0.08,
              });
            }
            meshIdx++;
          } else if (materialGrade === 'snowy') {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              const std = m as THREE.MeshStandardMaterial;
              if (std && std.color && !std.userData._graded) {
                if (/liquid|lake|stream|water/i.test(mesh.name)) {
                  std.color.set('#A5D8F3');
                  std.roughness = 0.16;
                  std.metalness = 0.18;
                } else if (/trunk|wood|cabin|log/i.test(mesh.name)) {
                  std.color.set('#5C4A3E');
                  std.roughness = 0.92;
                } else if (/pine/i.test(mesh.name)) {
                  std.color.set('#466F66');
                  std.roughness = 0.88;
                } else if (/leaf|bush|flower/i.test(mesh.name)) {
                  std.color.set('#E2EEF5');
                  std.roughness = 0.82;
                } else {
                  std.color.set('#ECF4F9');
                  std.roughness = 0.86;
                }
                std.userData._graded = true;
              }
            }
          }

          box.expandByObject(mesh);
        }
      }
    });

    if (box.isEmpty()) {
      box.setFromObject(gltf.scene);
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxXZ = Math.max(size.x, size.z, 0.001);
    const scale = targetSpan / maxXZ;

    return {
      scale,
      offsetX: -center.x * scale + xOffset,
      offsetY: -box.min.y * scale + yOffset,
      offsetZ: -center.z * scale + zOffset,
    };
  }, [gltf.scene, targetSpan, yOffset, xOffset, zOffset, hidePattern, materialGrade]);

  return (
    <group rotation={[0, rotationY, 0]}>
      <group
        ref={envRef}
        position={[normalized.offsetX, normalized.offsetY, normalized.offsetZ]}
        scale={normalized.scale}
      >
        <primitive object={gltf.scene} />
      </group>
    </group>
  );
}

/** Animated GLB game character grounded cleanly inside its imported environment */
function AnimatedGameAsset({
  asset,
  focused,
  reducedMotion,
  onActiveClipChange,
  onClick,
}: {
  asset: GameAssetConfig;
  focused: boolean;
  reducedMotion: boolean;
  onActiveClipChange?: (clipName: string) => void;
  onClick: () => void;
}) {
  const gltf = useGLTF(asset.assetUrl);
  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const { actions } = useAnimations(gltf.animations, rootRef);
  const [clipIndex, setClipIndex] = useState(0);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  const baseRotationY = asset.modelFacingOffset;

  const normalized = useMemo(() => {
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = size.y > 0.001 ? size.y : 1;
    const scale = asset.targetHeight / safeHeight;

    return {
      scale,
      offsetX: -center.x * scale,
      offsetY: -box.min.y * scale,
      offsetZ: -center.z * scale,
    };
  }, [gltf.scene, asset.targetHeight]);

  useEffect(() => {
    if (!focused || reducedMotion || asset.showcaseClips.length <= 1) {
      setClipIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setClipIndex((prev) => (prev + 1) % asset.showcaseClips.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [focused, reducedMotion, asset.showcaseClips.length]);

  useEffect(() => {
    const desiredName = focused ? asset.showcaseClips[clipIndex] ?? asset.idleClip : asset.idleClip;
    const nextAction =
      actions[desiredName] ??
      actions[asset.idleClip] ??
      Object.values(actions).find((a): a is THREE.AnimationAction => Boolean(a));

    if (!nextAction) return;

    if (focused && onActiveClipChange) {
      onActiveClipChange(desiredName);
    }

    const prevAction = activeActionRef.current;
    if (prevAction && prevAction !== nextAction) {
      nextAction.reset();
      nextAction.setEffectiveTimeScale(reducedMotion ? 0 : 1);
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      prevAction.crossFadeTo(nextAction, 0.35, false);
    } else {
      nextAction.reset();
      nextAction.setEffectiveTimeScale(reducedMotion ? 0 : 1);
      nextAction.fadeIn(0.25).play();
    }

    activeActionRef.current = nextAction;
  }, [
    actions,
    clipIndex,
    focused,
    asset.idleClip,
    asset.showcaseClips,
    reducedMotion,
    onActiveClipChange,
  ]);

  useFrame((state) => {
    if (!spinRef.current) return;
    if (reducedMotion) {
      spinRef.current.rotation.y = baseRotationY;
      return;
    }
    const sway = Math.sin(state.clock.elapsedTime * 0.65) * (focused ? 0.22 : 0.1);
    spinRef.current.rotation.y = baseRotationY + sway;
  });

  const ringScale = Math.max(0.55, asset.targetHeight / 1.9);

  return (
    <group
      position={[0, 0.08, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Subtle low-profile showcase footing ring scaled proportionally to character */}
      <group scale={[ringScale, 1, ringScale]}>
        <mesh position={[0, -0.04, 0]} receiveShadow>
          <cylinderGeometry args={[1.35, 1.5, 0.08, 32]} />
          <meshStandardMaterial color="#1F2933" roughness={0.65} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.18, 1.28, 48]} />
          <meshStandardMaterial
            color={asset.accentColor}
            emissive={asset.accentColor}
            emissiveIntensity={focused ? 1.1 : 0.35}
          />
        </mesh>
      </group>

      <group ref={spinRef} rotation={[0, baseRotationY, 0]}>
        <group
          ref={rootRef}
          position={[normalized.offsetX, normalized.offsetY, normalized.offsetZ]}
          scale={normalized.scale}
        >
          <primitive object={gltf.scene} />
        </group>
      </group>
    </group>
  );
}

/** Smooth continuous camera that physically flies across the shared 3D space between environments */
function SharedSpaceCameraRig({
  activeDestination,
  focusedAsset,
  reducedMotion,
}: {
  activeDestination: GalleryDestinationId;
  focusedAsset: GameAssetConfig | null;
  reducedMotion: boolean;
}) {
  const { camera, scene } = useThree();

  const curPosRef = useRef(WIDE_CAM_POS.clone());
  const curLookRef = useRef(WIDE_CAM_TARGET.clone());
  const tgtPosRef = useRef(WIDE_CAM_POS.clone());
  const tgtLookRef = useRef(WIDE_CAM_TARGET.clone());

  const curSkyRef = useRef(WIDE_SKY_COLOR.clone());
  const tgtSkyRef = useRef(WIDE_SKY_COLOR.clone());

  useEffect(() => {
    if (activeDestination === 'artist-gallery' || !focusedAsset) {
      tgtPosRef.current.copy(WIDE_CAM_POS);
      tgtLookRef.current.copy(WIDE_CAM_TARGET);
      tgtSkyRef.current.copy(WIDE_SKY_COLOR);
    } else {
      tgtPosRef.current.set(
        focusedAsset.worldX + focusedAsset.camOffset[0],
        focusedAsset.camOffset[1],
        focusedAsset.camOffset[2],
      );
      tgtLookRef.current.set(
        focusedAsset.worldX + focusedAsset.lookOffset[0],
        focusedAsset.lookOffset[1],
        focusedAsset.lookOffset[2],
      );
      tgtSkyRef.current.set(focusedAsset.skyColor);
    }

    if (reducedMotion) {
      curPosRef.current.copy(tgtPosRef.current);
      curLookRef.current.copy(tgtLookRef.current);
      curSkyRef.current.copy(tgtSkyRef.current);
      camera.position.copy(curPosRef.current);
      camera.lookAt(curLookRef.current);
      scene.background = curSkyRef.current.clone();
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(curSkyRef.current);
        scene.fog.near = activeDestination === 'artist-gallery' ? 120 : 24;
        scene.fog.far = activeDestination === 'artist-gallery' ? 250 : 88;
      }
    }
  }, [activeDestination, focusedAsset, camera, scene, reducedMotion]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(0.05, delta);

    const dist = curPosRef.current.distanceTo(tgtPosRef.current);
    const alpha = 1 - Math.exp(-3.8 * dt);
    const skyAlpha = 1 - Math.exp(-2.6 * dt);

    curPosRef.current.lerp(tgtPosRef.current, alpha);
    curLookRef.current.lerp(tgtLookRef.current, alpha);

    // Gentle low-altitude glide across adjacent worlds (never pulling up into empty void)
    const flightFactor = Math.min(1, dist / 24);
    const arcY = flightFactor * 1.8;
    const arcZ = flightFactor * 2.8;

    // Subtle living parallax once arrived inside an environment
    const settleFactor = 1 - flightFactor;
    const driftX = Math.sin(state.clock.elapsedTime * 0.35) * 0.4 * settleFactor;

    camera.position.set(
      curPosRef.current.x + driftX,
      curPosRef.current.y + arcY,
      curPosRef.current.z + arcZ,
    );
    camera.lookAt(curLookRef.current);

    curSkyRef.current.lerp(tgtSkyRef.current, skyAlpha);
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(curSkyRef.current);
    } else {
      scene.background = curSkyRef.current.clone();
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(curSkyRef.current);
      const tgtNear = activeDestination === 'artist-gallery' ? 120 : 24;
      const tgtFar = activeDestination === 'artist-gallery' ? 250 : 88;
      scene.fog.near += (tgtNear - scene.fog.near) * skyAlpha;
      scene.fog.far += (tgtFar - scene.fog.far) * skyAlpha;
    }
  });

  return null;
}

export function ArtistGallery({
  visible,
  activeDestination,
  onNavigate,
}: ArtistGalleryProps) {
  const reducedMotion = useReducedMotion();
  const isWide = activeDestination === 'artist-gallery';
  const isScrolling = activeDestination === 'scroll-assets';

  const [scrollStep, setScrollStep] = useState(0);
  const [activeClipName, setActiveClipName] = useState<string>('');

  // Continuous auto-scroll across all 3 environments in the shared 3D space
  useEffect(() => {
    if (!isScrolling || !visible) {
      setScrollStep(0);
      return;
    }

    const timer = window.setInterval(() => {
      setScrollStep((prev) => prev + 1);
    }, SCROLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isScrolling, visible]);

  const focusedAsset: GameAssetConfig | null = useMemo(() => {
    if (isWide) return null;
    if (isScrolling) {
      return ASSET_CONFIGS[scrollStep % ASSET_CONFIGS.length];
    }
    return ASSET_CONFIGS.find((a) => a.id === activeDestination) ?? null;
  }, [isWide, isScrolling, scrollStep, activeDestination]);

  return (
    <div
      className={`gallery-viewport ${visible ? '' : 'gallery-viewport--hidden'}`}
      aria-hidden={!visible}
      data-gallery-destination={activeDestination}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          fov: GALLERY_FOV,
          position: [WIDE_CAM_POS.x, WIDE_CAM_POS.y, WIDE_CAM_POS.z],
          near: 0.2,
          far: 260,
        }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={['#18222F']} />
        <fog attach="fog" args={['#18222F', 120, 250]} />

        {/* Continuous ground plane underneath all 3 zones so zero empty void is ever visible */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
          <planeGeometry args={[260, 180]} />
          <meshStandardMaterial color="#1B2126" roughness={0.92} />
        </mesh>

        {/* Balanced global lighting across the shared space */}
        <ambientLight intensity={0.85} color="#FFF8EE" />
        <hemisphereLight args={['#FFFDF8', '#475569', 0.65]} />
        <directionalLight
          position={[20, 40, 30]}
          intensity={1.35}
          color="#FFF7EA"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <SharedSpaceCameraRig
          activeDestination={activeDestination}
          focusedAsset={focusedAsset}
          reducedMotion={reducedMotion}
        />

        {/* All 3 imported 3D environments + animated assets in the same continuous space */}
        {ASSET_CONFIGS.map((asset) => {
          const isFocused = focusedAsset?.id === asset.id;
          return (
            <group
              key={asset.id}
              position={[asset.worldX, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onNavigate(asset.id, 'click');
              }}
            >
              {/* Per-zone key & fill lights */}
              <pointLight
                position={[0, 6.5, 4.5]}
                intensity={32}
                distance={28}
                color={asset.lightColor}
              />
              <pointLight
                position={[0, 4.5, -5.0]}
                intensity={18}
                distance={24}
                color={asset.accentColor}
              />

              {asset.id === 'wild-fox' && (
                <>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
                    <planeGeometry args={[48, 46]} />
                    <meshStandardMaterial color="#E6F0F6" roughness={0.88} />
                  </mesh>
                  <SnowyPineForestEnvironment reducedMotion={reducedMotion} />
                </>
              )}

              {asset.id === 'combat-trooper' && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2]} receiveShadow>
                  <planeGeometry args={[48, 46]} />
                  <meshStandardMaterial color="#1D1B1E" roughness={0.9} metalness={0.22} />
                </mesh>
              )}

              <Suspense fallback={null}>
                {asset.envUrl && (
                  <ImportedEnvironment
                    url={asset.envUrl}
                    targetSpan={asset.envTargetSpan}
                    yOffset={asset.envYOffset}
                    xOffset={asset.envXOffset}
                    zOffset={asset.envZOffset}
                    rotationY={asset.envRotationY}
                    hidePattern={asset.envHidePattern}
                    materialGrade={asset.envMaterialGrade}
                    reducedMotion={reducedMotion}
                  />
                )}
                <AnimatedGameAsset
                  asset={asset}
                  focused={isFocused}
                  reducedMotion={reducedMotion}
                  onActiveClipChange={isFocused ? setActiveClipName : undefined}
                  onClick={() => onNavigate(asset.id, 'click')}
                />
              </Suspense>
            </group>
          );
        })}
      </Canvas>

      {/* Pop-out Asset Description Card when focused on an asset */}
      {!isWide && focusedAsset ? (
        <aside
          key={focusedAsset.id}
          className="asset-popout-card"
          role="status"
          aria-live="polite"
          style={{ '--asset-accent': focusedAsset.accentColor } as React.CSSProperties}
        >
          <div className="asset-popout-card__pointer" aria-hidden="true" />
          <div className="asset-popout-card__header">
            <span className="asset-popout-card__eyebrow">{focusedAsset.environmentName}</span>
            {isScrolling && (
              <span className="asset-popout-card__live-badge">
                <span className="asset-popout-card__live-dot" aria-hidden="true" />
                Auto-Tour
              </span>
            )}
          </div>
          <h2 className="asset-popout-card__title">{focusedAsset.title}</h2>
          <div className="asset-popout-card__category">{focusedAsset.category}</div>
          <p className="asset-popout-card__desc">{focusedAsset.description}</p>
          <div className="asset-popout-card__specs">
            {activeClipName && (
              <span className="asset-popout-card__clip-pill">▶ {activeClipName}</span>
            )}
            {focusedAsset.specs.map((spec) => (
              <span key={spec} className="asset-popout-card__spec-pill">
                {spec}
              </span>
            ))}
          </div>
        </aside>
      ) : null}
    </div>
  );
}
