import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CharacterId, CharacterMotionState, FacialExpression } from '../../types/game';

export interface CharacterModelProps {
  id: CharacterId;
  position: [number, number, number];
  rotationY?: number;
  expression?: FacialExpression;
  motionState?: CharacterMotionState;
  lookAtPlayer?: boolean;
  /** Reserved for Part 2 GLTF/GLB modular asset replacement */
  modelUrl?: string;
}

const _targetVec = new THREE.Vector3();
const _worldPos = new THREE.Vector3();

interface FaceRigRefs {
  leftPupil: React.RefObject<THREE.Mesh | null>;
  rightPupil: React.RefObject<THREE.Mesh | null>;
  leftLid: React.RefObject<THREE.Mesh | null>;
  rightLid: React.RefObject<THREE.Mesh | null>;
  leftBrow: React.RefObject<THREE.Mesh | null>;
  rightBrow: React.RefObject<THREE.Mesh | null>;
  mouth: React.RefObject<THREE.Mesh | null>;
}

const EXPRESSION_PRESETS: Record<
  FacialExpression,
  { browTilt: number; browY: number; mouthScaleY: number; mouthRotZ: number; mouthY: number; lidBase: number }
> = {
  neutral: { browTilt: 0, browY: 0.095, mouthScaleY: 0.45, mouthRotZ: 0, mouthY: -0.075, lidBase: 0.08 },
  happy: { browTilt: -0.14, browY: 0.115, mouthScaleY: 1.0, mouthRotZ: 0, mouthY: -0.07, lidBase: 0.02 },
  sad: { browTilt: 0.28, browY: 0.088, mouthScaleY: -0.8, mouthRotZ: 0, mouthY: -0.095, lidBase: 0.28 },
  curious: { browTilt: -0.25, browY: 0.125, mouthScaleY: 0.35, mouthRotZ: 0.12, mouthY: -0.075, lidBase: 0.0 },
  confused: { browTilt: 0.35, browY: 0.1, mouthScaleY: 0.3, mouthRotZ: -0.18, mouthY: -0.085, lidBase: 0.18 },
  surprised: { browTilt: -0.05, browY: 0.145, mouthScaleY: 1.45, mouthRotZ: 0, mouthY: -0.085, lidBase: 0.0 },
  worried: { browTilt: 0.32, browY: 0.11, mouthScaleY: -0.5, mouthRotZ: 0, mouthY: -0.092, lidBase: 0.12 },
  suspicious: { browTilt: -0.32, browY: 0.072, mouthScaleY: 0.25, mouthRotZ: 0.08, mouthY: -0.08, lidBase: 0.45 },
};

function useCharacterFaceRig(
  refs: FaceRigRefs,
  headRef: React.RefObject<THREE.Group | null>,
  rootRef: React.RefObject<THREE.Group | null>,
  expression: FacialExpression,
  lookAtPlayer: boolean,
  baseRotY: number,
  seed: number,
  isTalking: boolean
) {
  const { camera } = useThree();
  const blinkTimer = useRef(2 + seed);
  const blinkAmount = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const preset = EXPRESSION_PRESETS[expression];

    // Natural periodic blinking
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkTimer.current = 2.6 + ((Math.sin(t * 13 + seed) + 1) * 1.4);
      blinkAmount.current = 1.0;
    } else {
      blinkAmount.current = THREE.MathUtils.damp(blinkAmount.current, 0, 14, dt);
    }

    const lidScale = Math.max(0.05, Math.min(1, preset.lidBase + blinkAmount.current));
    if (refs.leftLid.current) refs.leftLid.current.scale.y = lidScale;
    if (refs.rightLid.current) refs.rightLid.current.scale.y = lidScale;

    // Eyebrows
    if (refs.leftBrow.current) {
      refs.leftBrow.current.rotation.z = THREE.MathUtils.damp(
        refs.leftBrow.current.rotation.z,
        preset.browTilt,
        8,
        dt
      );
      refs.leftBrow.current.position.y = THREE.MathUtils.damp(
        refs.leftBrow.current.position.y,
        preset.browY,
        8,
        dt
      );
    }
    if (refs.rightBrow.current) {
      const asym = expression === 'confused' || expression === 'curious' ? -0.1 : 1;
      refs.rightBrow.current.rotation.z = THREE.MathUtils.damp(
        refs.rightBrow.current.rotation.z,
        -preset.browTilt * asym,
        8,
        dt
      );
      refs.rightBrow.current.position.y = THREE.MathUtils.damp(
        refs.rightBrow.current.position.y,
        preset.browY,
        8,
        dt
      );
    }

    // Mouth / jaw talking animation
    if (refs.mouth.current) {
      const talkOsc = isTalking ? Math.sin(t * 11) * 0.45 + 0.55 : 1;
      refs.mouth.current.scale.y = THREE.MathUtils.damp(
        refs.mouth.current.scale.y,
        preset.mouthScaleY * talkOsc,
        10,
        dt
      );
      refs.mouth.current.rotation.z = THREE.MathUtils.damp(
        refs.mouth.current.rotation.z,
        preset.mouthRotZ,
        8,
        dt
      );
      refs.mouth.current.position.y = THREE.MathUtils.damp(
        refs.mouth.current.position.y,
        preset.mouthY,
        8,
        dt
      );
    }

    // Subtle head tracking + eerie tilt toward player
    if (headRef.current && rootRef.current) {
      let targetYaw = 0;
      let targetPitch = 0;
      let eyeX = 0;
      let eyeY = 0;

      if (lookAtPlayer) {
        rootRef.current.getWorldPosition(_worldPos);
        _targetVec.copy(camera.position).sub(_worldPos);
        const dist = _targetVec.length();
        if (dist < 11) {
          const worldAngle = Math.atan2(_targetVec.x, _targetVec.z);
          let relYaw = worldAngle - baseRotY;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          targetYaw = THREE.MathUtils.clamp(relYaw, -0.75, 0.75);
          targetPitch = THREE.MathUtils.clamp(-(_targetVec.y - 1.35) * 0.12, -0.25, 0.25);
          eyeX = THREE.MathUtils.clamp(relYaw * 0.04, -0.024, 0.024);
          eyeY = THREE.MathUtils.clamp(-targetPitch * 0.06, -0.015, 0.015);
        }
      }

      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, targetYaw, 3.2, dt);
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, targetPitch, 3.2, dt);
      headRef.current.rotation.z =
        Math.sin(t * 0.8 + seed) * 0.045 + (expression === 'curious' ? 0.12 : expression === 'suspicious' ? -0.08 : 0);

      if (refs.leftPupil.current && refs.rightPupil.current) {
        refs.leftPupil.current.position.x = THREE.MathUtils.damp(refs.leftPupil.current.position.x, -0.08 + eyeX, 10, dt);
        refs.rightPupil.current.position.x = THREE.MathUtils.damp(refs.rightPupil.current.position.x, 0.08 + eyeX, 10, dt);
        refs.leftPupil.current.position.y = THREE.MathUtils.damp(refs.leftPupil.current.position.y, 0.02 + eyeY, 10, dt);
        refs.rightPupil.current.position.y = THREE.MathUtils.damp(refs.rightPupil.current.position.y, 0.02 + eyeY, 10, dt);
      }
    }
  });
}

/**
 * Shared Stylized Mascot Facial Rig (eyes, tracking pupils, eyelids, brows, expressive mouth).
 */
function StylizedFace({
  refs,
  browColor,
  lidColor,
  eyeSize = 0.052,
  pupilColor = '#171820',
  mouthColor = '#2c1e26',
  zOffset = 0.24,
}: {
  refs: FaceRigRefs;
  browColor: string;
  lidColor: string;
  eyeSize?: number;
  pupilColor?: string;
  mouthColor?: string;
  zOffset?: number;
}) {
  return (
    <group position={[0, 0, zOffset]}>
      {/* Sclera */}
      <mesh position={[-0.08, 0.02, 0]}>
        <sphereGeometry args={[eyeSize, 16, 16]} />
        <meshStandardMaterial color="#f5efe4" roughness={0.2} metalness={0.0} />
      </mesh>
      <mesh position={[0.08, 0.02, 0]}>
        <sphereGeometry args={[eyeSize, 16, 16]} />
        <meshStandardMaterial color="#f5efe4" roughness={0.2} metalness={0.0} />
      </mesh>

      {/* Tracking Pupils */}
      <mesh ref={refs.leftPupil} position={[-0.08, 0.02, eyeSize * 0.72]}>
        <sphereGeometry args={[eyeSize * 0.5, 12, 12]} />
        <meshStandardMaterial color={pupilColor} roughness={0.12} metalness={0.15} />
      </mesh>
      <mesh ref={refs.rightPupil} position={[0.08, 0.02, eyeSize * 0.72]}>
        <sphereGeometry args={[eyeSize * 0.5, 12, 12]} />
        <meshStandardMaterial color={pupilColor} roughness={0.12} metalness={0.15} />
      </mesh>

      {/* Blinking Eyelids */}
      <mesh ref={refs.leftLid} position={[-0.08, 0.048, eyeSize * 0.65]} scale={[1, 0.08, 1]}>
        <boxGeometry args={[eyeSize * 2.1, eyeSize * 1.9, eyeSize * 0.85]} />
        <meshStandardMaterial color={lidColor} roughness={0.78} />
      </mesh>
      <mesh ref={refs.rightLid} position={[0.08, 0.048, eyeSize * 0.65]} scale={[1, 0.08, 1]}>
        <boxGeometry args={[eyeSize * 2.1, eyeSize * 1.9, eyeSize * 0.85]} />
        <meshStandardMaterial color={lidColor} roughness={0.78} />
      </mesh>

      {/* Eyebrows */}
      <mesh ref={refs.leftBrow} position={[-0.082, 0.095, eyeSize * 0.4]}>
        <boxGeometry args={[0.09, 0.02, 0.028]} />
        <meshStandardMaterial color={browColor} roughness={0.8} />
      </mesh>
      <mesh ref={refs.rightBrow} position={[0.082, 0.095, eyeSize * 0.4]}>
        <boxGeometry args={[0.09, 0.02, 0.028]} />
        <meshStandardMaterial color={browColor} roughness={0.8} />
      </mesh>

      {/* Expressive Mouth */}
      <mesh ref={refs.mouth} position={[0, -0.075, 0.015]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.068, 0.013, 8, 18, Math.PI]} />
        <meshStandardMaterial color={mouthColor} roughness={0.55} />
      </mesh>
    </group>
  );
}

/* ============================== SUNNY ============================== */
export function SunnyCharacter({
  position,
  rotationY = 0,
  expression = 'happy',
  motionState = 'idle',
  lookAtPlayer = true,
}: Omit<CharacterModelProps, 'id'>) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const petalRingRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftPupil = useRef<THREE.Mesh>(null);
  const rightPupil = useRef<THREE.Mesh>(null);
  const leftLid = useRef<THREE.Mesh>(null);
  const rightLid = useRef<THREE.Mesh>(null);
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);

  useCharacterFaceRig(
    { leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth },
    headRef,
    rootRef,
    expression,
    lookAtPlayer,
    rotationY,
    0.4,
    motionState === 'talk'
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 1.9) * 0.025;
      bodyRef.current.rotation.z = Math.sin(t * 1.1) * 0.02;
    }
    if (petalRingRef.current) {
      petalRingRef.current.rotation.z = Math.sin(t * 0.7) * 0.06;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = 0.25 + Math.sin(t * 1.4) * 0.06;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z =
        motionState === 'wave' ? -2.2 + Math.sin(t * 5) * 0.28 : -0.25 - Math.sin(t * 1.4) * 0.06;
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      {/* Grounded contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.48, 24]} />
        <meshBasicMaterial color="#0b0b0f" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Boots (planted at y=0) */}
        {[-0.14, 0.14].map((x) => (
          <group key={x} position={[x, 0.07, 0.02]}>
            <mesh castShadow>
              <boxGeometry args={[0.16, 0.14, 0.24]} />
              <meshStandardMaterial color="#593c26" roughness={0.62} />
            </mesh>
            {/* Leg stem */}
            <mesh position={[0, 0.26, -0.02]} castShadow>
              <cylinderGeometry args={[0.065, 0.07, 0.44, 12]} />
              <meshStandardMaterial color="#5b8851" roughness={0.82} />
            </mesh>
          </group>
        ))}

        {/* Leafy overalls torso */}
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.3, 0.66, 16]} />
          <meshStandardMaterial color="#78A96C" roughness={0.88} />
        </mesh>
        {/* Inner sunny yellow shirt & bow tie */}
        <mesh position={[0, 1.06, 0.16]} castShadow>
          <boxGeometry args={[0.26, 0.26, 0.14]} />
          <meshStandardMaterial color="#E7C75B" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.13, 0.24]} castShadow>
          <boxGeometry args={[0.16, 0.07, 0.05]} />
          <meshStandardMaterial color="#D99054" roughness={0.55} />
        </mesh>
        {/* Overalls gold buttons */}
        {[-0.09, 0.09].map((bx) => (
          <mesh key={bx} position={[bx, 0.96, 0.255]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.025, 12]} />
            <meshStandardMaterial color="#e0b94b" metalness={0.75} roughness={0.28} />
          </mesh>
        ))}

        {/* Leaf collar */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.21, 1.2, Math.sin(a) * 0.21]}
              rotation={[0.45, -a, 0]}
              castShadow
            >
              <coneGeometry args={[0.09, 0.24, 5]} />
              <meshStandardMaterial color="#629457" roughness={0.85} />
            </mesh>
          );
        })}

        {/* Arms */}
        <group ref={leftArmRef} position={[-0.31, 1.08, 0]}>
          <mesh position={[-0.05, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.36, 8, 12]} />
            <meshStandardMaterial color="#78A96C" roughness={0.88} />
          </mesh>
          <mesh position={[-0.05, -0.46, 0]} castShadow>
            <sphereGeometry args={[0.085, 12, 12]} />
            <meshStandardMaterial color="#E7C75B" roughness={0.62} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.31, 1.08, 0]}>
          <mesh position={[0.05, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.36, 8, 12]} />
            <meshStandardMaterial color="#78A96C" roughness={0.88} />
          </mesh>
          <mesh position={[0.05, -0.46, 0]} castShadow>
            <sphereGeometry args={[0.085, 12, 12]} />
            <meshStandardMaterial color="#E7C75B" roughness={0.62} />
          </mesh>
        </group>

        {/* Head with sunflower petal crown */}
        <group ref={headRef} position={[0, 1.48, 0]}>
          <group ref={petalRingRef}>
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.31, Math.sin(a) * 0.31, -0.04]}
                  rotation={[0, 0, a - Math.PI / 2]}
                  castShadow
                >
                  <boxGeometry args={[0.13, 0.28, 0.06]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#E7C75B' : '#d8b447'} roughness={0.72} />
                </mesh>
              );
            })}
          </group>

          {/* Warm face disc */}
          <mesh castShadow>
            <cylinderGeometry args={[0.255, 0.255, 0.22, 24]} />
            <meshStandardMaterial color="#e8be66" roughness={0.68} />
          </mesh>
          {/* Side rotation alignment */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <sphereGeometry args={[0.25, 22, 18]} />
            <meshStandardMaterial color="#edd07a" roughness={0.66} />
          </mesh>

          {/* Rosy cheeks */}
          {[-0.145, 0.145].map((cx) => (
            <mesh key={cx} position={[cx, -0.035, 0.225]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color="#D99054" roughness={0.8} transparent opacity={0.65} />
            </mesh>
          ))}

          <StylizedFace
            refs={{ leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth }}
            browColor="#5e3e1e"
            lidColor="#d5b052"
            zOffset={0.225}
          />
        </group>
      </group>
    </group>
  );
}

/* ============================== BUNNY ============================== */
export function BunnyCharacter({
  position,
  rotationY = 0,
  expression = 'curious',
  motionState = 'idle',
  lookAtPlayer = true,
}: Omit<CharacterModelProps, 'id'>) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const leftPupil = useRef<THREE.Mesh>(null);
  const rightPupil = useRef<THREE.Mesh>(null);
  const leftLid = useRef<THREE.Mesh>(null);
  const rightLid = useRef<THREE.Mesh>(null);
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);

  useCharacterFaceRig(
    { leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth },
    headRef,
    rootRef,
    expression,
    lookAtPlayer,
    rotationY,
    2.1,
    motionState === 'talk'
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.abs(Math.sin(t * 1.4)) * 0.022;
      bodyRef.current.rotation.y = Math.sin(t * 0.65) * 0.04;
    }
    if (leftEarRef.current) {
      leftEarRef.current.rotation.x = 0.08 + Math.sin(t * 2.1) * 0.07;
      leftEarRef.current.rotation.z = 0.14;
    }
    if (rightEarRef.current) {
      rightEarRef.current.rotation.x = -0.05 + Math.sin(t * 2.1 + 1.2) * 0.09;
      rightEarRef.current.rotation.z = -0.22; // Iconic floppy right ear
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.48, 24]} />
        <meshBasicMaterial color="#0b0b0f" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Big rabbit feet */}
        {[-0.14, 0.14].map((x) => (
          <group key={x} position={[x, 0.06, 0.05]}>
            <mesh castShadow>
              <boxGeometry args={[0.16, 0.12, 0.3]} />
              <meshStandardMaterial color="#5e3e86" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.25, -0.05]} castShadow>
              <cylinderGeometry args={[0.07, 0.075, 0.42, 12]} />
              <meshStandardMaterial color="#7954A8" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Tail puff */}
        <mesh position={[0, 0.62, -0.28]} castShadow>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshStandardMaterial color="#e8dff2" roughness={0.95} />
        </mesh>

        {/* Torso + vintage purple vest */}
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.23, 0.38, 10, 16]} />
          <meshStandardMaterial color="#7954A8" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.84, 0.16]}>
          <boxGeometry args={[0.25, 0.42, 0.13]} />
          <meshStandardMaterial color="#30243D" roughness={0.68} />
        </mesh>
        {[0.96, 0.84, 0.72].map((by) => (
          <mesh key={by} position={[0, by, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 10]} />
            <meshStandardMaterial color="#E7C75B" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}

        {/* Arms */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.3, 1.05, 0]} rotation={[0.18, 0, s * -0.18]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.055, 0.34, 8, 10]} />
              <meshStandardMaterial color="#7954A8" roughness={0.88} />
            </mesh>
            <mesh position={[0, -0.45, 0]} castShadow>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#dcd0ea" roughness={0.78} />
            </mesh>
          </group>
        ))}

        {/* Head & Long Articulated Ears */}
        <group ref={headRef} position={[0, 1.44, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.26, 22, 18]} />
            <meshStandardMaterial color="#7954A8" roughness={0.85} />
          </mesh>
          {/* Snout */}
          <mesh position={[0, -0.055, 0.22]} castShadow>
            <sphereGeometry args={[0.088, 14, 12]} />
            <meshStandardMaterial color="#dfd4ed" roughness={0.82} />
          </mesh>
          {/* Pink/amber button nose */}
          <mesh position={[0, -0.025, 0.3]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#d48996" roughness={0.4} />
          </mesh>

          {/* Ears */}
          <group ref={leftEarRef} position={[-0.12, 0.22, 0]}>
            <mesh position={[0, 0.28, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.42, 8, 12]} />
              <meshStandardMaterial color="#7954A8" roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.27, 0.048]}>
              <boxGeometry args={[0.06, 0.38, 0.025]} />
              <meshStandardMaterial color="#b99bd6" roughness={0.9} />
            </mesh>
          </group>
          <group ref={rightEarRef} position={[0.12, 0.22, 0]}>
            <mesh position={[0, 0.28, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.42, 8, 12]} />
              <meshStandardMaterial color="#7954A8" roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.27, 0.048]}>
              <boxGeometry args={[0.06, 0.38, 0.025]} />
              <meshStandardMaterial color="#b99bd6" roughness={0.9} />
            </mesh>
          </group>

          <StylizedFace
            refs={{ leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth }}
            browColor="#261b33"
            lidColor="#65448e"
            pupilColor="#1c1428"
            zOffset={0.235}
          />
        </group>
      </group>
    </group>
  );
}

/* ============================== ELLO ============================== */
export function ElloCharacter({
  position,
  rotationY = 0,
  expression = 'neutral',
  motionState = 'idle',
  lookAtPlayer = true,
}: Omit<CharacterModelProps, 'id'>) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const trunkRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Mesh>(null);
  const rightEarRef = useRef<THREE.Mesh>(null);
  const leftPupil = useRef<THREE.Mesh>(null);
  const rightPupil = useRef<THREE.Mesh>(null);
  const leftLid = useRef<THREE.Mesh>(null);
  const rightLid = useRef<THREE.Mesh>(null);
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);

  useCharacterFaceRig(
    { leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth },
    headRef,
    rootRef,
    expression,
    lookAtPlayer,
    rotationY,
    4.5,
    motionState === 'talk'
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 1.15) * 0.018;
    }
    if (trunkRef.current) {
      trunkRef.current.rotation.x = 0.25 + Math.sin(t * 1.35) * 0.14;
      trunkRef.current.rotation.z = Math.sin(t * 0.9) * 0.1;
    }
    if (leftEarRef.current) {
      leftEarRef.current.rotation.y = -0.35 + Math.sin(t * 1.1) * 0.12;
    }
    if (rightEarRef.current) {
      rightEarRef.current.rotation.y = 0.35 - Math.sin(t * 1.1) * 0.12;
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.58, 24]} />
        <meshBasicMaterial color="#0b0b0f" transparent opacity={0.44} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Sturdy Elephant Legs */}
        {[-0.19, 0.19].map((x) => (
          <mesh key={x} position={[x, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.12, 0.145, 0.48, 14]} />
            <meshStandardMaterial color="#5799CB" roughness={0.86} />
          </mesh>
        ))}

        {/* Round Belly Torso + Warm Apron */}
        <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.38, 20, 18]} />
          <meshStandardMaterial color="#5799CB" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.78, 0.29]}>
          <boxGeometry args={[0.36, 0.42, 0.16]} />
          <meshStandardMaterial color="#D99054" roughness={0.78} />
        </mesh>

        {/* Thick Arms */}
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            position={[s * 0.4, 0.88, 0.05]}
            rotation={[0.15, 0, s * -0.26]}
            castShadow
          >
            <capsuleGeometry args={[0.09, 0.34, 8, 12]} />
            <meshStandardMaterial color="#5799CB" roughness={0.85} />
          </mesh>
        ))}

        {/* Head, Wide Ears & Articulated Trunk */}
        <group ref={headRef} position={[0, 1.44, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.29, 22, 18]} />
            <meshStandardMaterial color="#5799CB" roughness={0.82} />
          </mesh>
          {/* Large Elephant Ears */}
          <mesh ref={leftEarRef} position={[-0.31, 0.02, -0.04]} castShadow>
            <cylinderGeometry args={[0.24, 0.2, 0.05, 16]} />
            <meshStandardMaterial color="#4a88b8" roughness={0.86} />
          </mesh>
          <mesh ref={rightEarRef} position={[0.31, 0.02, -0.04]} castShadow>
            <cylinderGeometry args={[0.24, 0.2, 0.05, 16]} />
            <meshStandardMaterial color="#4a88b8" roughness={0.86} />
          </mesh>

          {/* Articulated Trunk */}
          <group ref={trunkRef} position={[0, -0.06, 0.26]}>
            <mesh position={[0, -0.1, 0.05]} rotation={[0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.055, 0.26, 12]} />
              <meshStandardMaterial color="#5799CB" roughness={0.82} />
            </mesh>
            <mesh position={[0, -0.24, 0.14]} rotation={[0.9, 0, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.044, 0.2, 12]} />
              <meshStandardMaterial color="#4f8ebc" roughness={0.82} />
            </mesh>
          </group>

          {/* Little chef / cafeteria cap */}
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.14, 0.16, 16]} />
            <meshStandardMaterial color="#ede6d8" roughness={0.82} />
          </mesh>

          <StylizedFace
            refs={{ leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth }}
            browColor="#264761"
            lidColor="#4a84b0"
            eyeSize={0.048}
            zOffset={0.255}
          />
        </group>
      </group>
    </group>
  );
}

/* ============================== THE CARETAKER ============================== */
export function CaretakerCharacter({
  position,
  rotationY = 0,
  expression = 'suspicious',
  motionState = 'idle',
  lookAtPlayer = true,
}: Omit<CharacterModelProps, 'id'>) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftPupil = useRef<THREE.Mesh>(null);
  const rightPupil = useRef<THREE.Mesh>(null);
  const leftLid = useRef<THREE.Mesh>(null);
  const rightLid = useRef<THREE.Mesh>(null);
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);

  useCharacterFaceRig(
    { leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth },
    headRef,
    rootRef,
    expression,
    lookAtPlayer,
    rotationY,
    7.2,
    motionState === 'talk'
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 0.9) * 0.014;
      torsoRef.current.rotation.z = Math.sin(t * 0.55) * 0.018;
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.45, 24]} />
        <meshBasicMaterial color="#060608" transparent opacity={0.55} depthWrite={false} />
      </mesh>

      <group ref={torsoRef}>
        {/* Tall Slender Legs */}
        {[-0.12, 0.12].map((x) => (
          <mesh key={x} position={[x, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.056, 0.96, 12]} />
            <meshStandardMaterial color="#171820" roughness={0.78} />
          </mesh>
        ))}

        {/* Long Dark Trench Coat */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.34, 1.18, 16]} />
          <meshStandardMaterial color="#23222d" roughness={0.82} />
        </mesh>
        {/* High Coat Collar & Brass Clasp */}
        <mesh position={[0, 1.72, 0]}>
          <cylinderGeometry args={[0.17, 0.22, 0.18, 14]} />
          <meshStandardMaterial color="#30243D" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.48, 0.23]} castShadow>
          <boxGeometry args={[0.08, 0.14, 0.03]} />
          <meshStandardMaterial color="#c4a25e" metalness={0.85} roughness={0.3} />
        </mesh>

        {/* Slender Hanging Arms */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.29, 1.62, 0]} rotation={[0.08, 0, s * -0.09]}>
            <mesh position={[0, -0.34, 0]} castShadow>
              <capsuleGeometry args={[0.055, 0.58, 8, 10]} />
              <meshStandardMaterial color="#1d1c26" roughness={0.82} />
            </mesh>
            {/* Pale gloved hand */}
            <mesh position={[0, -0.7, 0.03]}>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color="#b4aba0" roughness={0.62} />
            </mesh>
          </group>
        ))}

        {/* Lantern Held in Right Hand */}
        <group position={[0.37, 0.88, 0.14]}>
          <mesh>
            <cylinderGeometry args={[0.055, 0.065, 0.18, 8]} />
            <meshStandardMaterial color="#322d2c" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.04, 0.04, 0.11, 8]} />
            <meshStandardMaterial color="#EFCB9A" emissive="#D99054" emissiveIntensity={1.6} />
          </mesh>
          <pointLight color="#D99054" intensity={1.8} distance={5.5} decay={2} />
        </group>

        {/* Hooded Pale Mask Head */}
        <group ref={headRef} position={[0, 1.94, 0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.19, 18, 16]} />
            <meshStandardMaterial color="#bfb7ac" roughness={0.58} />
          </mesh>
          {/* Wide-brimmed caretaker hat */}
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.38, 0.03, 20]} />
            <meshStandardMaterial color="#191822" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.21, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.2, 0.22, 16]} />
            <meshStandardMaterial color="#191822" roughness={0.8} />
          </mesh>

          <StylizedFace
            refs={{ leftPupil, rightPupil, leftLid, rightLid, leftBrow, rightBrow, mouth }}
            browColor="#201e26"
            lidColor="#948c82"
            eyeSize={0.034}
            pupilColor="#E7C75B"
            zOffset={0.175}
          />
        </group>
      </group>
    </group>
  );
}

/** Modular character factory ready for Part 2 GLTF/GLB swaps */
export function CharacterActor(props: CharacterModelProps) {
  switch (props.id) {
    case 'sunny':
      return <SunnyCharacter {...props} />;
    case 'bunny':
      return <BunnyCharacter {...props} />;
    case 'ello':
      return <ElloCharacter {...props} />;
    case 'caretaker':
      return <CaretakerCharacter {...props} />;
  }
}
