import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { AudioManager } from '../../systems/AudioManager';
import { InteractionSystem } from '../../systems/InteractionSystem';
import { GiantAIState } from '../../types/game';

// Pre-allocated math helpers
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();

/** Helper hook for lightweight click/E interaction on dolls */
function useDollInteraction(
  id: string,
  ref: React.RefObject<THREE.Group | null>,
  label: string,
  sublabel: string | undefined,
  onInteract: () => void,
  maxDistance = 3.2
) {
  const cbRef = useRef(onInteract);
  cbRef.current = onInteract;
  useEffect(() => {
    const obj = ref.current;
    if (!obj) return;
    InteractionSystem.register({
      id,
      object: obj,
      maxDistance,
      getPrompt: () => ({ id, label, sublabel, kind: 'companion' }),
      onInteract: () => cbRef.current(),
    });
    return () => InteractionSystem.unregister(id);
  }, [id, ref, label, sublabel, maxDistance]);
}

/* ========================================================================= */
/* HELPER DOLL A: PIP (Orange Fox Plush, Green Scarf, Tiny Backpack)         */
/* ========================================================================= */
export function PipCompanion({ startPos }: { startPos: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const posRef = useRef(new THREE.Vector3(...startPos));
  const { camera } = useThree();

  const status = useGameStore((s) => s.companions.pip);
  const recruitCompanion = useGameStore((s) => s.recruitCompanion);
  const setSubtitle = useGameStore((s) => s.setSubtitle);

  useDollInteraction(
    'companion_pip',
    groupRef,
    status === 'LOCKED' ? 'Talk to PIP (Fox Doll)' : `Command PIP (${status})`,
    status === 'LOCKED' ? 'Recruit helper companion' : 'Press [E] or [Q] to toggle',
    () => {
      if (status === 'LOCKED') {
        recruitCompanion('pip');
      } else {
        recruitCompanion('pip');
        setSubtitle('PIP chirps happily and tilts its head toward the next clue.', 2800);
      }
    },
    3.6
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    const store = useGameStore.getState();
    const curStatus = store.companions.pip;

    if (curStatus === 'FOLLOWING' && store.phase === 'playing') {
      // Follow behind-right of player
      _vA.set(camera.position.x, 0, camera.position.z);
      camera.getWorldDirection(_vB);
      _vB.y = 0;
      if (_vB.lengthSq() > 0.001) _vB.normalize();
      const targetX = _vA.x - _vB.x * 1.6 + _vB.z * 0.9;
      const targetZ = _vA.z - _vB.z * 1.6 - _vB.x * 0.9;

      posRef.current.x = THREE.MathUtils.damp(posRef.current.x, targetX, 3.2, dt);
      posRef.current.z = THREE.MathUtils.damp(posRef.current.z, targetZ, 3.2, dt);

      const moveSpeed = Math.hypot(targetX - g.position.x, targetZ - g.position.z);
      g.position.set(
        posRef.current.x,
        moveSpeed > 0.2 ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.sin(t * 2.4) * 0.015,
        posRef.current.z
      );
      const yaw = Math.atan2(_vA.x - g.position.x, _vA.z - g.position.z);
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, yaw, 5, dt);
    } else if (curStatus === 'INVESTIGATING') {
      // Subtle excited bounce pointing forward
      g.position.y = Math.abs(Math.sin(t * 6)) * 0.05;
    } else {
      g.position.set(posRef.current.x, Math.sin(t * 2.2) * 0.012, posRef.current.z);
    }

    if (headRef.current) {
      headRef.current.rotation.z = Math.sin(t * 2.1) * 0.08;
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 4.5) * 0.35;
    }
  });

  return (
    <group ref={groupRef} position={startPos}>
      {/* Contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.28, 16]} />
        <meshBasicMaterial color="#0b0b0f" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      {/* Feet */}
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.07, 0.02]} castShadow>
          <boxGeometry args={[0.09, 0.14, 0.14]} />
          <meshStandardMaterial color="#3b2c25" roughness={0.85} />
        </mesh>
      ))}
      {/* Plush Orange Fox Body */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <capsuleGeometry args={[0.14, 0.22, 8, 14]} />
        <meshStandardMaterial color="#D99054" roughness={0.88} />
      </mesh>
      {/* Cream Belly Patch */}
      <mesh position={[0, 0.33, 0.115]}>
        <sphereGeometry args={[0.095, 10, 10]} />
        <meshStandardMaterial color="#efe5cf" roughness={0.92} />
      </mesh>
      {/* Green Scarf */}
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.135, 0.036, 8, 16]} />
        <meshStandardMaterial color="#78A96C" roughness={0.86} />
      </mesh>
      <mesh position={[0.09, 0.41, 0.11]} rotation={[0.1, 0, -0.22]}>
        <boxGeometry args={[0.06, 0.16, 0.025]} />
        <meshStandardMaterial color="#65945a" roughness={0.88} />
      </mesh>
      {/* Tiny Backpack */}
      <mesh position={[0, 0.37, -0.15]} castShadow>
        <boxGeometry args={[0.19, 0.22, 0.1]} />
        <meshStandardMaterial color="#5799CB" roughness={0.78} />
      </mesh>
      {/* Fluffy Tail */}
      <mesh ref={tailRef} position={[0, 0.24, -0.22]} rotation={[0.7, 0, 0]} castShadow>
        <coneGeometry args={[0.08, 0.3, 10]} />
        <meshStandardMaterial color="#D99054" roughness={0.9} />
      </mesh>
      {/* Head + Fox Ears + Big Expressive Eyes */}
      <group ref={headRef} position={[0, 0.68, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.17, 16, 14]} />
          <meshStandardMaterial color="#D99054" roughness={0.86} />
        </mesh>
        {/* Snout */}
        <mesh position={[0, -0.04, 0.15]}>
          <coneGeometry args={[0.075, 0.14, 10]} />
          <meshStandardMaterial color="#efe5cf" roughness={0.88} />
        </mesh>
        <mesh position={[0, -0.02, 0.22]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#1f1b20" roughness={0.3} />
        </mesh>
        {/* Pointed Fox Ears */}
        {[-0.1, 0.1].map((ex, i) => (
          <mesh key={ex} position={[ex, 0.17, 0]} rotation={[0, 0, i === 0 ? 0.25 : -0.25]} castShadow>
            <coneGeometry args={[0.06, 0.16, 8]} />
            <meshStandardMaterial color="#c97d42" roughness={0.86} />
          </mesh>
        ))}
        {/* Stitched Glossy Eyes */}
        {[-0.065, 0.065].map((ex) => (
          <mesh key={ex} position={[ex, 0.03, 0.145]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#171820" roughness={0.12} metalness={0.2} />
          </mesh>
        ))}
        {/* Helper soft lantern glow */}
        <pointLight color="#E7C75B" intensity={0.45} distance={2.2} decay={2} />
      </group>
    </group>
  );
}

/* ========================================================================= */
/* HELPER DOLL B: MIMI (Light-Blue Rabbit, Pink Ribbon, Worn Shoes)          */
/* ========================================================================= */
export function MimiCompanion({ startPos }: { startPos: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const posRef = useRef(new THREE.Vector3(...startPos));
  const { camera } = useThree();

  const status = useGameStore((s) => s.companions.mimi);
  const recruitCompanion = useGameStore((s) => s.recruitCompanion);
  const setSubtitle = useGameStore((s) => s.setSubtitle);

  useDollInteraction(
    'companion_mimi',
    groupRef,
    status === 'LOCKED' ? 'Talk to MIMI (Rabbit Doll)' : `Command MIMI (${status})`,
    status === 'LOCKED' ? 'Recruit underground helper' : 'Press [E] or [Q] to toggle',
    () => {
      recruitCompanion('mimi');
      if (status !== 'LOCKED') {
        setSubtitle('MIMI lifts her pink ribbon softly toward the research binder.', 3000);
      }
    },
    3.6
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    const store = useGameStore.getState();
    const curStatus = store.companions.mimi;

    if (curStatus === 'FOLLOWING' && store.phase === 'playing') {
      _vA.set(camera.position.x, 0, camera.position.z);
      camera.getWorldDirection(_vB);
      _vB.y = 0;
      if (_vB.lengthSq() > 0.001) _vB.normalize();
      const targetX = _vA.x - _vB.x * 1.65 - _vB.z * 0.95;
      const targetZ = _vA.z - _vB.z * 1.65 + _vB.x * 0.95;

      posRef.current.x = THREE.MathUtils.damp(posRef.current.x, targetX, 3.0, dt);
      posRef.current.z = THREE.MathUtils.damp(posRef.current.z, targetZ, 3.0, dt);

      const dist = Math.hypot(targetX - g.position.x, targetZ - g.position.z);
      g.position.set(
        posRef.current.x,
        dist > 0.2 ? Math.abs(Math.sin(t * 7.5)) * 0.05 : Math.sin(t * 1.9) * 0.012,
        posRef.current.z
      );
      g.rotation.y = THREE.MathUtils.damp(
        g.rotation.y,
        Math.atan2(_vA.x - g.position.x, _vA.z - g.position.z),
        4.5,
        dt
      );
    } else {
      g.position.set(posRef.current.x, Math.sin(t * 1.8) * 0.012, posRef.current.z);
    }
    if (headRef.current) {
      headRef.current.rotation.z = Math.sin(t * 1.4 + 1) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={startPos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.26, 16]} />
        <meshBasicMaterial color="#0b0b0f" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      {/* Worn Little Shoes */}
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.06, 0.03]} castShadow>
          <boxGeometry args={[0.09, 0.12, 0.16]} />
          <meshStandardMaterial color="#594754" roughness={0.85} />
        </mesh>
      ))}
      {/* Soft Light-Blue Body */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <capsuleGeometry args={[0.135, 0.26, 8, 14]} />
        <meshStandardMaterial color="#7eb7dc" roughness={0.88} />
      </mesh>
      {/* Pink Ribbon Collar */}
      <mesh position={[0, 0.54, 0.08]} castShadow>
        <boxGeometry args={[0.18, 0.05, 0.06]} />
        <meshStandardMaterial color="#d98fa8" roughness={0.75} />
      </mesh>
      {/* Head + Soft Long Rabbit Ears */}
      <group ref={headRef} position={[0, 0.71, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.165, 16, 14]} />
          <meshStandardMaterial color="#7eb7dc" roughness={0.86} />
        </mesh>
        {[-0.075, 0.075].map((ex, i) => (
          <mesh key={ex} position={[ex, 0.24, -0.02]} rotation={[0.1, 0, i === 0 ? 0.18 : -0.18]} castShadow>
            <capsuleGeometry args={[0.038, 0.26, 8, 10]} />
            <meshStandardMaterial color="#7eb7dc" roughness={0.88} />
          </mesh>
        ))}
        {/* Pink ear ribbon bow */}
        <mesh position={[0.07, 0.17, 0.05]}>
          <boxGeometry args={[0.075, 0.038, 0.035]} />
          <meshStandardMaterial color="#d98fa8" roughness={0.7} />
        </mesh>
        {[-0.06, 0.06].map((ex) => (
          <mesh key={ex} position={[ex, 0.02, 0.145]}>
            <sphereGeometry args={[0.03, 10, 10]} />
            <meshStandardMaterial color="#242e3d" roughness={0.14} metalness={0.18} />
          </mesh>
        ))}
        <pointLight color="#7eb7dc" intensity={0.45} distance={2.2} decay={2} />
      </group>
    </group>
  );
}

/* ========================================================================= */
/* THE GIANT — Main Towering Enemy (State Machine + Fair Perception + Chase) */
/* ========================================================================= */
const PATROL_WAYPOINTS: Array<[number, number]> = [
  [-9.5, -1.6],
  [-4.5, -1.6],
  [2.5, -1.6],
  [8.5, -1.6],
  [2.0, -1.6],
  [0.5, -5.8],
  [-4.0, -1.6],
];

export function TheGiantEnemy() {
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const posRef = useRef(new THREE.Vector3(-8.5, 0, -1.6));
  const aiStateRef = useRef<GiantAIState>('PATROLLING');
  const wpIndexRef = useRef(0);
  const lastKnownRef = useRef(new THREE.Vector3(-4, 0, -1.6));
  const searchTimerRef = useRef(0);
  const stepTimerRef = useRef(0);
  const heartbeatTimerRef = useRef(0);
  const teleTimerRef = useRef(0);
  const { camera } = useThree();

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const g = rootRef.current;
    if (!g) return;

    const store = useGameStore.getState();
    const activePlay = store.phase === 'playing';
    const giantActive =
      store.currentChapterId === 'chapter_3' ||
      store.currentChapterId === 'chapter_4' ||
      store.currentChapterId === 'chapter_5' ||
      store.storyFlags.includes('seen_giant');

    if (!activePlay || !giantActive) {
      g.position.set(posRef.current.x, 0, posRef.current.z);
      return;
    }

    const px = camera.position.x;
    const pz = camera.position.z;
    const dist = Math.hypot(px - posRef.current.x, pz - posRef.current.z);
    const isHiding = store.isHiding;
    const isRunning = store.isRunning;
    const isCrouching = store.isCrouching;
    const sameWing = pz > -6.5 && pz < 2.2;

    // Fair Perception System (distance + running sound + hiding protection)
    const sightRange = isHiding ? 0 : isCrouching ? 4.8 : store.flashlightOn ? 9.2 : 6.2;
    const hearRange = isHiding ? 0 : isRunning ? 10.5 : 0;

    const canSee = !isHiding && sameWing && dist < sightRange;
    const canHear = !isHiding && dist < hearRange;

    let ai = aiStateRef.current;

    if (canSee) {
      ai = 'CHASING';
      lastKnownRef.current.set(px, 0, pz);
      searchTimerRef.current = 4.2;
    } else if (canHear && ai !== 'CHASING') {
      ai = 'INVESTIGATING';
      lastKnownRef.current.set(px, 0, pz);
      searchTimerRef.current = 3.5;
    } else if (ai === 'CHASING' || ai === 'INVESTIGATING') {
      searchTimerRef.current -= dt;
      if (searchTimerRef.current <= 0) {
        ai = 'SEARCHING';
        searchTimerRef.current = 2.8;
      }
    } else if (ai === 'SEARCHING') {
      searchTimerRef.current -= dt;
      if (searchTimerRef.current <= 0) {
        ai = 'RETURNING';
      }
    } else if (ai === 'RETURNING') {
      if (dist > 6) ai = 'PATROLLING';
    }

    aiStateRef.current = ai;

    // Movement Target & Speed
    let targetX = PATROL_WAYPOINTS[wpIndexRef.current][0];
    let targetZ = PATROL_WAYPOINTS[wpIndexRef.current][1];
    let speed = 1.05;

    if (ai === 'CHASING') {
      targetX = lastKnownRef.current.x;
      targetZ = lastKnownRef.current.z;
      speed = 2.45;
    } else if (ai === 'INVESTIGATING') {
      targetX = lastKnownRef.current.x;
      targetZ = lastKnownRef.current.z;
      speed = 1.65;
    } else if (ai === 'SEARCHING') {
      speed = 0;
    }

    const dx = targetX - posRef.current.x;
    const dz = targetZ - posRef.current.z;
    const dToTarget = Math.hypot(dx, dz);

    if (speed > 0 && dToTarget > 0.35) {
      posRef.current.x += (dx / dToTarget) * speed * dt;
      posRef.current.z += (dz / dToTarget) * speed * dt;
      // Keep Giant inside patrolling corridors
      posRef.current.x = THREE.MathUtils.clamp(posRef.current.x, -11.5, 11.5);
      posRef.current.z = THREE.MathUtils.clamp(posRef.current.z, -6.2, -0.8);
      const yaw = Math.atan2(dx, dz);
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, yaw, 3.8, dt);
    } else if (ai === 'PATROLLING') {
      wpIndexRef.current = (wpIndexRef.current + 1) % PATROL_WAYPOINTS.length;
    }

    g.position.set(posRef.current.x, 0, posRef.current.z);

    // Limb animation blending
    const stride = speed > 0 ? Math.sin(t * (ai === 'CHASING' ? 7.2 : 3.6)) : 0;
    if (leftLegRef.current) leftLegRef.current.rotation.x = stride * 0.42;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride * 0.42;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -stride * 0.32 + (ai === 'CHASING' ? -0.45 : 0);
    if (rightArmRef.current) rightArmRef.current.rotation.x = stride * 0.32 + (ai === 'CHASING' ? -0.45 : 0);
    if (headRef.current) {
      headRef.current.rotation.y = ai === 'SEARCHING' ? Math.sin(t * 2.2) * 0.65 : Math.sin(t * 0.9) * 0.12;
      headRef.current.rotation.x = 0.16; // Looks chillingly down at the player
    }

    // Distance-attenuated heavy footsteps
    if (speed > 0.1) {
      stepTimerRef.current += dt * speed;
      if (stepTimerRef.current >= 1.35) {
        stepTimerRef.current = 0;
        AudioManager.playGiantStep(dist);
      }
    }

    // Danger level + heartbeat audio feedback
    const danger = isHiding
      ? Math.max(0, 0.25 * (1 - dist / 10))
      : Math.max(0, Math.min(1, (1 - dist / 11) * (ai === 'CHASING' ? 1.15 : 0.72)));

    heartbeatTimerRef.current += dt;
    if (danger > 0.35 && heartbeatTimerRef.current >= Math.max(0.55, 1.35 - danger * 0.75)) {
      heartbeatTimerRef.current = 0;
      AudioManager.playHeartbeat(danger);
    }

    teleTimerRef.current += dt;
    if (teleTimerRef.current >= 0.22) {
      teleTimerRef.current = 0;
      store.setGiantTelemetry(ai, danger);
    }

    // Catch check (fair: never catches while hiding in a locker!)
    if (!isHiding && ai === 'CHASING' && dist < 1.15) {
      store.handlePlayerCaught();
      aiStateRef.current = 'RETURNING';
      posRef.current.set(-8.5, 0, -1.6);
    }
  });

  return (
    <group ref={rootRef} position={[-8.5, 0, -1.6]}>
      {/* Ground Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.72, 20]} />
        <meshBasicMaterial color="#050507" transparent opacity={0.58} depthWrite={false} />
      </mesh>
      {/* Very Tall Legs */}
      <mesh ref={leftLegRef} position={[-0.2, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.085, 1.44, 10]} />
        <meshStandardMaterial color="#121218" roughness={0.85} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.2, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.085, 1.44, 10]} />
        <meshStandardMaterial color="#121218" roughness={0.85} />
      </mesh>
      {/* Imposing Long Dark Coat Torso */}
      <mesh position={[0, 1.88, 0]} castShadow>
        <cylinderGeometry args={[0.31, 0.44, 1.42, 14]} />
        <meshStandardMaterial color="#1b1924" roughness={0.88} />
      </mesh>
      {/* Broad Shoulders & Brass Clasp */}
      <mesh position={[0, 2.52, 0]} castShadow>
        <boxGeometry args={[0.88, 0.24, 0.42]} />
        <meshStandardMaterial color="#262233" roughness={0.84} />
      </mesh>
      {/* Extremely Long Arms & Large Hands */}
      <group ref={leftArmRef} position={[-0.5, 2.48, 0]}>
        <mesh position={[0, -0.62, 0]} castShadow>
          <capsuleGeometry args={[0.075, 1.05, 8, 10]} />
          <meshStandardMaterial color="#171620" roughness={0.86} />
        </mesh>
        <mesh position={[0, -1.24, 0.05]}>
          <sphereGeometry args={[0.115, 10, 10]} />
          <meshStandardMaterial color="#ada498" roughness={0.62} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.5, 2.48, 0]}>
        <mesh position={[0, -0.62, 0]} castShadow>
          <capsuleGeometry args={[0.075, 1.05, 8, 10]} />
          <meshStandardMaterial color="#171620" roughness={0.86} />
        </mesh>
        <mesh position={[0, -1.24, 0.05]}>
          <sphereGeometry args={[0.115, 10, 10]} />
          <meshStandardMaterial color="#ada498" roughness={0.62} />
        </mesh>
      </group>
      {/* Towering Pale Face & Deeply Shadowed Glowing Eyes */}
      <group ref={headRef} position={[0, 2.86, 0.04]}>
        <mesh castShadow>
          <sphereGeometry args={[0.25, 18, 16]} />
          <meshStandardMaterial color="#b5aba0" roughness={0.6} />
        </mesh>
        {/* Hat */}
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.46, 0.48, 0.04, 18]} />
          <meshStandardMaterial color="#111017" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 0.26, 14]} />
          <meshStandardMaterial color="#111017" roughness={0.84} />
        </mesh>
        {/* Shadowed Eye Sockets & Pale Amber Glint */}
        {[-0.085, 0.085].map((ex) => (
          <group key={ex} position={[ex, 0.02, 0.2]}>
            <mesh>
              <sphereGeometry args={[0.048, 10, 10]} />
              <meshStandardMaterial color="#0b0b0e" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#E7C75B" emissive="#E7C75B" emissiveIntensity={2.0} />
            </mesh>
          </group>
        ))}
        <pointLight color="#D99054" intensity={0.65} distance={3.5} decay={2} />
      </group>
    </group>
  );
}

/* ========================================================================= */
/* 8 UNIQUE ADDITIONAL HORROR DOLLS                                          */
/* ========================================================================= */
export function HorrorDollCollection() {
  const { camera } = useThree();
  const setSubtitle = useGameStore((s) => s.setSubtitle);
  const addStoryFlag = useGameStore((s) => s.addStoryFlag);
  const tickyMinRef = useRef<THREE.Mesh>(null);
  const twinRef = useRef<THREE.Group>(null);
  const marionRef = useRef<THREE.Group>(null);
  const buttonRef = useRef<THREE.Group>(null);
  const crackyRef = useRef<THREE.Group>(null);
  const longEarsRef = useRef<THREE.Group>(null);
  const patchRef = useRef<THREE.Group>(null);
  const sleepyRef = useRef<THREE.Group>(null);
  const tickyRef = useRef<THREE.Group>(null);

  useDollInteraction('doll_button', buttonRef, 'Inspect BUTTON (Teddy Bear)', 'Classroom doll', () => {
    AudioManager.playDollChime();
    setSubtitle('BUTTON holds a yellow crayon tag pointing toward the bookshelf colors.', 3600);
  });
  useDollInteraction('doll_cracky', crackyRef, 'Inspect CRACKY (Porcelain Doll)', 'Sleeping Room', () => {
    AudioManager.playTone(520, 0.3, 'triangle', 0.07);
    setSubtitle('A faint painted smile cracked right across the cheek.', 3200);
  });
  useDollInteraction('doll_ticky', tickyRef, 'Inspect TICKY (Clock Doll)', 'Cafeteria', () => {
    AudioManager.playSwitchClick();
    setSubtitle('TICKY ticks loudly. Both hands are frozen at 13:30.', 3500);
  });
  useDollInteraction('doll_longears', longEarsRef, 'Inspect LONG EARS', 'Central Corridor', () => {
    AudioManager.playHorrorSting();
    setSubtitle('Its dark fabric ears drag softly across the hallway tile.', 3400);
  });
  useDollInteraction('doll_patch', patchRef, 'Inspect PATCH (Patchwork Doll)', 'Classroom', () => {
    AudioManager.playDollChime();
    setSubtitle('Stitched onto its arm: "Order: Yellow, Purple, Blue, Green."', 3800);
  });
  useDollInteraction('doll_sleepy', sleepyRef, 'Inspect SLEEPY (Pajama Doll)', 'Sleeping Room', () => {
    AudioManager.playTone(392, 0.55, 'sine', 0.06);
    setSubtitle('SLEEPY whispers a gentle lullaby hum when you crouch near.', 3400);
  });
  useDollInteraction('doll_marion', marionRef, 'Inspect MARION (Marionette)', 'Playground', () => {
    AudioManager.playTone(260, 0.35, 'sawtooth', 0.05);
    setSubtitle('Wooden strings twitch slightly even with no breeze.', 3300);
  });
  useDollInteraction('doll_the_twin', twinRef, 'Examine THE TWIN (Doll 011)', 'Underground Mystery', () => {
    AudioManager.playHorrorSting();
    addStoryFlag('inspected_twin', {
      id: 'tl_twin',
      chapter: 4,
      title: 'Examined The Twin',
      detail: 'One face smiles in warm gold; the other watches silently in dark indigo.',
    });
    setSubtitle('Half smiles like morning. Half watches like the night.', 4200);
  });

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (tickyMinRef.current) tickyMinRef.current.rotation.z = -t * 0.9;
    if (marionRef.current) {
      marionRef.current.rotation.y = Math.sin(t * 0.7) * 0.25;
      marionRef.current.rotation.z = Math.sin(t * 1.4) * 0.06;
    }
    if (twinRef.current) {
      const ang = Math.atan2(camera.position.x - twinRef.current.position.x, camera.position.z - twinRef.current.position.z);
      twinRef.current.rotation.y = THREE.MathUtils.lerp(twinRef.current.rotation.y, ang, 0.02);
    }
    if (sleepyRef.current) {
      sleepyRef.current.rotation.z = Math.sin(t * 1.0) * 0.08;
    }
  });

  return (
    <group>
      {/* DOLL 04: BUTTON — Teddy Bear in Classroom */}
      <group ref={buttonRef} position={[-10.1, 0.55, -8.5]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <sphereGeometry args={[0.14, 14, 12]} />
          <meshStandardMaterial color="#9e7348" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <sphereGeometry args={[0.115, 14, 12]} />
          <meshStandardMaterial color="#a87c50" roughness={0.92} />
        </mesh>
        {[-0.085, 0.085].map((x) => (
          <mesh key={x} position={[x, 0.44, 0]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color="#855e38" roughness={0.9} />
          </mesh>
        ))}
        {/* Glossy button eyes */}
        {[-0.042, 0.042].map((x) => (
          <mesh key={x} position={[x, 0.36, 0.105]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.015, 12]} />
            <meshStandardMaterial color="#181518" roughness={0.18} metalness={0.3} />
          </mesh>
        ))}
      </group>

      {/* DOLL 05: CRACKY — Porcelain Doll in Sleeping Room */}
      <group ref={crackyRef} position={[-11.4, 0.46, 5.8]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <coneGeometry args={[0.15, 0.44, 12]} />
          <meshStandardMaterial color="#695c68" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.48, 0]} castShadow>
          <sphereGeometry args={[0.11, 16, 14]} />
          <meshStandardMaterial color="#e6dfd3" roughness={0.22} metalness={0.05} />
        </mesh>
        {/* Painted hairline crack */}
        <mesh position={[0.03, 0.47, 0.1]} rotation={[0, 0, 0.4]}>
          <boxGeometry args={[0.009, 0.14, 0.01]} />
          <meshStandardMaterial color="#2a2224" />
        </mesh>
        {[-0.038, 0.038].map((x) => (
          <mesh key={x} position={[x, 0.49, 0.095]}>
            <sphereGeometry args={[0.017, 8, 8]} />
            <meshStandardMaterial color="#1a1820" roughness={0.1} />
          </mesh>
        ))}
      </group>

      {/* DOLL 06: TICKY — Round Clock Doll in Cafeteria */}
      <group ref={tickyRef} position={[8.0, 0.68, -6.2]}>
        <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.14, 20]} />
          <meshStandardMaterial color="#d8b447" roughness={0.42} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.24, 0.075]}>
          <circleGeometry args={[0.16, 20]} />
          <meshStandardMaterial color="#efe5cf" roughness={0.6} />
        </mesh>
        <mesh ref={tickyMinRef} position={[0, 0.24, 0.084]}>
          <boxGeometry args={[0.014, 0.12, 0.01]} />
          <meshStandardMaterial color="#201a26" />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color="#30243D" roughness={0.6} />
        </mesh>
      </group>

      {/* DOLL 07: LONG EARS — Slender Dark Corridor Rabbit */}
      <group ref={longEarsRef} position={[11.6, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.58, 0]} castShadow>
          <capsuleGeometry args={[0.12, 0.85, 8, 12]} />
          <meshStandardMaterial color="#3c3148" roughness={0.92} />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <sphereGeometry args={[0.14, 14, 12]} />
          <meshStandardMaterial color="#33283d" roughness={0.92} />
        </mesh>
        {/* Dramatic floor-reaching long ears */}
        {[-0.08, 0.08].map((ex, i) => (
          <mesh key={ex} position={[ex, 0.86, 0.04]} rotation={[0.12, 0, i === 0 ? 0.18 : -0.18]} castShadow>
            <capsuleGeometry args={[0.036, 0.78, 8, 10]} />
            <meshStandardMaterial color="#241c2c" roughness={0.94} />
          </mesh>
        ))}
        {[-0.045, 0.045].map((ex) => (
          <mesh key={ex} position={[ex, 1.17, 0.13]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#EFCB9A" emissive="#EFCB9A" emissiveIntensity={0.8} />
          </mesh>
        ))}
      </group>

      {/* DOLL 08: PATCH — Patchwork Fabric Doll in Classroom */}
      <group ref={patchRef} position={[-11.2, 0, -5.0]} rotation={[0, 0.85, 0]}>
        <mesh position={[-0.06, 0.15, 0]} castShadow>
          <boxGeometry args={[0.09, 0.3, 0.09]} />
          <meshStandardMaterial color="#78A96C" roughness={0.92} />
        </mesh>
        <mesh position={[0.06, 0.15, 0]} castShadow>
          <boxGeometry args={[0.09, 0.3, 0.09]} />
          <meshStandardMaterial color="#D99054" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.26, 0.32, 0.16]} />
          <meshStandardMaterial color="#7954A8" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.74, 0]} castShadow>
          <sphereGeometry args={[0.145, 14, 12]} />
          <meshStandardMaterial color="#d8c3a5" roughness={0.9} />
        </mesh>
        <mesh position={[0.08, 0.48, 0.09]}>
          <boxGeometry args={[0.09, 0.11, 0.015]} />
          <meshStandardMaterial color="#E7C75B" roughness={0.9} />
        </mesh>
      </group>

      {/* DOLL 09: SLEEPY — Pajama Doll in Sleeping Room */}
      <group ref={sleepyRef} position={[-11.4, 0.48, 2.1]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <capsuleGeometry args={[0.11, 0.2, 8, 12]} />
          <meshStandardMaterial color="#5799CB" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow>
          <sphereGeometry args={[0.11, 14, 12]} />
          <meshStandardMaterial color="#e8d8be" roughness={0.86} />
        </mesh>
        {/* Drooping Nightcap */}
        <mesh position={[0, 0.54, -0.04]} rotation={[-0.35, 0, 0.15]}>
          <coneGeometry args={[0.1, 0.26, 10]} />
          <meshStandardMaterial color="#3c678f" roughness={0.9} />
        </mesh>
      </group>

      {/* DOLL 10: MARION — Suspended Wooden Marionette in Playground */}
      <group ref={marionRef} position={[3.6, 1.35, -6.4]}>
        {/* Wooden Crossbar */}
        <mesh position={[0, 0.9, 0]}>
          <boxGeometry args={[0.42, 0.03, 0.05]} />
          <meshStandardMaterial color="#4c3424" roughness={0.78} />
        </mesh>
        {/* Vertical Strings */}
        {[-0.16, 0, 0.16].map((sx) => (
          <mesh key={sx} position={[sx, 0.42, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.96, 4]} />
            <meshBasicMaterial color="#d8d2c5" transparent opacity={0.6} />
          </mesh>
        ))}
        {/* Wooden Body */}
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[0.18, 0.28, 0.12]} />
          <meshStandardMaterial color="#b59469" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <sphereGeometry args={[0.1, 14, 12]} />
          <meshStandardMaterial color="#ccb28d" roughness={0.55} />
        </mesh>
      </group>

      {/* DOLL 11: THE TWIN — Dual-Faced Mystery Prototype in Underground */}
      <group ref={twinRef} position={[-19.2, 0, -3.4]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.28, 1.1, 16]} />
          <meshStandardMaterial color="#30243D" roughness={0.75} />
        </mesh>
        {/* Split-face head: sunlit left vs indigo right */}
        <mesh position={[-0.02, 1.32, 0]} castShadow>
          <sphereGeometry args={[0.22, 16, 16, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#E7C75B" roughness={0.48} />
        </mesh>
        <mesh position={[0.02, 1.32, 0]} castShadow>
          <sphereGeometry args={[0.22, 16, 16, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#2a2238" roughness={0.52} />
        </mesh>
        <mesh position={[-0.075, 1.36, 0.19]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshStandardMaterial color="#171820" />
        </mesh>
        <mesh position={[0.075, 1.36, 0.19]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshStandardMaterial color="#EFCB9A" emissive="#7954A8" emissiveIntensity={1.6} />
        </mesh>
        <pointLight color="#7954A8" intensity={1.1} distance={4} decay={2} />
      </group>
    </group>
  );
}
