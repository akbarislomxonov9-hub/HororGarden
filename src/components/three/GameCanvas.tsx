import { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { isSoftwareGl } from '../../systems/GpuDetect';
import { KindergartenWorld } from './KindergartenWorld';
import { PlayerController } from './PlayerController';
import { CinematicCamera } from './CinematicCamera';

function LoadingBootstrap() {
  const setLoading = useGameStore((s) => s.setLoading);
  const beginIntro = useGameStore((s) => s.beginIntro);
  const phase = useGameStore((s) => s.phase);

  useEffect(() => {
    if (phase !== 'loading') return;

    let cancelled = false;
    const steps: Array<{ pct: number; msg: string; delay: number }> = [
      { pct: 18, msg: 'Generating procedural PBR textures...', delay: 140 },
      { pct: 42, msg: 'Constructing connected kindergarten wings...', delay: 220 },
      { pct: 68, msg: 'Initializing mascot character rigs...', delay: 220 },
      { pct: 88, msg: 'Warming lighting and collision systems...', delay: 200 },
      { pct: 100, msg: 'Welcome to Sunflower Kindergarten.', delay: 240 },
    ];

    let idx = 0;
    let timer = 0;

    const runStep = () => {
      if (cancelled) return;
      const step = steps[idx];
      setLoading(step.pct, step.msg);
      idx++;
      if (idx < steps.length) {
        timer = window.setTimeout(runStep, step.delay);
      } else {
        timer = window.setTimeout(() => {
          if (!cancelled) beginIntro();
        }, 380);
      }
    };

    timer = window.setTimeout(runStep, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phase, setLoading, beginIntro]);

  return null;
}

export function GameCanvas() {
  const quality = useGameStore((s) => s.settings.graphicsQuality);
  const resolutionScale = useGameStore((s) => s.settings.resolutionScale);
  const [contextLost, setContextLost] = useState(false);

  const softGl = useMemo(() => isSoftwareGl(), []);

  const dpr = useMemo(() => {
    if (softGl) return 1;
    const base = quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : quality === 'medium' ? 1.25 : 0.9;
    return Math.max(0.65, Math.min(2, base * resolutionScale));
  }, [softGl, quality, resolutionScale]);

  return (
    <div className="fixed inset-0 w-full h-full bg-[#171820]">
      {contextLost ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#171820]">
          <h2 className="font-display text-2xl text-[#E7C75B] mb-2">WebGL Context Lost</h2>
          <p className="text-sm text-[#EFCB9A]/75 mb-5 max-w-md">
            Graphics context was interrupted. Reload the viewport to resume exploring Sunflower Kindergarten.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 bg-[#7954A8] text-[#F5EFE4] text-sm font-medium rounded hover:bg-[#8a65ba] transition-colors cursor-pointer"
          >
            Reload Game
          </button>
        </div>
      ) : (
        <Canvas
          shadows={!softGl && quality !== 'low'}
          dpr={dpr}
          camera={{ fov: 64, near: 0.1, far: 95, position: [0, 2.2, 18] }}
          gl={{
            antialias: !softGl && quality !== 'low',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <Suspense fallback={null}>
            <KindergartenWorld />
            <CinematicCamera />
            <PlayerController />
            <LoadingBootstrap />
          </Suspense>
        </Canvas>
      )}
      {/* Subtle atmospheric vignette (no backdrop-filter so software WebGL stays crisp & fast) */}
      <div className="fixed inset-0 scene-vignette" />
    </div>
  );
}
