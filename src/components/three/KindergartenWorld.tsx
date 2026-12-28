import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getTextures } from '../../systems/TextureFactory';
import { CollisionSystem } from '../../systems/CollisionSystem';
import { AudioManager } from '../../systems/AudioManager';
import { useGameStore } from '../../store/useGameStore';
import { DoorObject } from './DoorObject';
import { InteractableProp } from './InteractableProp';
import { CharacterActor } from './Characters';
import { PipCompanion, MimiCompanion, TheGiantEnemy, HorrorDollCollection } from './DollsAndCreatures';

const WALL_H = 3.8;
const WALL_T = 0.28;

/** Reusable solid wall with automatic AABB collision registration */
function Wall({
  id,
  x,
  z,
  w,
  d,
  h = WALL_H,
  y = h / 2,
  map,
  color = '#ffffff',
  roughness = 0.86,
  metalness = 0.02,
  bumpMap,
  noCollider = false,
}: {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h?: number;
  y?: number;
  map?: THREE.Texture;
  color?: string;
  roughness?: number;
  metalness?: number;
  bumpMap?: THREE.Texture;
  noCollider?: boolean;
}) {
  useEffect(() => {
    if (noCollider) return;
    CollisionSystem.registerBox(`wall_${id}`, x, z, w, d, true);
    return () => CollisionSystem.unregister(`wall_${id}`);
  }, [id, x, z, w, d, noCollider]);

  return (
    <mesh position={[x, y, z]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        map={map}
        color={color}
        roughness={roughness}
        metalness={metalness}
        bumpMap={bumpMap}
        bumpScale={bumpMap ? 0.04 : 0}
      />
    </mesh>
  );
}

/** Instanced colorful ball pit inside Indoor Playground */
function BallPitBalls({ center }: { center: [number, number, number] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 140;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#E7C75B'),
      new THREE.Color('#7954A8'),
      new THREE.Color('#5799CB'),
      new THREE.Color('#78A96C'),
      new THREE.Color('#D99054'),
    ];
    for (let i = 0; i < count; i++) {
      const s = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s - Math.floor(s);
      const s2 = Math.sin(i * 78.233) * 24634.6345;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425) * 19283.123;
      const r3 = s3 - Math.floor(s3);
      const bx = (r1 - 0.5) * 2.05;
      const bz = (r2 - 0.5) * 2.05;
      const by = 0.14 + r3 * 0.28;
      const scale = 0.9 + (r1 * 0.22);
      dummy.position.set(center[0] + bx, center[1] + by, center[2] + bz);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, palette[i % palette.length]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [center]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow>
      <sphereGeometry args={[0.105, 10, 10]} />
      <meshStandardMaterial roughness={0.34} metalness={0.08} />
    </instancedMesh>
  );
}

/** Floating atmospheric dust motes */
function DustParticles() {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 240;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 26;
      arr[i * 3 + 1] = 0.4 + Math.random() * 3.1;
      arr[i * 3 + 2] = -11.5 + Math.random() * 22;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.008;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.08;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#EFCB9A"
        size={0.032}
        transparent
        opacity={0.32}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

/** Animated reception wall clock */
function ReceptionClock({ position }: { position: [number, number, number] }) {
  const minRef = useRef<THREE.Mesh>(null);
  const hrRef = useRef<THREE.Mesh>(null);
  const secRef = useRef<THREE.Mesh>(null);
  const textures = useMemo(() => getTextures(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (secRef.current) secRef.current.rotation.z = -Math.floor(t) * (Math.PI / 30);
    if (minRef.current) minRef.current.rotation.z = -0.7 - t * 0.008;
    if (hrRef.current) hrRef.current.rotation.z = -2.1;
  });

  return (
    <group position={position}>
      {/* Brass rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.06, 28]} />
        <meshStandardMaterial color="#30243D" roughness={0.5} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.033]}>
        <circleGeometry args={[0.38, 28]} />
        <meshStandardMaterial map={textures.clockDial} roughness={0.55} />
      </mesh>
      <mesh ref={hrRef} position={[0, 0, 0.042]}>
        <boxGeometry args={[0.024, 0.19, 0.01]} />
        <meshStandardMaterial color="#1d1822" />
      </mesh>
      <mesh ref={minRef} position={[0, 0, 0.046]}>
        <boxGeometry args={[0.018, 0.27, 0.01]} />
        <meshStandardMaterial color="#1d1822" />
      </mesh>
      <mesh ref={secRef} position={[0, 0, 0.05]}>
        <boxGeometry args={[0.008, 0.29, 0.008]} />
        <meshStandardMaterial color="#b34438" />
      </mesh>
    </group>
  );
}

/** Flickering cafeteria fluorescent tube */
function FlickerLight({
  position,
  color,
  baseIntensity,
  distance,
  enabled,
}: {
  position: [number, number, number];
  color: string;
  baseIntensity: number;
  distance: number;
  enabled: boolean;
}) {
  const lightRef = useRef<THREE.PointLight>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const flick =
      Math.sin(t * 17.3) > 0.96 || Math.sin(t * 41.7) > 0.985 ? 0.35 : 0.94 + Math.sin(t * 3.1) * 0.06;
    const intensity = enabled ? baseIntensity * flick : 0;
    if (lightRef.current) lightRef.current.intensity = intensity;
    if (bulbMatRef.current) bulbMatRef.current.emissiveIntensity = enabled ? 1.4 * flick : 0.05;
  });

  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[1.6, 0.06, 0.22]} />
        <meshStandardMaterial color="#353842" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.04, 0]}>
        <boxGeometry args={[1.48, 0.04, 0.14]} />
        <meshStandardMaterial
          ref={bulbMatRef}
          color={color}
          emissive={color}
          emissiveIntensity={1.4}
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, -0.25, 0]} color={color} intensity={baseIntensity} distance={distance} decay={2} />
    </group>
  );
}

/** Reusable small wooden wall switch */
function LightSwitch({ id, roomKey, position, rotationY = 0, label }: {
  id: string;
  roomKey: string;
  position: [number, number, number];
  rotationY?: number;
  label: string;
}) {
  const isOn = useGameStore((s) => s.roomLightsOn[roomKey] ?? true);
  const toggleRoomLight = useGameStore((s) => s.toggleRoomLight);

  return (
    <InteractableProp
      id={id}
      position={position}
      rotation={[0, rotationY, 0]}
      getPrompt={() => ({
        id,
        label: `${isOn ? 'Turn Off' : 'Turn On'} ${label}`,
        kind: 'switch',
      })}
      onInteract={() => toggleRoomLight(roomKey)}
    >
      <mesh castShadow>
        <boxGeometry args={[0.12, 0.18, 0.03]} />
        <meshStandardMaterial color="#d8cfb9" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.025]} rotation={[isOn ? -0.35 : 0.35, 0, 0]}>
        <boxGeometry args={[0.04, 0.07, 0.03]} />
        <meshStandardMaterial color={isOn ? '#78A96C' : '#6c626a'} roughness={0.4} />
      </mesh>
    </InteractableProp>
  );
}

/** Interactive Metal Hiding Locker where the player breaks line-of-sight from THE GIANT */
function HidingLocker({ id, position, rotationY = 0 }: { id: string; position: [number, number, number]; rotationY?: number }) {
  const isHiding = useGameStore((s) => s.isHiding && s.hidingSpotId === id);
  const toggleHiding = useGameStore((s) => s.toggleHiding);

  return (
    <InteractableProp
      id={id}
      position={position}
      rotation={[0, rotationY, 0]}
      getPrompt={() => ({
        id,
        label: isHiding ? 'Exit Locker' : 'Hide Inside Locker',
        sublabel: 'Safe from The Giant',
        kind: 'hide',
      })}
      onInteract={() => toggleHiding(isHiding ? null : id)}
    >
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 2.1, 0.56]} />
        <meshStandardMaterial color="#3c4452" metalness={0.62} roughness={0.44} />
      </mesh>
      {/* Louvered vent slats */}
      {[1.6, 1.5, 1.4].map((vy) => (
        <mesh key={vy} position={[0, vy, 0.29]}>
          <boxGeometry args={[0.42, 0.035, 0.02]} />
          <meshStandardMaterial color="#171920" />
        </mesh>
      ))}
      <mesh position={[0.24, 1.05, 0.3]}>
        <boxGeometry args={[0.04, 0.14, 0.04]} />
        <meshStandardMaterial color="#E7C75B" metalness={0.85} roughness={0.28} />
      </mesh>
    </InteractableProp>
  );
}

/** Stylized courtyard night tree (composite silhouette, no box walls floating) */
function CourtyardTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 3.0, 9]} />
        <meshStandardMaterial color="#31272a" roughness={0.92} />
      </mesh>
      <mesh position={[0, 3.5, 0]} castShadow>
        <coneGeometry args={[1.4, 2.4, 8]} />
        <meshStandardMaterial color="#212d28" roughness={0.9} />
      </mesh>
      <mesh position={[0, 4.7, 0]} castShadow>
        <coneGeometry args={[1.05, 2.0, 8]} />
        <meshStandardMaterial color="#28352e" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function KindergartenWorld() {
  const { scene, gl } = useThree();
  const textures = useMemo(() => getTextures(), []);

  const inventoryIds = useGameStore((s) => s.inventoryIds);
  const collectedDocs = useGameStore((s) => s.collectedDocumentIds);
  const completedInteractions = useGameStore((s) => s.completedInteractions);
  const roomLightsOn = useGameStore((s) => s.roomLightsOn);
  const addItem = useGameStore((s) => s.addItem);
  const collectDocument = useGameStore((s) => s.collectDocument);
  const openPuzzle = useGameStore((s) => s.openPuzzle);
  const pushNotification = useGameStore((s) => s.pushNotification);
  const setSubtitle = useGameStore((s) => s.setSubtitle);
  const markInteractionComplete = useGameStore((s) => s.markInteractionComplete);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);

  // Studio environment reflections (PMREM RoomEnvironment) — zero external files
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);

  // Register solid furniture colliders once
  useEffect(() => {
    // Reception desk & seating
    CollisionSystem.registerBox('furn_rec_desk', -0.9, 5.4, 3.2, 0.9, true);
    CollisionSystem.registerBox('furn_rec_side', -2.3, 4.3, 0.9, 1.8, true);
    CollisionSystem.registerBox('furn_rec_bench', 4.3, 5.6, 0.9, 2.6, true);
    CollisionSystem.registerBox('furn_rec_planter', -4.8, 8.6, 1.0, 1.0, true);

    // Classroom desks & shelves
    CollisionSystem.registerBox('furn_cls_shelf', -12.1, -7.8, 0.8, 3.4, true);
    CollisionSystem.registerBox('furn_cls_desk1', -10.0, -6.2, 1.1, 0.7, true);
    CollisionSystem.registerBox('furn_cls_desk2', -7.2, -6.2, 1.1, 0.7, true);
    CollisionSystem.registerBox('furn_cls_desk3', -10.0, -8.5, 1.1, 0.7, true);
    CollisionSystem.registerBox('furn_cls_desk4', -7.2, -8.5, 1.1, 0.7, true);

    // Playground structures
    CollisionSystem.registerBox('furn_pg_ballpit', -1.8, -9.8, 2.5, 2.5, true);
    CollisionSystem.registerBox('furn_pg_climb', 2.4, -9.6, 2.2, 2.0, true);

    // Cafeteria tables & counter
    CollisionSystem.registerBox('furn_caf_tbl1', 8.0, -6.2, 2.6, 1.0, true);
    CollisionSystem.registerBox('furn_caf_tbl2', 8.0, -8.6, 2.6, 1.0, true);
    CollisionSystem.registerBox('furn_caf_counter', 11.6, -7.8, 1.2, 5.8, true);

    // Sleeping room beds & lockers
    for (let i = 0; i < 4; i++) {
      CollisionSystem.registerBox(`furn_slp_bed_${i}`, -11.4, 2.1 + i * 1.85, 1.9, 0.9, true);
    }
    CollisionSystem.registerBox('furn_slp_lockers', -7.1, 5.2, 0.8, 4.4, true);

    // Director's Office desk & cabinets
    CollisionSystem.registerBox('furn_dir_desk', 9.6, 5.2, 2.3, 1.1, true);
    CollisionSystem.registerBox('furn_dir_shelf', 12.1, 3.6, 0.8, 3.2, true);
    CollisionSystem.registerBox('furn_dir_file', 7.1, 7.6, 1.4, 0.9, true);

    return () => {
      [
        'furn_rec_desk', 'furn_rec_side', 'furn_rec_bench', 'furn_rec_planter',
        'furn_cls_shelf', 'furn_cls_desk1', 'furn_cls_desk2', 'furn_cls_desk3', 'furn_cls_desk4',
        'furn_pg_ballpit', 'furn_pg_climb',
        'furn_caf_tbl1', 'furn_caf_tbl2', 'furn_caf_counter',
        'furn_slp_bed_0', 'furn_slp_bed_1', 'furn_slp_bed_2', 'furn_slp_bed_3', 'furn_slp_lockers',
        'furn_dir_desk', 'furn_dir_shelf', 'furn_dir_file',
      ].forEach((k) => CollisionSystem.unregister(k));
    };
  }, []);

  const shadowsOn = graphicsQuality !== 'low';
  const hasDirectorKey = inventoryIds.includes('key_director_office');
  const hasSunPin = inventoryIds.includes('collectible_sun_pin');
  const hasCassette = inventoryIds.includes('puzzle_cassette');
  const hasBattery1 = inventoryIds.includes('battery_cell_1');
  const hasBattery2 = inventoryIds.includes('battery_cell_2');
  const hasSpring = inventoryIds.includes('toy_part_spring');
  const drawerOpened = completedInteractions.includes('director_drawer_open');

  return (
    <group>
      {/* Background & Atmospheric Fog matching night indigo horizon */}
      <color attach="background" args={['#14151e']} />
      <fogExp2 attach="fog" args={['#14151e', 0.032]} />

      {/* Warm/Cool Global Fill */}
      <hemisphereLight args={['#5e6b8c', '#2b242c', 0.62]} />

      {/* Moonlit directional key for exterior & subtle shadow depth */}
      <directionalLight
        position={[14, 22, 24]}
        intensity={0.75}
        color="#c8d6f0"
        castShadow={shadowsOn}
        shadow-mapSize-width={graphicsQuality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={graphicsQuality === 'high' ? 2048 : 1024}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      <DustParticles />

      {/* ================================================================= */}
      {/* EXTERIOR COURTYARD (Featured in Intro Cinematic)                  */}
      {/* ================================================================= */}
      <group>
        {/* Ground extending far into horizon fog */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 16]} receiveShadow>
          <planeGeometry args={[120, 90]} />
          <meshStandardMaterial color="#1f2326" roughness={0.96} />
        </mesh>
        {/* Stone entrance walkway */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 17]} receiveShadow>
          <planeGeometry args={[4.4, 14]} />
          <meshStandardMaterial map={textures.concreteFloor} bumpMap={textures.concreteBump} bumpScale={0.03} roughness={0.88} />
        </mesh>

        {/* Exterior Facade Brick & Roof Overhang */}
        <mesh position={[0, 4.7, 10.18]} castShadow receiveShadow>
          <boxGeometry args={[27, 1.8, 0.45]} />
          <meshStandardMaterial map={textures.exteriorBrick} bumpMap={textures.exteriorBump} bumpScale={0.05} roughness={0.88} />
        </mesh>
        {/* Pitched Entry Canopy */}
        <mesh position={[0, 3.35, 11.4]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 0.22, 2.8]} />
          <meshStandardMaterial color="#30243D" roughness={0.68} />
        </mesh>
        {/* Porch Columns */}
        {[-2.5, 2.5].map((px) => (
          <mesh key={px} position={[px, 1.65, 12.5]} castShadow receiveShadow>
            <cylinderGeometry args={[0.16, 0.2, 3.3, 12]} />
            <meshStandardMaterial color="#d8cfb8" roughness={0.78} />
          </mesh>
        ))}

        {/* Exterior Kindergarten Entrance Sign */}
        <mesh position={[0, 4.35, 10.45]}>
          <boxGeometry args={[5.6, 1.38, 0.14]} />
          <meshStandardMaterial map={textures.signKindergarten} roughness={0.62} />
        </mesh>

        {/* Glowing warm sodium porch lamp */}
        <group position={[0, 3.16, 12.1]}>
          <mesh>
            <sphereGeometry args={[0.16, 14, 14]} />
            <meshStandardMaterial color="#fff0c8" emissive="#EFCB9A" emissiveIntensity={2.2} />
          </mesh>
          <pointLight color="#EFCB9A" intensity={5.2} distance={16} decay={2} />
        </group>

        {/* Exterior lamp post along walkway */}
        <group position={[-3.4, 0, 17.5]}>
          <mesh position={[0, 1.9, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.1, 3.8, 10]} />
            <meshStandardMaterial color="#25262e" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh position={[0, 3.9, 0]}>
            <sphereGeometry args={[0.2, 12, 12]} />
            <meshStandardMaterial color="#ffefc4" emissive="#E7C75B" emissiveIntensity={1.6} />
          </mesh>
          <pointLight position={[0, 3.7, 0]} color="#E7C75B" intensity={3.2} distance={11} decay={2} />
        </group>

        {/* Courtyard Trees framing the exterior */}
        <CourtyardTree position={[-8.5, 0, 14.5]} scale={1.15} />
        <CourtyardTree position={[9.2, 0, 15.2]} scale={1.05} />
        <CourtyardTree position={[-12.5, 0, 19.5]} scale={1.3} />
        <CourtyardTree position={[12.8, 0, 20.5]} scale={1.2} />
        <CourtyardTree position={[-6.8, 0, 22.8]} scale={0.95} />
        <CourtyardTree position={[6.5, 0, 23.4]} scale={1.0} />
      </group>

      {/* ================================================================= */}
      {/* FLOORS & CEILINGS (Connected Building Footprint)                  */}
      {/* ================================================================= */}
      {/* Reception Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5]} receiveShadow>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial map={textures.terrazzoFloor} roughness={0.48} metalness={0.08} />
      </mesh>
      {/* Central Corridor Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1.6]} receiveShadow>
        <planeGeometry args={[26, 3.2]} />
        <meshStandardMaterial map={textures.linoleumCorridor} roughness={0.52} metalness={0.06} />
      </mesh>
      {/* Classroom Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-8.5, 0, -7.6]} receiveShadow>
        <planeGeometry args={[9, 8.8]} />
        <meshStandardMaterial map={textures.woodFloor} roughness={0.62} />
      </mesh>
      {/* Playground Soft Foam Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, 0.01, -8.1]} receiveShadow>
        <planeGeometry args={[9, 9.8]} />
        <meshStandardMaterial map={textures.foamMat} roughness={0.92} />
      </mesh>
      {/* Cafeteria Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9, 0, -7.6]} receiveShadow>
        <planeGeometry args={[8, 8.8]} />
        <meshStandardMaterial map={textures.linoleumCafeteria} roughness={0.4} metalness={0.1} />
      </mesh>
      {/* Sleeping Room Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9.5, 0, 4.5]} receiveShadow>
        <planeGeometry args={[7, 9]} />
        <meshStandardMaterial map={textures.sleepCarpet} roughness={0.96} />
      </mesh>
      {/* Director Office Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9.5, 0, 4.5]} receiveShadow>
        <planeGeometry args={[7, 9]} />
        <meshStandardMaterial map={textures.carpetOffice} roughness={0.94} />
      </mesh>
      {/* Underground Foundation Floor (behind west steel door) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-17.5, 0, -1.6]} receiveShadow>
        <planeGeometry args={[9, 8]} />
        <meshStandardMaterial map={textures.concreteFloor} bumpMap={textures.concreteBump} bumpScale={0.05} roughness={0.85} />
      </mesh>

      {/* Building Ceiling (Acoustic Tile) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, WALL_H, -1.5]} receiveShadow>
        <planeGeometry args={[36, 25]} />
        <meshStandardMaterial map={textures.ceilingTile} roughness={0.92} />
      </mesh>

      {/* ================================================================= */}
      {/* ARCHITECTURAL WALLS (Watertight Connected Layout)                 */}
      {/* ================================================================= */}
      {/* Reception South Exterior Wall (split around front door opening X: -1.1..+1.1) */}
      <Wall id="rec_s_l" x={-3.55} z={10} w={4.9} d={WALL_T} map={textures.wallReception} />
      <Wall id="rec_s_r" x={3.55} z={10} w={4.9} d={WALL_T} map={textures.wallReception} />
      <Wall id="rec_s_top" x={0} z={10} w={2.2} d={WALL_T} h={1.3} y={3.15} map={textures.wallReception} noCollider />

      {/* Reception Side Walls */}
      <Wall id="rec_w" x={-6} z={5} w={WALL_T} d={10} map={textures.wallReception} />
      <Wall id="rec_e" x={6} z={5} w={WALL_T} d={10} map={textures.wallReception} />

      {/* Corridor South Wall (Z = 0) with doorways:
          Sleeping Room: X=-10.2..-8.8 | Reception: X=-0.85..+0.85 | Director Office: X=+8.8..+10.2 */}
      <Wall id="cor_s_1" x={-11.6} z={0} w={2.8} d={WALL_T} map={textures.wallCorridor} />
      <Wall id="cor_s_2" x={-4.825} z={0} w={7.95} d={WALL_T} map={textures.wallCorridor} />
      <Wall id="cor_s_3" x={4.825} z={0} w={7.95} d={WALL_T} map={textures.wallCorridor} />
      <Wall id="cor_s_4" x={11.6} z={0} w={2.8} d={WALL_T} map={textures.wallCorridor} />
      {/* Transoms over south doors */}
      <Wall id="cor_s_t1" x={-9.5} z={0} w={1.4} d={WALL_T} h={1.35} y={3.125} map={textures.wallCorridor} noCollider />
      <Wall id="cor_s_t2" x={0} z={0} w={1.7} d={WALL_T} h={1.35} y={3.125} map={textures.wallCorridor} noCollider />
      <Wall id="cor_s_t3" x={9.5} z={0} w={1.4} d={WALL_T} h={1.35} y={3.125} map={textures.wallCorridor} noCollider />

      {/* Corridor North Wall (Z = -3.2) with doorways:
          Classroom: X=-9.2..-7.8 | Playground: X=-0.35..+1.35 | Cafeteria: X=+8.3..+9.7 */}
      <Wall id="cor_n_1" x={-11.1} z={-3.2} w={3.8} d={WALL_T} map={textures.wallCorridor} />
      <Wall id="cor_n_2" x={-4.075} z={-3.2} w={7.45} d={WALL_T} map={textures.wallCorridor} />
      <Wall id="cor_n_3" x={4.825} z={-3.2} w={6.95} d={WALL_T} map={textures.wallCorridor} />
      <Wall id="cor_n_4" x={11.35} z={-3.2} w={3.3} d={WALL_T} map={textures.wallCorridor} />
      {/* Transoms over north doors */}
      <Wall id="cor_n_t1" x={-8.5} z={-3.2} w={1.4} d={WALL_T} h={1.35} y={3.125} map={textures.wallCorridor} noCollider />
      <Wall id="cor_n_t2" x={0.5} z={-3.2} w={1.7} d={WALL_T} h={1.35} y={3.125} map={textures.wallCorridor} noCollider />
      <Wall id="cor_n_t3" x={9.0} z={-3.2} w={1.4} d={WALL_T} h={1.35} y={3.125} map={textures.wallCorridor} noCollider />

      {/* Corridor East Wall */}
      <Wall id="cor_e" x={13} z={-1.6} w={WALL_T} d={3.4} map={textures.wallCorridor} />

      {/* Corridor West Wall (split around Underground Restricted Steel Door Z=-2.3..-0.9) */}
      <Wall id="cor_w_s" x={-13} z={-0.45} w={WALL_T} d={0.9} map={textures.concreteFloor} />
      <Wall id="cor_w_n" x={-13} z={-2.75} w={WALL_T} d={0.9} map={textures.concreteFloor} />
      <Wall id="cor_w_t" x={-13} z={-1.6} w={WALL_T} d={1.4} h={1.35} y={3.125} map={textures.concreteFloor} noCollider />

      {/* North Wing Outer & Dividing Walls */}
      <Wall id="cls_w" x={-13} z={-7.6} w={WALL_T} d={8.8} map={textures.wallClassroom} />
      <Wall id="cls_n" x={-8.5} z={-12} w={9} d={WALL_T} map={textures.wallClassroom} />
      <Wall id="cls_pg_div" x={-4} z={-8.1} w={WALL_T} d={9.8} map={textures.wallPlayground} />
      <Wall id="pg_n" x={0.5} z={-13} w={9} d={WALL_T} map={textures.wallPlayground} />
      <Wall id="pg_caf_div" x={5} z={-8.1} w={WALL_T} d={9.8} map={textures.wallCafeteria} />
      <Wall id="caf_n" x={9} z={-12} w={8} d={WALL_T} map={textures.wallCafeteria} />
      <Wall id="caf_e" x={13} z={-7.6} w={WALL_T} d={8.8} map={textures.wallCafeteria} />

      {/* South Wing Outer Walls */}
      <Wall id="slp_w" x={-13} z={4.5} w={WALL_T} d={9} map={textures.wallSleeping} />
      <Wall id="slp_s" x={-9.5} z={9} w={7} d={WALL_T} map={textures.wallSleeping} />
      <Wall id="dir_e" x={13} z={4.5} w={WALL_T} d={9} map={textures.wallOffice} />
      <Wall id="dir_s" x={9.5} z={9} w={7} d={WALL_T} map={textures.wallOffice} />

      {/* Underground Facility Enclosure Walls (behind west door) */}
      <Wall id="ug_w" x={-21.5} z={-1.6} w={WALL_T} d={8} map={textures.concreteFloor} bumpMap={textures.concreteBump} />
      <Wall id="ug_n" x={-17.25} z={-5.4} w={8.5} d={WALL_T} map={textures.concreteFloor} bumpMap={textures.concreteBump} />
      <Wall id="ug_s" x={-17.25} z={2.2} w={8.5} d={WALL_T} map={textures.concreteFloor} bumpMap={textures.concreteBump} />

      {/* ================================================================= */}
      {/* FUNCTIONING DOORS (Open/Close/Locked/Keys + Dynamic Colliders)    */}
      {/* ================================================================= */}
      <DoorObject
        id="door_entrance"
        label="Main Entrance Doors"
        position={[0, 0, 10]}
        width={2.1}
        hasGlassWindow
        color="#3f2f3d"
        permanentlyLockedMessage="The entrance is bolted shut from the outside. Look around inside."
      />
      <DoorObject
        id="door_reception_corridor"
        label="Central Corridor Door"
        position={[0, 0, 0]}
        width={1.68}
        hasGlassWindow
        color="#5e4332"
        swingDirection={-1}
      />
      <DoorObject
        id="door_classroom"
        label="Classroom Door"
        position={[-8.5, 0, -3.2]}
        width={1.38}
        hasGlassWindow
        color="#5e7a56"
        swingDirection={-1}
      />
      <DoorObject
        id="door_playground"
        label="Playground Door"
        position={[0.5, 0, -3.2]}
        width={1.68}
        hasGlassWindow
        color="#4e79a0"
        swingDirection={1}
      />
      <DoorObject
        id="door_cafeteria"
        label="Cafeteria Door"
        position={[9.0, 0, -3.2]}
        width={1.38}
        hasGlassWindow
        color="#586c70"
        swingDirection={-1}
      />
      <DoorObject
        id="door_sleeping"
        label="Sleeping Room Door"
        position={[-9.5, 0, 0]}
        width={1.38}
        color="#543f6b"
        swingDirection={1}
      />
      <DoorObject
        id="door_director"
        label="Director's Office Door"
        position={[9.5, 0, 0]}
        width={1.38}
        color="#4a3126"
        requiredKeyId="key_director_office"
        requiredKeyName="Director Office Key"
        swingDirection={1}
      />
      <DoorObject
        id="door_underground"
        label="Underground Facility Door"
        position={[-13, 0, -1.6]}
        rotationY={Math.PI / 2}
        width={1.38}
        isMetalRestricted
        requiredKeyId="access_card_underground"
        requiredKeyName="Underground Access Card"
        swingDirection={-1}
      />

      {/* ================================================================= */}
      {/* ROOM 1: MAIN RECEPTION                                            */}
      {/* ================================================================= */}
      <group>
        {roomLightsOn.reception !== false && (
          <pointLight position={[0, 3.25, 5.2]} color="#EFCB9A" intensity={5.4} distance={15} decay={2} />
        )}
        <pointLight position={[2.2, 2.2, 1.5]} color="#9774c4" intensity={1.1} distance={6} decay={2} />

        {/* Reception Sign & Animated Wall Clock */}
        <mesh position={[0, 3.05, 0.22]}>
          <boxGeometry args={[3.4, 0.8, 0.08]} />
          <meshStandardMaterial map={textures.signKindergarten} roughness={0.6} />
        </mesh>
        <ReceptionClock position={[-3.3, 2.55, 0.2]} />

        {/* Notice Board on East Reception Wall */}
        <mesh position={[5.82, 1.85, 3.2]} rotation={[0, -Math.PI / 2, 0]}>
          <boxGeometry args={[2.1, 1.32, 0.06]} />
          <meshStandardMaterial map={textures.noticeBoard} roughness={0.9} />
        </mesh>

        {/* Children's drawings gallery on West Wall */}
        {textures.drawings.map((tex, idx) => (
          <mesh
            key={idx}
            position={[-5.82, 1.8 + (idx % 2) * 0.14, 2.2 + idx * 1.45]}
            rotation={[0, Math.PI / 2, (idx % 2 === 0 ? 1 : -1) * 0.04]}
          >
            <planeGeometry args={[0.72, 0.9]} />
            <meshStandardMaterial map={tex} roughness={0.92} />
          </mesh>
        ))}

        {/* Reception L-Shaped Desk */}
        <mesh position={[-0.9, 0.54, 5.4]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 1.08, 0.88]} />
          <meshStandardMaterial map={textures.woodDark} roughness={0.62} />
        </mesh>
        <mesh position={[-0.9, 1.1, 5.4]} castShadow receiveShadow>
          <boxGeometry args={[3.35, 0.06, 1.02]} />
          <meshStandardMaterial color="#3c2a22" roughness={0.44} />
        </mesh>
        <mesh position={[-2.3, 0.54, 4.3]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 1.08, 1.8]} />
          <meshStandardMaterial map={textures.woodDark} roughness={0.62} />
        </mesh>

        {/* Old CRT Reception Computer (Interactive) */}
        <InteractableProp
          id="comp_reception"
          position={[-0.1, 1.13, 5.4]}
          onInteract={() => {
            AudioManager.playSwitchClick();
            setSubtitle('Terminal locked. Last login: October 14, 1998 — 17:04.', 4200);
          }}
          getPrompt={() => ({ id: 'comp_reception', label: 'Inspect Reception Terminal', kind: 'computer' })}
        >
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.5, 0.46, 0.44]} />
            <meshStandardMaterial color="#a8a095" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.26, 0.226]}>
            <planeGeometry args={[0.4, 0.3]} />
            <meshStandardMaterial color="#182b27" emissive="#4d9986" emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0, 0.02, 0.34]} castShadow>
            <boxGeometry args={[0.46, 0.03, 0.16]} />
            <meshStandardMaterial color="#968e82" roughness={0.65} />
          </mesh>
        </InteractableProp>

        {/* Reception Desk Lamp */}
        <group position={[-1.75, 1.13, 5.2]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.04, 14]} />
            <meshStandardMaterial color="#b38d46" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.44, 10]} />
            <meshStandardMaterial color="#b38d46" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <coneGeometry args={[0.18, 0.2, 16]} />
            <meshStandardMaterial color="#E7C75B" emissive="#EFCB9A" emissiveIntensity={0.9} roughness={0.45} />
          </mesh>
        </group>

        {/* Interactive Visitor Sign-In Logbook */}
        <InteractableProp
          id="doc_reception_log"
          position={[-0.95, 1.15, 5.65]}
          rotation={[0, 0.18, 0]}
          getPrompt={() => ({
            id: 'doc_reception_log',
            label: 'Read Visitor Sign-In Log',
            kind: 'document',
          })}
          onInteract={() => collectDocument('doc_reception_log', true)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.035, 0.28]} />
            <meshStandardMaterial color="#e8dec5" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.34, 0.01, 0.22]} />
            <meshStandardMaterial color="#c9be9e" roughness={0.9} />
          </mesh>
        </InteractableProp>

        {/* Interactive Director Office Brass Key */}
        <InteractableProp
          id="pickup_director_key"
          position={[-2.32, 1.15, 3.85]}
          rotation={[0, -0.4, 0]}
          visible={!hasDirectorKey}
          floatHighlight
          getPrompt={() => ({
            id: 'pickup_director_key',
            label: 'Pick Up Director Office Key',
            sublabel: 'Brass key with purple ribbon',
            kind: 'pickup',
          })}
          onInteract={() => addItem('key_director_office', 'Director Office Key')}
        >
          <mesh castShadow>
            <torusGeometry args={[0.055, 0.016, 10, 18]} />
            <meshStandardMaterial color="#e0b84b" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.16, 10]} />
            <meshStandardMaterial color="#e0b84b" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0.15, -0.025, 0]}>
            <boxGeometry args={[0.045, 0.04, 0.018]} />
            <meshStandardMaterial color="#e0b84b" metalness={0.9} roughness={0.22} />
          </mesh>
          {/* Faded purple ribbon tag */}
          <mesh position={[-0.08, 0.01, 0.03]}>
            <boxGeometry args={[0.09, 0.01, 0.035]} />
            <meshStandardMaterial color="#7954A8" roughness={0.85} />
          </mesh>
        </InteractableProp>

        {/* Waiting Bench & Colorful Wooden Blocks */}
        <mesh position={[4.3, 0.42, 5.6]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.1, 2.5]} />
          <meshStandardMaterial color="#7954A8" roughness={0.78} />
        </mesh>
        {[4.6, 6.6].map((bz) => (
          <mesh key={bz} position={[4.3, 0.2, bz]} castShadow>
            <boxGeometry args={[0.68, 0.4, 0.12]} />
            <meshStandardMaterial color="#3c2f44" roughness={0.7} />
          </mesh>
        ))}

        {/* Small potted indoor plant near desk */}
        <group position={[-4.8, 0, 8.6]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.24, 0.6, 14]} />
            <meshStandardMaterial color="#b06b42" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.9, 0]} castShadow>
            <coneGeometry args={[0.42, 0.95, 7]} />
            <meshStandardMaterial color="#4e7845" roughness={0.88} />
          </mesh>
        </group>

        {/* Colorful toy blocks near front corner */}
        <InteractableProp
          id="toy_blocks_rec"
          position={[2.8, 0.14, 7.2]}
          getPrompt={() => ({ id: 'toy_blocks_rec', label: 'Inspect Toy Blocks', kind: 'toy' })}
          onInteract={() => {
            AudioManager.playUiClick();
            setSubtitle('The wooden blocks spell out: "SUNNY · BUNNY · ELLO".', 3800);
          }}
        >
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.26, 0.26, 0.26]} />
            <meshStandardMaterial color="#E7C75B" roughness={0.7} />
          </mesh>
          <mesh position={[0.29, 0, 0.1]} rotation={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.24, 0.24, 0.24]} />
            <meshStandardMaterial color="#5799CB" roughness={0.7} />
          </mesh>
          <mesh position={[0.12, 0.25, 0.04]} rotation={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.22, 0.22, 0.22]} />
            <meshStandardMaterial color="#D99054" roughness={0.7} />
          </mesh>
        </InteractableProp>

        {/* Light Switch near Corridor Door */}
        <LightSwitch id="sw_reception" roomKey="reception" position={[1.35, 1.38, 0.18]} label="Reception Light" />

        {/* Spare Flashlight Battery in Reception */}
        <InteractableProp
          id="pickup_bat_1"
          position={[4.3, 0.56, 4.9]}
          visible={!hasBattery1}
          floatHighlight
          getPrompt={() => ({ id: 'pickup_bat_1', label: 'Pick Up Spare Battery Cell', sublabel: '+45% flashlight charge', kind: 'pickup' })}
          onInteract={() => addItem('battery_cell_1', 'Spare Battery Cell')}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.16, 12]} />
            <meshStandardMaterial color="#E7C75B" metalness={0.65} roughness={0.3} />
          </mesh>
        </InteractableProp>

        {/* Tape Transcript: The Last Day */}
        <InteractableProp
          id="doc_last_day_tape"
          position={[4.3, 0.52, 6.2]}
          getPrompt={() => ({ id: 'doc_last_day_tape', label: 'Play Last Day Recording', kind: 'document' })}
          onInteract={() => collectDocument('recording_last_day', true)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.26, 0.06, 0.18]} />
            <meshStandardMaterial color="#30243D" roughness={0.5} />
          </mesh>
        </InteractableProp>

        {/* CCTV Investigation Puzzle Monitor */}
        <InteractableProp
          id="puzzle_cctv_node"
          position={[2.1, 1.48, 0.24]}
          getPrompt={() => ({ id: 'puzzle_cctv_node', label: 'Inspect CCTV Security Feeds', sublabel: 'Puzzle: Spot anomaly code', kind: 'puzzle' })}
          onInteract={() => openPuzzle('cctv_investigation')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.56, 0.42, 0.1]} />
            <meshStandardMaterial color="#2a2d36" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.056]}>
            <planeGeometry args={[0.46, 0.32]} />
            <meshStandardMaterial color="#182b27" emissive="#5799CB" emissiveIntensity={0.85} />
          </mesh>
        </InteractableProp>

        {/* Clock Timing Puzzle Trigger under the Reception Clock */}
        <InteractableProp
          id="puzzle_clock_node"
          position={[-3.3, 1.65, 0.22]}
          getPrompt={() => ({ id: 'puzzle_clock_node', label: 'Adjust Reception Clock', sublabel: 'Puzzle: Set Nap Time (13:30)', kind: 'puzzle' })}
          onInteract={() => openPuzzle('clock_timing')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.28, 0.08]} />
            <meshStandardMaterial color="#E7C75B" roughness={0.45} metalness={0.55} />
          </mesh>
        </InteractableProp>

        {/* Final Decision Console near Entrance Doors (Triggers Ending A / B / C!) */}
        <InteractableProp
          id="puzzle_final_node"
          position={[2.0, 1.25, 9.6]}
          rotation={[0, Math.PI, 0]}
          getPrompt={() => ({ id: 'puzzle_final_node', label: 'Main Entrance Decision Console', sublabel: 'Choose Ending (Escape / Truth / Secret)', kind: 'puzzle' })}
          onInteract={() => openPuzzle('final_decision')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.62, 0.85, 0.36]} />
            <meshStandardMaterial color="#30243D" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.22, 0.19]}>
            <planeGeometry args={[0.44, 0.26]} />
            <meshStandardMaterial color="#1f1a29" emissive="#E7C75B" emissiveIntensity={1.1} />
          </mesh>
        </InteractableProp>

        {/* Music Box Puzzle Station in Reception */}
        <InteractableProp
          id="puzzle_musicbox_node"
          position={[-1.4, 1.15, 5.1]}
          getPrompt={() => ({ id: 'puzzle_musicbox_node', label: 'Open Vintage Music Box', sublabel: 'Puzzle: Match lullaby melody', kind: 'puzzle' })}
          onInteract={() => openPuzzle('music_box')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.2, 0.24]} />
            <meshStandardMaterial color="#7954A8" roughness={0.48} />
          </mesh>
          <mesh position={[0.17, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.08, 8]} />
            <meshStandardMaterial color="#e0b84b" metalness={0.85} roughness={0.25} />
          </mesh>
        </InteractableProp>

        {/* Ceiling Security Camera Prop */}
        <group position={[5.3, 3.35, 8.9]} rotation={[0.4, -2.35, 0]}>
          <mesh>
            <boxGeometry args={[0.18, 0.14, 0.34]} />
            <meshStandardMaterial color="#2a2b34" metalness={0.5} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.18]}>
            <cylinderGeometry args={[0.04, 0.04, 0.04, 12]} />
            <meshStandardMaterial color="#101218" roughness={0.15} metalness={0.8} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* CENTRAL CORRIDOR                                                  */}
      {/* ================================================================= */}
      <group>
        <FlickerLight
          position={[-5.2, WALL_H - 0.04, -1.6]}
          color="#e5d5bc"
          baseIntensity={3.4}
          distance={12}
          enabled={roomLightsOn.corridor !== false}
        />
        <FlickerLight
          position={[5.2, WALL_H - 0.04, -1.6]}
          color="#d5dce8"
          baseIntensity={3.4}
          distance={12}
          enabled={roomLightsOn.corridor !== false}
        />
        {/* Restricted Door Sign & Amber Beacon */}
        <mesh position={[-12.82, 2.86, -1.6]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.65, 0.82]} />
          <meshStandardMaterial map={textures.signRestricted} roughness={0.55} />
        </mesh>
        <pointLight position={[-12.1, 2.6, -1.6]} color="#D99054" intensity={1.8} distance={5.5} decay={2} />

        {/* Underground Access Breaker Panel beside West Door */}
        <InteractableProp
          id="puzzle_ug_access"
          position={[-12.78, 1.38, -0.4]}
          rotation={[0, Math.PI / 2, 0]}
          getPrompt={() => ({ id: 'puzzle_ug_access', label: 'Underground Access Breakers', sublabel: 'Puzzle: Unseal west steel door', kind: 'puzzle' })}
          onInteract={() => openPuzzle('underground_access')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.56, 0.14]} />
            <meshStandardMaterial color="#2f333e" metalness={0.7} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.1, 0.08]}>
            <planeGeometry args={[0.24, 0.18]} />
            <meshStandardMaterial color="#1a1c22" emissive="#D99054" emissiveIntensity={1.1} />
          </mesh>
        </InteractableProp>

        {/* Corridor Hiding Lockers */}
        <HidingLocker id="locker_corridor_w" position={[-5.4, 0, -0.4]} rotationY={Math.PI} />
        <HidingLocker id="locker_corridor_e" position={[5.6, 0, -0.4]} rotationY={Math.PI} />

        {/* Corridor wall light switch */}
        <LightSwitch id="sw_corridor" roomKey="corridor" position={[-1.4, 1.38, -0.18]} rotationY={Math.PI} label="Corridor Lights" />
      </group>

      {/* ================================================================= */}
      {/* ROOM 2: CHILDREN'S CLASSROOM (with SUNNY + PIP!)                  */}
      {/* ================================================================= */}
      <group>
        {roomLightsOn.classroom !== false && (
          <pointLight position={[-8.5, 3.2, -7.8]} color="#d8e3cf" intensity={5.2} distance={14} decay={2} />
        )}
        <pointLight position={[-11.6, 2.2, -9.8]} color="#E7C75B" intensity={1.4} distance={6} decay={2} />

        {/* Chalkboard on North Classroom Wall */}
        <mesh position={[-8.5, 1.85, -11.82]}>
          <boxGeometry args={[4.4, 1.9, 0.08]} />
          <meshStandardMaterial map={textures.chalkboard} roughness={0.92} />
        </mesh>
        <mesh position={[-8.5, 3.12, -11.82]}>
          <planeGeometry args={[4.6, 0.52]} />
          <meshStandardMaterial map={textures.alphabetBanner} roughness={0.85} />
        </mesh>

        {/* 4 Small Children's Desks & Colorful Chairs */}
        {[
          { x: -10.0, z: -6.2, c: '#E7C75B' },
          { x: -7.2, z: -6.2, c: '#5799CB' },
          { x: -10.0, z: -8.5, c: '#78A96C' },
          { x: -7.2, z: -8.5, c: '#D99054' },
        ].map((d, i) => (
          <group key={i} position={[d.x, 0, d.z]}>
            <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.05, 0.06, 0.65]} />
              <meshStandardMaterial color="#b0885c" roughness={0.68} />
            </mesh>
            {[[-0.45, -0.26], [0.45, -0.26], [-0.45, 0.26], [0.45, 0.26]].map(([lx, lz], j) => (
              <mesh key={j} position={[lx, 0.25, lz]} castShadow>
                <cylinderGeometry args={[0.025, 0.025, 0.5, 8]} />
                <meshStandardMaterial color="#42464f" metalness={0.6} roughness={0.45} />
              </mesh>
            ))}
            <mesh position={[0, 0.32, 0.52]} castShadow>
              <boxGeometry args={[0.42, 0.05, 0.38]} />
              <meshStandardMaterial color={d.c} roughness={0.58} />
            </mesh>
            <mesh position={[0, 0.54, 0.69]} castShadow>
              <boxGeometry args={[0.42, 0.42, 0.04]} />
              <meshStandardMaterial color={d.c} roughness={0.58} />
            </mesh>
          </group>
        ))}

        {/* Toy Shelf against West Wall */}
        <mesh position={[-12.1, 0.85, -7.8]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 1.7, 3.2]} />
          <meshStandardMaterial map={textures.woodDark} roughness={0.75} />
        </mesh>

        {/* Classroom Color Sequence Puzzle Panel */}
        <InteractableProp
          id="puzzle_color_node"
          position={[-12.82, 1.48, -10.4]}
          rotation={[0, Math.PI / 2, 0]}
          getPrompt={() => ({ id: 'puzzle_color_node', label: 'Classroom Color Lock', sublabel: 'Puzzle: Tap color sequence', kind: 'puzzle' })}
          onInteract={() => openPuzzle('color_sequence')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.7, 0.34, 0.08]} />
            <meshStandardMaterial color="#30243D" roughness={0.5} />
          </mesh>
          {['#E7C75B', '#7954A8', '#5799CB', '#78A96C'].map((c, idx) => (
            <mesh key={c} position={[-0.225 + idx * 0.15, 0, 0.05]}>
              <boxGeometry args={[0.11, 0.16, 0.03]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.4} />
            </mesh>
          ))}
        </InteractableProp>

        {/* Drawing Symbol Puzzle Easel */}
        <InteractableProp
          id="puzzle_symbol_node"
          position={[-4.55, 1.35, -7.4]}
          rotation={[0, -Math.PI / 2, 0]}
          getPrompt={() => ({ id: 'puzzle_symbol_node', label: 'Drawing Symbol Board', sublabel: 'Puzzle: Match mascot clues', kind: 'puzzle' })}
          onInteract={() => openPuzzle('drawing_symbol')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.68, 0.56, 0.08]} />
            <meshStandardMaterial color="#e8dec5" roughness={0.86} />
          </mesh>
        </InteractableProp>

        {/* Interactive Teacher's Note */}
        <InteractableProp
          id="doc_classroom_note"
          position={[-7.2, 0.58, -6.2]}
          rotation={[0, -0.22, 0]}
          getPrompt={() => ({ id: 'doc_classroom_note', label: "Read Teacher's Attendance Note", kind: 'document' })}
          onInteract={() => collectDocument('doc_classroom_note', true)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.02, 0.22]} />
            <meshStandardMaterial color="#7ea8cf" roughness={0.86} />
          </mesh>
        </InteractableProp>

        {/* Collectible Sunflower Mascot Pin */}
        <InteractableProp
          id="pickup_sun_pin"
          position={[-11.72, 1.74, -7.0]}
          visible={!hasSunPin}
          floatHighlight
          getPrompt={() => ({ id: 'pickup_sun_pin', label: 'Collect Sunflower Mascot Pin', kind: 'pickup' })}
          onInteract={() => addItem('collectible_sun_pin', 'Sunflower Mascot Pin')}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 12]} />
            <meshStandardMaterial color="#E7C75B" metalness={0.85} roughness={0.25} />
          </mesh>
        </InteractableProp>

        <CharacterActor
          id="sunny"
          position={[-5.4, 0, -10.5]}
          rotationY={-0.38}
          expression={collectedDocs.includes('doc_classroom_note') ? 'suspicious' : 'happy'}
          lookAtPlayer
        />

        <LightSwitch id="sw_classroom" roomKey="classroom" position={[-7.4, 1.38, -3.38]} label="Classroom Light" />
      </group>

      {/* ================================================================= */}
      {/* ROOM 3: INDOOR PLAYGROUND (with Ball Pit, BUNNY & Carousel Puzzle)*/}
      {/* ================================================================= */}
      <group>
        {roomLightsOn.playground !== false && (
          <pointLight position={[0.5, 3.3, -8.2]} color="#dfd3f0" intensity={5.4} distance={15} decay={2} />
        )}
        <pointLight position={[2.4, 2.2, -10.5]} color="#D99054" intensity={1.8} distance={7} decay={2} />

        {/* Ball Pit Foam Walls */}
        {[
          { x: -1.8, z: -8.6, w: 2.5, d: 0.22 },
          { x: -1.8, z: -11.0, w: 2.5, d: 0.22 },
          { x: -3.0, z: -9.8, w: 0.22, d: 2.5 },
          { x: -0.6, z: -9.8, w: 0.22, d: 2.5 },
        ].map((bw, idx) => (
          <mesh key={idx} position={[bw.x, 0.28, bw.z]} castShadow receiveShadow>
            <boxGeometry args={[bw.w, 0.56, bw.d]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#7954A8' : '#5799CB'} roughness={0.68} />
          </mesh>
        ))}
        <BallPitBalls center={[-1.8, 0, -9.8]} />

        {/* Missing Toy Parts Carousel Puzzle Pedestal */}
        <InteractableProp
          id="puzzle_toy_parts"
          position={[-2.9, 0.55, -6.2]}
          getPrompt={() => ({ id: 'puzzle_toy_parts', label: 'Carousel Mechanism Box', sublabel: 'Puzzle: Insert 3 missing toy parts', kind: 'puzzle' })}
          onInteract={() => openPuzzle('missing_toy_parts')}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.35, 0.4, 1.05, 16]} />
            <meshStandardMaterial color="#D99054" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.1, 12]} />
            <meshStandardMaterial color="#E7C75B" metalness={0.8} roughness={0.28} />
          </mesh>
        </InteractableProp>

        {/* Heavy Backup Battery Pack in Playground */}
        <InteractableProp
          id="pickup_bat_2"
          position={[3.8, 0.2, -11.2]}
          visible={!hasBattery2}
          floatHighlight
          getPrompt={() => ({ id: 'pickup_bat_2', label: 'Pick Up Heavy Battery Pack', sublabel: '+50% flashlight charge', kind: 'pickup' })}
          onInteract={() => addItem('battery_cell_2', 'Heavy Battery Pack')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.24, 0.14]} />
            <meshStandardMaterial color="#78A96C" metalness={0.5} roughness={0.35} />
          </mesh>
        </InteractableProp>

        {/* Climbing Structure & Slide */}
        <group position={[2.4, 0, -9.6]}>
          <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.14, 1.7]} />
            <meshStandardMaterial color="#E7C75B" roughness={0.6} />
          </mesh>
          {[[-0.85, -0.75], [0.85, -0.75], [-0.85, 0.75], [0.85, 0.75]].map(([px, pz], idx) => (
            <mesh key={idx} position={[px, 1.1, pz]} castShadow>
              <cylinderGeometry args={[0.065, 0.065, 2.2, 10]} />
              <meshStandardMaterial color="#D99054" roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, 2.35, 0]} castShadow>
            <coneGeometry args={[1.6, 0.85, 4]} />
            <meshStandardMaterial color="#7954A8" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.72, 1.5]} rotation={[0.58, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.08, 1.85]} />
            <meshStandardMaterial color="#78A96C" roughness={0.35} />
          </mesh>
        </group>

        {/* Colorful Play Tunnel */}
        <mesh position={[0.4, 0.48, -6.2]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.48, 1.9, 18, 1, true]} />
          <meshStandardMaterial color="#D99054" roughness={0.62} side={THREE.DoubleSide} />
        </mesh>

        <CharacterActor id="bunny" position={[0.6, 0, -11.4]} rotationY={0.12} expression="curious" lookAtPlayer />
        <HidingLocker id="locker_playground" position={[-3.5, 0, -4.4]} rotationY={Math.PI / 2} />
        <LightSwitch id="sw_playground" roomKey="playground" position={[1.8, 1.38, -3.38]} label="Playground Light" />
      </group>

      {/* ================================================================= */}
      {/* ROOM 4: CAFETERIA (with Cold Flicker, ELLO & Toy Spring)          */}
      {/* ================================================================= */}
      <group>
        <FlickerLight
          position={[9.0, WALL_H - 0.04, -7.6]}
          color="#c9e0e8"
          baseIntensity={5.0}
          distance={14}
          enabled={roomLightsOn.cafeteria !== false}
        />

        {[-6.2, -8.6].map((tz, i) => (
          <group key={i} position={[8.0, 0, tz]}>
            <mesh position={[0, 0.64, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.5, 0.06, 0.92]} />
              <meshStandardMaterial color="#c8cfd1" roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.34, 0.72]} castShadow>
              <boxGeometry args={[2.3, 0.05, 0.28]} />
              <meshStandardMaterial color="#5799CB" roughness={0.58} />
            </mesh>
            <mesh position={[0, 0.34, -0.72]} castShadow>
              <boxGeometry args={[2.3, 0.05, 0.28]} />
              <meshStandardMaterial color="#78A96C" roughness={0.58} />
            </mesh>
            <mesh position={[-0.6, 0.69, 0.1]}>
              <cylinderGeometry args={[0.14, 0.12, 0.02, 16]} />
              <meshStandardMaterial color="#ece8df" roughness={0.3} />
            </mesh>
            <mesh position={[0.45, 0.72, -0.15]}>
              <cylinderGeometry args={[0.05, 0.04, 0.12, 12]} />
              <meshStandardMaterial color="#E7C75B" roughness={0.38} />
            </mesh>
          </group>
        ))}

        <mesh position={[11.6, 0.48, -7.8]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.96, 5.6]} />
          <meshStandardMaterial color="#8c969c" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[11.7, 1.05, -10.8]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 2.1, 1.1]} />
          <meshStandardMaterial color="#cfd5d9" metalness={0.45} roughness={0.32} />
        </mesh>

        {/* Toy Part 2: Coiled Toy Spring */}
        <InteractableProp
          id="pickup_spring"
          position={[8.8, 0.74, -8.6]}
          visible={!hasSpring}
          floatHighlight
          getPrompt={() => ({ id: 'pickup_spring', label: 'Pick Up Coiled Toy Spring', sublabel: 'Toy Part 2 of 3', kind: 'pickup' })}
          onInteract={() => addItem('toy_part_spring', 'Coiled Toy Spring')}
        >
          <mesh>
            <torusKnotGeometry args={[0.07, 0.02, 24, 6]} />
            <meshStandardMaterial color="#D99054" metalness={0.8} roughness={0.28} />
          </mesh>
        </InteractableProp>

        <InteractableProp
          id="pickup_cassette"
          position={[11.4, 1.0, -6.2]}
          visible={!hasCassette}
          floatHighlight
          getPrompt={() => ({ id: 'pickup_cassette', label: 'Pick Up Lullaby Cassette', kind: 'pickup' })}
          onInteract={() => addItem('puzzle_cassette', 'Unlabeled Lullaby Tape')}
        >
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.045, 0.13]} />
            <meshStandardMaterial color="#30243D" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.026, 0]}>
            <boxGeometry args={[0.14, 0.01, 0.08]} />
            <meshStandardMaterial color="#EFCB9A" roughness={0.8} />
          </mesh>
        </InteractableProp>

        <CharacterActor id="ello" position={[10.4, 0, -10.5]} rotationY={-0.65} expression="worried" lookAtPlayer />
        <LightSwitch id="sw_cafeteria" roomKey="cafeteria" position={[7.8, 1.38, -3.38]} label="Cafeteria Light" />
      </group>

      {/* ================================================================= */}
      {/* ROOM 5: SLEEPING ROOM                                             */}
      {/* ================================================================= */}
      <group>
        {roomLightsOn.sleeping_room !== false && (
          <pointLight position={[-9.5, 2.5, 4.5]} color="#EFCB9A" intensity={3.2} distance={11} decay={2} />
        )}
        <pointLight position={[-12.1, 1.2, 8.2]} color="#7954A8" intensity={1.5} distance={6} decay={2} />

        {['#7954A8', '#5799CB', '#78A96C', '#D99054'].map((blanket, i) => (
          <group key={i} position={[-11.4, 0, 2.1 + i * 1.85]}>
            <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.85, 0.22, 0.85]} />
              <meshStandardMaterial color="#594031" roughness={0.78} />
            </mesh>
            <mesh position={[0.12, 0.43, 0]} castShadow>
              <boxGeometry args={[1.45, 0.14, 0.78]} />
              <meshStandardMaterial color={blanket} roughness={0.92} />
            </mesh>
            <mesh position={[-0.64, 0.46, 0]} castShadow>
              <boxGeometry args={[0.38, 0.14, 0.56]} />
              <meshStandardMaterial color="#e8e0d2" roughness={0.9} />
            </mesh>
          </group>
        ))}

        <mesh position={[-7.1, 1.0, 5.2]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 2.0, 4.2]} />
          <meshStandardMaterial map={textures.woodDark} roughness={0.72} />
        </mesh>

        <HidingLocker id="locker_sleeping" position={[-7.1, 0, 1.8]} rotationY={-Math.PI / 2} />

        <InteractableProp
          id="doc_sleeping_note"
          position={[-7.48, 1.2, 5.2]}
          rotation={[0, -Math.PI / 2, 0]}
          getPrompt={() => ({ id: 'doc_sleeping_note', label: 'Inspect Crayon Drawing', kind: 'document' })}
          onInteract={() => collectDocument('doc_sleeping_note', true)}
        >
          <mesh>
            <planeGeometry args={[0.38, 0.48]} />
            <meshStandardMaterial map={textures.drawings[2]} roughness={0.92} />
          </mesh>
        </InteractableProp>

        <LightSwitch id="sw_sleeping" roomKey="sleeping_room" position={[-8.3, 1.38, 0.18]} label="Sleeping Room Light" />
      </group>

      {/* ================================================================= */}
      {/* ROOM 6: DIRECTOR'S OFFICE (Locked behind Director Office Key)     */}
      {/* ================================================================= */}
      <group>
        {roomLightsOn.director_office !== false && (
          <pointLight position={[9.6, 2.8, 5.2]} color="#EFCB9A" intensity={4.0} distance={11} decay={2} />
        )}
        <pointLight position={[9.1, 1.28, 5.2]} color="#78A96C" intensity={2.2} distance={5} decay={2} />

        <mesh position={[9.6, 0.42, 5.2]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.84, 1.02]} />
          <meshStandardMaterial color="#3c251c" roughness={0.48} />
        </mesh>
        <mesh position={[9.6, 0.86, 5.2]} castShadow receiveShadow>
          <boxGeometry args={[2.32, 0.05, 1.12]} />
          <meshStandardMaterial color="#4e3024" roughness={0.38} />
        </mesh>
        <mesh position={[9.0, 1.08, 5.2]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 0.16, 12]} />
          <meshStandardMaterial color="#4b8550" emissive="#78A96C" emissiveIntensity={1.1} roughness={0.3} />
        </mesh>

        {/* Director Computer Terminal Puzzle -> Dispenses Underground Access Card! */}
        <InteractableProp
          id="puzzle_terminal_node"
          position={[9.6, 0.9, 5.18]}
          rotation={[0, Math.PI, 0]}
          getPrompt={() => ({ id: 'puzzle_terminal_node', label: "Access Director's Terminal", sublabel: 'Puzzle: Enter 4-digit PIN', kind: 'puzzle' })}
          onInteract={() => openPuzzle('computer_terminal')}
        >
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.48, 0.42, 0.38]} />
            <meshStandardMaterial color="#2a2d34" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.24, 0.195]}>
            <planeGeometry args={[0.38, 0.26]} />
            <meshStandardMaterial color="#182b27" emissive="#78A96C" emissiveIntensity={1.0} />
          </mesh>
        </InteractableProp>

        <InteractableProp
          id="drawer_director"
          position={[10.05, 0.62, 4.68]}
          getPrompt={() => ({
            id: 'drawer_director',
            label: drawerOpened ? "Read Director's Final Memo" : 'Open Top Desk Drawer',
            kind: drawerOpened ? 'document' : 'drawer',
          })}
          onInteract={() => {
            if (!drawerOpened) {
              markInteractionComplete('director_drawer_open');
              AudioManager.playDoorOpen(true);
              pushNotification("Desk drawer opened — Director's Final Memo inside.", 'info');
            }
            collectDocument('doc_director_memo', true);
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.68, 0.18, 0.06]} />
            <meshStandardMaterial color="#59382a" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, -0.04]}>
            <boxGeometry args={[0.16, 0.03, 0.04]} />
            <meshStandardMaterial color="#d4b15f" metalness={0.85} roughness={0.28} />
          </mesh>
        </InteractableProp>

        <mesh position={[12.1, 1.25, 3.6]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 2.5, 3.1]} />
          <meshStandardMaterial map={textures.woodDark} roughness={0.72} />
        </mesh>
        <mesh position={[7.1, 0.72, 7.6]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 1.44, 0.76]} />
          <meshStandardMaterial color="#424752" metalness={0.62} roughness={0.42} />
        </mesh>

        <LightSwitch id="sw_office" roomKey="director_office" position={[8.35, 1.38, 0.18]} label="Office Light" />
      </group>

      {/* ================================================================= */}
      {/* UNDERGROUND FACILITY (NOW FULLY EXPLORABLE IN PART 2!)            */}
      {/* ================================================================= */}
      <group>
        {roomLightsOn.underground !== false && (
          <pointLight position={[-17.2, 2.8, -1.6]} color="#5799CB" intensity={3.2} distance={12} decay={2} />
        )}
        <mesh position={[-17.2, 3.25, -2.5]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 8.2, 12]} />
          <meshStandardMaterial color="#4a4f5c" metalness={0.78} roughness={0.42} />
        </mesh>
        <mesh position={[-17.2, 3.0, -0.7]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 8.2, 12]} />
          <meshStandardMaterial color="#6e503d" metalness={0.6} roughness={0.55} />
        </mesh>

        {/* Underground Electrical Circuit Puzzle Bank */}
        <InteractableProp
          id="puzzle_circuit_node"
          position={[-16.8, 1.4, -4.9]}
          getPrompt={() => ({ id: 'puzzle_circuit_node', label: 'Electrical Circuit Panel', sublabel: 'Puzzle: Restore power flow', kind: 'puzzle' })}
          onInteract={() => openPuzzle('electrical_circuit')}
        >
          <mesh castShadow>
            <boxGeometry args={[1.6, 2.0, 0.55]} />
            <meshStandardMaterial color="#343844" metalness={0.7} roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.25, 0.29]}>
            <planeGeometry args={[0.9, 0.55]} />
            <meshStandardMaterial color="#171920" emissive="#5799CB" emissiveIntensity={1.1} />
          </mesh>
        </InteractableProp>

        {/* Underground Research Log & Twin Dossier */}
        <InteractableProp
          id="doc_research_node"
          position={[-15.4, 0.92, 0.6]}
          getPrompt={() => ({ id: 'doc_research_node', label: 'Read Underground Research Log', kind: 'document' })}
          onInteract={() => collectDocument('doc_research_report', true)}
        >
          <mesh position={[0, -0.46, 0]} castShadow>
            <boxGeometry args={[1.4, 0.88, 0.8]} />
            <meshStandardMaterial color="#3b3d46" roughness={0.7} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.04, 0.28]} />
            <meshStandardMaterial color="#dfd4c0" roughness={0.85} />
          </mesh>
        </InteractableProp>

        <InteractableProp
          id="doc_twin_node"
          position={[-18.8, 0.92, 0.6]}
          getPrompt={() => ({ id: 'doc_twin_node', label: 'Read File 011: The Twin', kind: 'document' })}
          onInteract={() => collectDocument('doc_twin_dossier', true)}
        >
          <mesh position={[0, -0.46, 0]} castShadow>
            <boxGeometry args={[1.1, 0.88, 0.7]} />
            <meshStandardMaterial color="#323540" roughness={0.7} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.03, 0.24]} />
            <meshStandardMaterial color="#c9b4d8" roughness={0.88} />
          </mesh>
        </InteractableProp>

        <HidingLocker id="locker_underground" position={[-14.6, 0, -4.6]} />
      </group>

      {/* ================================================================= */}
      {/* PART 2: HELPER DOLLS, THE GIANT & 8 HORROR DOLLS                  */}
      {/* ================================================================= */}
      <PipCompanion startPos={[-10.6, 0, -9.2]} />
      <MimiCompanion startPos={[-17.8, 0, -0.4]} />
      <TheGiantEnemy />
      <HorrorDollCollection />
    </group>
  );
}
