/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { GameCanvas } from './components/three/GameCanvas';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { MainMenu } from './components/ui/MainMenu';
import { GameHUD } from './components/ui/GameHUD';
import { PauseMenu } from './components/ui/PauseMenu';
import { SettingsPanel } from './components/ui/SettingsPanel';
import { PuzzleModal } from './components/ui/PuzzleModal';
import { JumpscareOverlay } from './components/ui/JumpscareOverlay';
import { AudioManager } from './systems/AudioManager';

export default function App() {
  useEffect(() => {
    const unlock = () => {
      AudioManager.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#171820]">
      <GameCanvas />
      <LoadingScreen />
      <MainMenu />
      <GameHUD />
      <JumpscareOverlay />
      <PuzzleModal />
      <PauseMenu />
      <SettingsPanel />
    </main>
  );
}
