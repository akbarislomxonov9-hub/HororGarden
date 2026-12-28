import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';

const _lookAt = new THREE.Vector3();

/**
 * Drives real 3D camera choreography for:
 * - Intro sequence: night exterior approach to Sunflower Kindergarten
 * - Main Menu: slow atmospheric dolly across Reception desk, clock, sign, and dark corridor
 * - Cutscenes: First Sunny, First Pip, First Mimi, First Giant, Underground Discovery, and 3 Endings
 */
export function CinematicCamera() {
  const { camera } = useThree();
  const phase = useGameStore((s) => s.phase);
  const activeCutscene = useGameStore((s) => s.activeCutscene);
  const introTimeRef = useRef(0);
  const csTimeRef = useRef(0);

  useEffect(() => {
    if (phase === 'intro') introTimeRef.current = 0;
  }, [phase]);

  useEffect(() => {
    if (activeCutscene) csTimeRef.current = 0;
  }, [activeCutscene]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (phase === 'intro') {
      introTimeRef.current += dt;
      const p = THREE.MathUtils.clamp(introTimeRef.current / 8.5, 0, 1);
      const ease = p * p * (3 - 2 * p);
      camera.position.set(
        Math.sin(p * Math.PI) * 1.4,
        THREE.MathUtils.lerp(4.4, 2.0, ease),
        THREE.MathUtils.lerp(24.5, 13.0, ease)
      );
      _lookAt.set(0, THREE.MathUtils.lerp(3.2, 2.2, ease), 10);
      camera.lookAt(_lookAt);

      if (introTimeRef.current >= 8.8) {
        useGameStore.getState().skipIntro();
      }
      return;
    }

    if (phase === 'cinematic' && activeCutscene) {
      csTimeRef.current += dt;
      const p = THREE.MathUtils.clamp(csTimeRef.current / 3.8, 0, 1);
      const ease = p * p * (3 - 2 * p);

      switch (activeCutscene) {
        case 'first_sunny':
          camera.position.set(-8.2, 1.5, THREE.MathUtils.lerp(-6.2, -8.1, ease));
          _lookAt.set(-5.4, 1.45, -10.5);
          break;
        case 'first_pip':
          camera.position.set(-10.2, 1.05, THREE.MathUtils.lerp(-5.8, -6.9, ease));
          _lookAt.set(-10.6, 0.65, -9.2);
          break;
        case 'first_mimi':
          camera.position.set(-15.5, 1.15, THREE.MathUtils.lerp(-0.4, -1.6, ease));
          _lookAt.set(-17.8, 0.75, -0.4);
          break;
        case 'first_giant':
          camera.position.set(0.5, 1.65, -3.5);
          _lookAt.set(-6.5, 2.1, -1.6);
          break;
        case 'underground_discovery':
          camera.position.set(-14.2, 1.85, -1.6);
          _lookAt.set(-19.2, 1.35, -3.4);
          break;
        case 'ending_escape':
          camera.position.set(0, THREE.MathUtils.lerp(2.0, 4.6, ease), THREE.MathUtils.lerp(12.8, 25.0, ease));
          _lookAt.set(0, 2.8, 10);
          break;
        case 'ending_truth':
          camera.position.set(Math.sin(p * Math.PI) * 2.2, 1.9, THREE.MathUtils.lerp(7.5, 4.2, ease));
          _lookAt.set(-0.6, 2.2, 0.2);
          break;
        case 'ending_secret':
          camera.position.set(-16.2 + Math.sin(p * Math.PI) * 1.4, 1.6, -1.6);
          _lookAt.set(-19.2, 1.35, -3.4);
          break;
        default:
          camera.position.set(0, 1.8, 6.5);
          _lookAt.set(0, 1.4, 0);
      }
      camera.lookAt(_lookAt);

      if (csTimeRef.current >= 4.2) {
        useGameStore.getState().endCutscene();
      }
      return;
    }

    if (phase === 'main_menu' || phase === 'loading') {
      camera.position.set(
        2.9 + Math.sin(t * 0.18) * 1.15,
        1.82 + Math.sin(t * 0.25) * 0.08,
        8.65 + Math.cos(t * 0.14) * 0.45
      );
      _lookAt.set(-0.85 + Math.sin(t * 0.12) * 0.35, 1.42, 2.8);
      camera.lookAt(_lookAt);
    }
  });

  return null;
}
