import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { CollisionSystem } from '../../systems/CollisionSystem';
import { InteractionSystem } from '../../systems/InteractionSystem';
import { AudioManager } from '../../systems/AudioManager';
import { getTextures } from '../../systems/TextureFactory';

export interface DoorObjectProps {
  id: string;
  label: string;
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  thickness?: number;
  requiredKeyId?: string;
  requiredKeyName?: string;
  permanentlyLockedMessage?: string;
  color?: string;
  hasGlassWindow?: boolean;
  isMetalRestricted?: boolean;
  swingDirection?: 1 | -1;
}

export function DoorObject({
  id,
  label,
  position,
  rotationY = 0,
  width = 1.4,
  height = 2.45,
  thickness = 0.09,
  requiredKeyId,
  requiredKeyName,
  permanentlyLockedMessage,
  color = '#6e4e3a',
  hasGlassWindow = false,
  isMetalRestricted = false,
  swingDirection = 1,
}: DoorObjectProps) {
  const pivotRef = useRef<THREE.Group>(null);
  const hitMeshRef = useRef<THREE.Mesh>(null);
  const panelMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hovered, setHovered] = useState(false);

  const openDoorIds = useGameStore((s) => s.openDoorIds);
  const unlockedDoorIds = useGameStore((s) => s.unlockedDoorIds);
  const isOpen = openDoorIds.includes(id);
  const isUnlocked = unlockedDoorIds.includes(id) && !permanentlyLockedMessage;

  const textures = useMemo(() => getTextures(), []);

  // Register collision box aligned with world position & rotation
  useEffect(() => {
    const cos = Math.abs(Math.cos(rotationY));
    const sin = Math.abs(Math.sin(rotationY));
    const worldW = width * cos + thickness * sin;
    const worldD = width * sin + thickness * cos;
    CollisionSystem.registerBox(`door_${id}`, position[0], position[2], worldW + 0.04, worldD + 0.08, !isOpen);
    return () => CollisionSystem.unregister(`door_${id}`);
  }, [id, position, rotationY, width, thickness, isOpen]);

  // Register raycast interaction
  useEffect(() => {
    const targetObj = hitMeshRef.current;
    if (!targetObj) return;

    InteractionSystem.register({
      id,
      object: targetObj,
      maxDistance: 3.4,
      getPrompt: () => {
        const state = useGameStore.getState();
        const unlocked = state.unlockedDoorIds.includes(id) && !permanentlyLockedMessage;
        const opened = state.openDoorIds.includes(id);
        if (permanentlyLockedMessage) {
          return {
            id,
            label,
            sublabel: 'Sealed — Locked',
            kind: 'door',
            locked: true,
          };
        }
        if (!unlocked) {
          const hasKey = requiredKeyId ? state.inventoryIds.includes(requiredKeyId) : false;
          return {
            id,
            label: hasKey ? `Unlock ${label}` : label,
            sublabel: hasKey
              ? `Use ${requiredKeyName ?? 'Key'}`
              : requiredKeyName
                ? `Requires ${requiredKeyName}`
                : 'Locked',
            kind: 'door',
            locked: !hasKey,
          };
        }
        return {
          id,
          label: `${opened ? 'Close' : 'Open'} ${label}`,
          kind: 'door',
          locked: false,
        };
      },
      onInteract: () => {
        const state = useGameStore.getState();
        if (permanentlyLockedMessage) {
          AudioManager.playDoorLocked();
          state.pushNotification(permanentlyLockedMessage, 'warning');
          state.setSubtitle(permanentlyLockedMessage, 4200);
          return;
        }
        const unlocked = state.unlockedDoorIds.includes(id);
        if (!unlocked) {
          if (requiredKeyId && state.inventoryIds.includes(requiredKeyId)) {
            state.unlockDoor(id);
            state.toggleDoorOpen(id, true);
            AudioManager.playDoorOpen(true);
            state.setSubtitle(`Unlocked ${label}.`, 3000);
          } else {
            AudioManager.playDoorLocked();
            state.pushNotification(
              requiredKeyName ? `Locked. Requires ${requiredKeyName}.` : 'This door is locked.',
              'warning'
            );
          }
          return;
        }
        const nextOpen = !state.openDoorIds.includes(id);
        state.toggleDoorOpen(id, nextOpen);
        AudioManager.playDoorOpen(nextOpen);
      },
      onHoverChange: (h) => setHovered(h),
    });

    return () => InteractionSystem.unregister(id);
  }, [id, label, requiredKeyId, requiredKeyName, permanentlyLockedMessage]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (pivotRef.current) {
      const targetAngle = isOpen ? swingDirection * (Math.PI * 0.56) : 0;
      pivotRef.current.rotation.y = THREE.MathUtils.damp(
        pivotRef.current.rotation.y,
        targetAngle,
        7.5,
        dt
      );
    }
    if (panelMatRef.current) {
      const targetEmissive = hovered ? 0.16 : 0;
      panelMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        panelMatRef.current.emissiveIntensity,
        targetEmissive,
        12,
        dt
      );
    }
  });

  const frameColor = isMetalRestricted ? '#2a2d36' : '#322634';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Static Door Frame */}
      <mesh position={[-width / 2 - 0.05, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, height + 0.1, thickness + 0.24]} />
        <meshStandardMaterial color={frameColor} roughness={isMetalRestricted ? 0.45 : 0.72} metalness={isMetalRestricted ? 0.65 : 0.05} />
      </mesh>
      <mesh position={[width / 2 + 0.05, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, height + 0.1, thickness + 0.24]} />
        <meshStandardMaterial color={frameColor} roughness={isMetalRestricted ? 0.45 : 0.72} metalness={isMetalRestricted ? 0.65 : 0.05} />
      </mesh>
      <mesh position={[0, height + 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.2, 0.1, thickness + 0.24]} />
        <meshStandardMaterial color={frameColor} roughness={isMetalRestricted ? 0.45 : 0.72} metalness={isMetalRestricted ? 0.65 : 0.05} />
      </mesh>

      {/* Swinging Hinge Pivot at left jamb */}
      <group ref={pivotRef} position={[-width / 2, 0, 0]}>
        {/* Main door panel (with invisible hit proxy attached to pivot) */}
        <mesh
          ref={hitMeshRef}
          position={[width / 2, height / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width - 0.02, height - 0.02, thickness]} />
          <meshStandardMaterial
            ref={panelMatRef}
            color={isMetalRestricted ? '#444954' : color}
            map={isMetalRestricted ? undefined : textures.doorWood}
            roughness={isMetalRestricted ? 0.42 : 0.68}
            metalness={isMetalRestricted ? 0.72 : 0.04}
            emissive={hovered ? '#E7C75B' : '#000000'}
            emissiveIntensity={0}
          />
        </mesh>

        {/* Decorative Recessed Molding / Hazard Strip */}
        {isMetalRestricted ? (
          <>
            <mesh position={[width / 2, 0.42, thickness / 2 + 0.008]}>
              <planeGeometry args={[width - 0.14, 0.2]} />
              <meshStandardMaterial map={textures.hazardStripe} roughness={0.6} polygonOffset polygonOffsetFactor={-1} />
            </mesh>
            {/* Heavy steel cross-bolts */}
            {[0.8, 1.55, 2.08].map((by) => (
              <mesh key={by} position={[width / 2, by, thickness / 2 + 0.025]} castShadow>
                <boxGeometry args={[width - 0.2, 0.08, 0.04]} />
                <meshStandardMaterial color="#252830" roughness={0.35} metalness={0.85} />
              </mesh>
            ))}
            {/* Observation wire-glass cutout overlay (glows cold from basement behind) */}
            <mesh position={[width / 2, 1.62, thickness / 2 + 0.012]}>
              <planeGeometry args={[0.56, 0.48]} />
              <meshStandardMaterial
                color="#4d6678"
                emissive="#1e3140"
                emissiveIntensity={0.9}
                transparent
                opacity={0.42}
                roughness={0.18}
                metalness={0.2}
              />
            </mesh>
            {/* Wire grille bars over observation window */}
            {[-0.18, 0, 0.18].map((gx) => (
              <mesh key={gx} position={[width / 2 + gx, 1.62, thickness / 2 + 0.022]}>
                <boxGeometry args={[0.018, 0.48, 0.018]} />
                <meshStandardMaterial color="#1f2128" metalness={0.9} roughness={0.3} />
              </mesh>
            ))}
          </>
        ) : (
          <>
            {/* Kick plate */}
            <mesh position={[width / 2, 0.18, thickness / 2 + 0.006]}>
              <boxGeometry args={[width - 0.12, 0.24, 0.01]} />
              <meshStandardMaterial color="#8f7854" roughness={0.38} metalness={0.78} />
            </mesh>
            <mesh position={[width / 2, 0.18, -thickness / 2 - 0.006]}>
              <boxGeometry args={[width - 0.12, 0.24, 0.01]} />
              <meshStandardMaterial color="#8f7854" roughness={0.38} metalness={0.78} />
            </mesh>

            {/* Optional Frosted Glass Window */}
            {hasGlassWindow && (
              <>
                <mesh position={[width / 2, 1.72, thickness / 2 + 0.008]}>
                  <planeGeometry args={[width * 0.46, 0.62]} />
                  <meshPhysicalMaterial
                    color="#d8e3ec"
                    roughness={0.22}
                    metalness={0.05}
                    transparent
                    opacity={0.42}
                    clearcoat={0.8}
                  />
                </mesh>
                <mesh position={[width / 2, 1.72, -thickness / 2 - 0.008]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[width * 0.46, 0.62]} />
                  <meshPhysicalMaterial
                    color="#d8e3ec"
                    roughness={0.22}
                    metalness={0.05}
                    transparent
                    opacity={0.42}
                    clearcoat={0.8}
                  />
                </mesh>
              </>
            )}

            {/* Raised molding lower panel */}
            <mesh position={[width / 2, 0.78, thickness / 2 + 0.01]}>
              <boxGeometry args={[width - 0.34, 0.7, 0.018]} />
              <meshStandardMaterial color="#4e3729" roughness={0.72} />
            </mesh>
            <mesh position={[width / 2, 0.78, -thickness / 2 - 0.01]}>
              <boxGeometry args={[width - 0.34, 0.7, 0.018]} />
              <meshStandardMaterial color="#4e3729" roughness={0.72} />
            </mesh>
          </>
        )}

        {/* Brass / Steel Lever Handle on both sides */}
        {[1, -1].map((side) => (
          <group key={side} position={[width - 0.16, 1.05, side * (thickness / 2 + 0.025)]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.04, 0.04, 0.03, 12]} />
              <meshStandardMaterial
                color={isUnlocked ? '#d9b562' : '#9c5a4b'}
                roughness={0.28}
                metalness={0.88}
              />
            </mesh>
            <mesh position={[-0.06, 0, side * 0.03]} castShadow>
              <boxGeometry args={[0.13, 0.026, 0.026]} />
              <meshStandardMaterial
                color={isUnlocked ? '#d9b562' : '#9c5a4b'}
                roughness={0.25}
                metalness={0.9}
              />
            </mesh>
          </group>
        ))}

        {/* Small lock status indicator plate on doorframe */}
        {!isUnlocked && (
          <mesh position={[width - 0.16, 0.96, thickness / 2 + 0.012]}>
            <cylinderGeometry args={[0.018, 0.018, 0.016, 10]} />
            <meshStandardMaterial color="#1f1f24" metalness={0.8} roughness={0.3} />
          </mesh>
        )}
      </group>
    </group>
  );
}
