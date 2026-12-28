import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { CollisionSystem } from '../../systems/CollisionSystem';
import { InteractionSystem, InteractableTarget } from '../../systems/InteractionSystem';
import { AudioManager } from '../../systems/AudioManager';
import { HorrorEventDirector } from '../../systems/HorrorEventDirector';
import { ROOMS } from '../../data/chapters';

const STAND_HEIGHT = 1.62;
const CROUCH_HEIGHT = 1.02;
const PLAYER_RADIUS = 0.36;

// Pre-allocated math helpers
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camCenter = new THREE.Vector2(0, 0);
const _spotTargetPos = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export function PlayerController() {
  const { camera, gl, scene } = useThree();
  const phase = useGameStore((s) => s.phase);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const pendingTeleport = useGameStore((s) => s.pendingTeleport);
  const clearPendingTeleport = useGameStore((s) => s.clearPendingTeleport);

  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const posRef = useRef({ x: 0, z: 8.2 });
  const velRef = useRef({ x: 0, z: 0 });
  const eyeYRef = useRef(STAND_HEIGHT);
  const bobPhaseRef = useRef(0);
  const stepAccumRef = useRef(0);
  const rayTimerRef = useRef(0);
  const transformSyncRef = useRef(0);
  const hoveredTargetRef = useRef<InteractableTarget | null>(null);
  const isDraggingRef = useRef(false);
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const beamConeRef = useRef<THREE.Mesh>(null);
  // Look-behind -> look-back-forward ghost scare state machine
  const turnStateRef = useRef<{
    phase: 'idle' | 'looked_back';
    refYaw: number;
    turnedBackAt: number;
    cooldownUntil: number;
  }>({ phase: 'idle', refYaw: 0, turnedBackAt: 0, cooldownUntil: 8 });

  useEffect(() => {
    const target = spotTargetRef.current;
    scene.add(target);
    return () => {
      scene.remove(target);
    };
  }, [scene]);

  useEffect(() => {
    if (!pendingTeleport) return;
    posRef.current.x = pendingTeleport.position[0];
    posRef.current.z = pendingTeleport.position[2];
    yawRef.current = pendingTeleport.yaw;
    pitchRef.current = 0;
    velRef.current.x = 0;
    velRef.current.z = 0;
    eyeYRef.current = STAND_HEIGHT;
    turnStateRef.current.refYaw = pendingTeleport.yaw;
    turnStateRef.current.phase = 'idle';
    clearPendingTeleport();
  }, [pendingTeleport, clearPendingTeleport]);

  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState();
      const binds = store.settings.keyBindings;

      if (e.code === binds.inventory && (store.phase === 'playing' || store.phase === 'interaction')) {
        e.preventDefault();
        if (store.activeOverlay === 'inventory') store.setActiveOverlay('none');
        else store.setActiveOverlay('inventory');
        return;
      }
      if (e.code === binds.journal && (store.phase === 'playing' || store.phase === 'interaction')) {
        e.preventDefault();
        if (store.activeOverlay === 'journal') store.setActiveOverlay('none');
        else store.setActiveOverlay('journal');
        return;
      }
      if (e.code === binds.pause) {
        if (store.activeOverlay !== 'none' && store.phase === 'interaction') {
          store.setActiveOverlay('none');
        } else if (store.phase === 'playing') {
          store.pauseGame();
        } else if (store.phase === 'paused' && store.activeOverlay === 'none') {
          store.resumeGame();
        }
        return;
      }

      if (store.phase === 'cinematic' && e.code === 'Space') {
        store.endCutscene();
        return;
      }

      if (store.phase !== 'playing') return;

      keysRef.current[e.code] = true;

      if (e.code === binds.crouch && !e.repeat && !store.isHiding) {
        store.setCrouching(!store.isCrouching);
      }
      if (e.code === binds.flashlight && !e.repeat) {
        store.toggleFlashlight();
      }
      if (e.code === binds.companion && !e.repeat) {
        store.cycleCompanionCommand();
      }
      if (e.code === binds.interact && !e.repeat) {
        if (store.isHiding) {
          store.toggleHiding(null);
        } else if (hoveredTargetRef.current) {
          hoveredTargetRef.current.onInteract();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      const store = useGameStore.getState();
      if (store.phase !== 'playing') return;
      const locked = document.pointerLockElement === dom;
      if (!locked && !isDraggingRef.current) return;

      const sens = 0.0022 * store.settings.mouseSensitivity;
      const invert = store.settings.invertMouse ? -1 : 1;
      yawRef.current -= e.movementX * sens;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - e.movementY * sens * invert,
        -Math.PI * (store.isHiding ? 0.25 : 0.44),
        Math.PI * (store.isHiding ? 0.25 : 0.44)
      );
    };

    const onMouseDown = () => {
      const store = useGameStore.getState();
      if (store.phase !== 'playing') return;
      AudioManager.unlock();
      isDraggingRef.current = true;
      if (document.pointerLockElement !== dom && dom.requestPointerLock) {
        try {
          dom.requestPointerLock();
        } catch {
          // Fallback to drag-look inside restricted iframes
        }
      }
    };

    const onMouseUp = () => {
      isDraggingRef.current = false;
    };

    const onPointerLockChange = () => {
      useGameStore.getState().setPointerLocked(document.pointerLockElement === dom);
    };

    const onBlur = () => {
      keysRef.current = {};
      isDraggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('blur', onBlur);
    };
  }, [gl]);

  useEffect(() => {
    const handler = () => {
      const store = useGameStore.getState();
      if (store.phase !== 'playing') return;
      if (store.isHiding) store.toggleHiding(null);
      else if (hoveredTargetRef.current) hoveredTargetRef.current.onInteract();
    };
    window.addEventListener('kg-mobile-interact', handler);
    return () => window.removeEventListener('kg-mobile-interact', handler);
  }, []);

  useFrame((state, delta) => {
    const store = useGameStore.getState();
    const dt = Math.min(delta, 0.05);

    if (store.phase !== 'playing') {
      if (hoveredTargetRef.current) {
        hoveredTargetRef.current.onHoverChange?.(false);
        hoveredTargetRef.current = null;
      }
      return;
    }

    // Drain flashlight battery slowly while active
    if (store.flashlightOn) {
      store.drainBattery(dt * 0.28);
    }

    // Subtle Horror Event Director scheduler
    HorrorEventDirector.tick(
      state.clock.elapsedTime,
      store.currentRoom,
      store.solvedPuzzleIds.length,
      (msg) => store.setSubtitle(msg, 3800),
      () => store.toggleRoomLight(store.currentRoom)
    );

    // Random sudden room jumpscare inside any room (cooldown-gated)
    if (
      !store.blackoutActive &&
      !store.activeScare &&
      !store.activeChallenge &&
      !store.isHiding &&
      HorrorEventDirector.shouldTriggerRoomRandomScare(state.clock.elapsedTime, store.currentRoom)
    ) {
      store.triggerScare('random_pop', {
        durationMs: 1000,
        heavy: false,
      });
    }

    // Mobile touch-look delta
    const look = store.consumeMobileLookDelta();
    if (look.dx !== 0 || look.dy !== 0) {
      const sens = 0.004 * store.settings.mouseSensitivity;
      const invert = store.settings.invertMouse ? -1 : 1;
      yawRef.current -= look.dx * sens;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - look.dy * sens * invert,
        -Math.PI * 0.44,
        Math.PI * 0.44
      );
    }

    if (!store.isHiding) {
      const binds = store.settings.keyBindings;
      const keys = keysRef.current;
      let inFwd = 0;
      let inRight = 0;
      if (keys[binds.forward] || keys['ArrowUp']) inFwd += 1;
      if (keys[binds.backward] || keys['ArrowDown']) inFwd -= 1;
      if (keys[binds.right] || keys['ArrowRight']) inRight += 1;
      if (keys[binds.left] || keys['ArrowLeft']) inRight -= 1;

      inFwd -= store.mobileInput.moveY;
      inRight += store.mobileInput.moveX;

      const crouching = store.isCrouching;
      const running = Boolean(keys[binds.run] || keys['ShiftRight']) && !crouching && inFwd > 0.1;
      if (store.isRunning !== running) store.setRunning(running);

      const maxSpeed = crouching ? 1.9 : running ? 5.15 : 3.2;

      _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
      _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));
      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_forward, inFwd);
      _moveDir.addScaledVector(_right, inRight);
      if (_moveDir.lengthSq() > 1) _moveDir.normalize();

      const accel = _moveDir.lengthSq() > 0.01 ? 12 : 10;
      velRef.current.x = THREE.MathUtils.damp(velRef.current.x, _moveDir.x * maxSpeed, accel, dt);
      velRef.current.z = THREE.MathUtils.damp(velRef.current.z, _moveDir.z * maxSpeed, accel, dt);

      posRef.current.x += velRef.current.x * dt;
      posRef.current.z += velRef.current.z * dt;

      CollisionSystem.resolveCircle(posRef.current, PLAYER_RADIUS);

      // Expanded bounds covering Underground Facility (-21.0 .. +12.6)
      posRef.current.x = THREE.MathUtils.clamp(posRef.current.x, -21.0, 12.6);
      posRef.current.z = THREE.MathUtils.clamp(posRef.current.z, -12.6, 9.6);

      const speed = Math.hypot(velRef.current.x, velRef.current.z);
      const targetY = crouching ? CROUCH_HEIGHT : STAND_HEIGHT;
      eyeYRef.current = THREE.MathUtils.damp(eyeYRef.current, targetY, 9, dt);

      let bobOffset = 0;
      if (speed > 0.35) {
        bobPhaseRef.current += dt * (running ? 11.2 : crouching ? 5.2 : 7.8);
        bobOffset = Math.sin(bobPhaseRef.current) * (running ? 0.055 : 0.028);
        stepAccumRef.current += dt * speed;
        if (stepAccumRef.current >= (running ? 1.85 : crouching ? 1.15 : 1.45)) {
          stepAccumRef.current = 0;
          AudioManager.playFootstep(running, crouching);
        }
      } else {
        stepAccumRef.current = 0.6;
      }

      camera.position.set(posRef.current.x, eyeYRef.current + bobOffset, posRef.current.z);
    } else {
      // Quiet peek height while inside a locker
      camera.position.set(posRef.current.x, 1.42, posRef.current.z);
    }

    const shakeAmt =
      store.suzyPenaltyStage === 'suzy_attack' ? 0.075 : store.activeScare ? 0.045 : 0;
    const shakeX = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
    const shakeY = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
    _euler.set(pitchRef.current + shakeY, yawRef.current + shakeX, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);

    // Look-behind -> look-back-forward double scare detector
    const nowT = state.clock.elapsedTime;
    const ts = turnStateRef.current;
    const angleDiff = (a: number, b: number) => {
      let d = ((a - b + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d);
    };

    if (!store.blackoutActive && !store.isHiding && !store.activeChallenge && nowT >= ts.cooldownUntil) {
      const deltaFromRef = angleDiff(yawRef.current, ts.refYaw);
      if (ts.phase === 'idle') {
        if (deltaFromRef >= 2.0) {
          // Player turned ~115+ degrees behind!
          ts.phase = 'looked_back';
          ts.turnedBackAt = nowT;
          ts.cooldownUntil = nowT + 1.4;
          HorrorEventDirector.markScareNow(nowT);
          store.triggerScare('look_back', {
            imageIndex: Math.random() > 0.5 ? 2 : 0,
            durationMs: 1050,
            heavy: false,
          });
        } else if (Math.hypot(velRef.current.x, velRef.current.z) > 1.8 && deltaFromRef < 0.6) {
          // Slowly align forward reference while walking straight
          ts.refYaw = yawRef.current;
        }
      } else if (ts.phase === 'looked_back') {
        if (nowT - ts.turnedBackAt > 14) {
          ts.phase = 'idle';
          ts.refYaw = yawRef.current;
        } else if (deltaFromRef <= 0.95 && nowT - ts.turnedBackAt > 0.85) {
          // Player looked behind AND turned BACK forward -> HUGE SUZY SMILING SCARE + UZBEK CHALLENGE!
          ts.phase = 'idle';
          ts.refYaw = yawRef.current;
          ts.cooldownUntil = nowT + 18;
          HorrorEventDirector.markScareNow(nowT);
          store.triggerScare('return_front', {
            imageIndex: 1,
            durationMs: 1450,
            heavy: true,
          });
          window.setTimeout(() => {
            const st = useGameStore.getState();
            if (st.phase === 'playing') {
              st.startGhostChallenge(yawRef.current);
            }
          }, 1520);
        }
      }
    }

    // Live check for active Uzbek ghost challenge (freeze / lights_off / crouch / turn_away)
    if (store.activeChallenge) {
      const movingNow = Math.hypot(velRef.current.x, velRef.current.z) > 0.45;
      store.tickGhostChallenge(dt, movingNow, yawRef.current);
    }

    // Flashlight with low-battery flicker
    const lowBatFlicker =
      store.flashlightBattery < 16 && Math.sin(state.clock.elapsedTime * 29) > 0.6 ? 0.3 : 1.0;
    const beamActive =
      !store.blackoutActive && store.flashlightOn && !store.isHiding && store.flashlightBattery > 0.5;

    if (spotRef.current) {
      camera.getWorldDirection(_forward);
      spotRef.current.position.copy(camera.position).addScaledVector(_right, 0.16);
      spotRef.current.position.y -= 0.12;
      _spotTargetPos.copy(camera.position).addScaledVector(_forward, 6);
      spotTargetRef.current.position.copy(_spotTargetPos);
      spotRef.current.intensity = beamActive ? 14 * lowBatFlicker : 0;
    }
    if (beamConeRef.current) {
      beamConeRef.current.visible = beamActive;
      if (beamActive) {
        camera.getWorldDirection(_forward);
        beamConeRef.current.position.copy(camera.position).addScaledVector(_forward, 1.4);
        beamConeRef.current.quaternion.copy(camera.quaternion);
        beamConeRef.current.rotateX(Math.PI / 2);
      }
    }

    // Center-screen interaction raycaster (~20 Hz)
    rayTimerRef.current += dt;
    if (rayTimerRef.current >= 0.05) {
      rayTimerRef.current = 0;
      if (store.isHiding) {
        store.setActivePrompt({
          id: 'exit_locker',
          label: 'Shkafdan chiqish',
          sublabel: 'Gigantdan yashiringansiz',
          kind: 'hide',
        });
      } else {
        const list = InteractionSystem.getRaycastObjects();
        _raycaster.setFromCamera(_camCenter, camera);
        _raycaster.far = 3.9;
        const hits = _raycaster.intersectObjects(list, true);

        let found: InteractableTarget | null = null;
        for (const hit of hits) {
          const candidate = InteractionSystem.findTargetFromObject(hit.object);
          if (candidate && hit.distance <= candidate.maxDistance) {
            found = candidate;
            break;
          }
        }

        if (hoveredTargetRef.current !== found) {
          hoveredTargetRef.current?.onHoverChange?.(false);
          found?.onHoverChange?.(true);
          hoveredTargetRef.current = found;
        }
        store.setActivePrompt(found ? found.getPrompt() : null);
      }
    }

    transformSyncRef.current += dt;
    if (transformSyncRef.current >= 0.25) {
      transformSyncRef.current = 0;
      const px = posRef.current.x;
      const pz = posRef.current.z;
      for (const r of ROOMS) {
        if (px >= r.bounds.minX && px <= r.bounds.maxX && pz >= r.bounds.minZ && pz <= r.bounds.maxZ) {
          store.setCurrentRoom(r.id);
          break;
        }
      }
      store.updatePlayerTransform([px, 0, pz], yawRef.current);
    }
  });

  if (phase === 'intro' || phase === 'main_menu' || phase === 'loading' || phase === 'cinematic' || phase === 'ending') {
    return null;
  }

  return (
    <>
      <spotLight
        ref={spotRef}
        target={spotTargetRef.current}
        color="#ffefc9"
        intensity={flashlightOn ? 14 : 0}
        distance={22}
        angle={0.48}
        penumbra={0.62}
        decay={1.6}
      />
      <mesh ref={beamConeRef} visible={flashlightOn}>
        <coneGeometry args={[0.75, 2.8, 16, 1, true]} />
        <meshBasicMaterial color="#EFCB9A" transparent opacity={0.035} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}
