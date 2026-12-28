import { ReactNode, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractionSystem } from '../../systems/InteractionSystem';
import { InteractionPrompt } from '../../types/game';

interface InteractablePropProps {
  id: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  maxDistance?: number;
  getPrompt: () => InteractionPrompt | null;
  onInteract: () => void;
  children: ReactNode;
  visible?: boolean;
  floatHighlight?: boolean;
}

export function InteractableProp({
  id,
  position,
  rotation = [0, 0, 0],
  maxDistance = 3.2,
  getPrompt,
  onInteract,
  children,
  visible = true,
  floatHighlight = false,
}: InteractablePropProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const getPromptRef = useRef(getPrompt);
  const onInteractRef = useRef(onInteract);
  getPromptRef.current = getPrompt;
  onInteractRef.current = onInteract;

  useEffect(() => {
    const obj = groupRef.current;
    if (!obj || !visible) return;
    InteractionSystem.register({
      id,
      object: obj,
      maxDistance,
      getPrompt: () => getPromptRef.current(),
      onInteract: () => onInteractRef.current(),
      onHoverChange: (h) => setHovered(h),
    });
    return () => InteractionSystem.unregister(id);
  }, [id, maxDistance, visible]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const baseScale = hovered ? 1.06 : 1.0;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, baseScale, 12, dt);
    groupRef.current.scale.setScalar(s);
    if (floatHighlight && visible) {
      groupRef.current.position.y =
        position[1] + Math.sin(state.clock.elapsedTime * 2.4) * 0.015;
    }
  });

  if (!visible) return null;

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {children}
      {hovered && (
        <pointLight color="#E7C75B" intensity={0.45} distance={1.4} decay={2} />
      )}
    </group>
  );
}
