import { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { AudioManager } from '../../systems/AudioManager';

export function PauseMenu() {
  const phase = useGameStore((s) => s.phase);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const saveCurrentGame = useGameStore((s) => s.saveCurrentGame);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const returnToMainMenu = useGameStore((s) => s.returnToMainMenu);
  const [confirmReset, setConfirmReset] = useState(false);

  if (phase !== 'paused' || activeOverlay !== 'none') return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#120f1a]/82 p-4">
      <div className="w-full max-w-sm bg-[#1f1a29] border border-[#EFCB9A]/22 rounded-md p-7 text-center kg-fade-in">
        <p className="text-xs tracking-[0.24em] uppercase text-[#E7C75B]/80 mb-1">Pauza</p>
        <h2 className="font-display text-3xl text-[#F5EFE4] mb-6">Bog‘cha</h2>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={resumeGame}
            className="w-full py-2.5 text-sm font-semibold uppercase tracking-wider text-[#171820] bg-[#E7C75B] rounded hover:bg-[#f0d473] transition-colors cursor-pointer"
          >
            Davom etish
          </button>
          <button
            onClick={() => {
              AudioManager.playUiClick();
              setActiveOverlay('inventory');
            }}
            className="w-full py-2.5 text-sm uppercase tracking-wider text-[#EFCB9A] bg-[#30243D]/70 border border-[#EFCB9A]/15 rounded hover:bg-[#30243D] transition-colors cursor-pointer"
          >
            Sumka
          </button>
          <button
            onClick={() => {
              AudioManager.playUiClick();
              setActiveOverlay('journal');
            }}
            className="w-full py-2.5 text-sm uppercase tracking-wider text-[#EFCB9A] bg-[#30243D]/70 border border-[#EFCB9A]/15 rounded hover:bg-[#30243D] transition-colors cursor-pointer"
          >
            Jurnal
          </button>
          <button
            onClick={() => {
              AudioManager.playUiClick();
              saveCurrentGame();
            }}
            className="w-full py-2.5 text-sm uppercase tracking-wider text-[#78A96C] bg-[#171820]/70 border border-[#78A96C]/35 rounded hover:bg-[#232f24] transition-colors cursor-pointer"
          >
            Saqlash
          </button>
          <button
            onClick={() => {
              AudioManager.playUiClick();
              setActiveOverlay('settings');
            }}
            className="w-full py-2.5 text-sm uppercase tracking-wider text-[#EFCB9A] bg-[#171820]/60 border border-[#EFCB9A]/15 rounded hover:border-[#7954A8] transition-colors cursor-pointer"
          >
            Sozlamalar
          </button>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full py-1.5 text-[11px] uppercase tracking-wider text-[#EFCB9A]/45 hover:text-[#D99054] transition-colors cursor-pointer"
            >
              Saqlangan o‘yinni tozalash
            </button>
          ) : (
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                }}
                className="flex-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded bg-[#D99054] text-[#171820] cursor-pointer"
              >
                Tasdiqlash
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-1.5 text-[11px] uppercase tracking-wider rounded bg-[#171820] text-[#EFCB9A]/70 border border-[#EFCB9A]/15 cursor-pointer"
              >
                Bekor qilish
              </button>
            </div>
          )}
          <button
            onClick={returnToMainMenu}
            className="w-full py-2 text-xs uppercase tracking-wider text-[#EFCB9A]/65 hover:text-[#D99054] transition-colors mt-1 cursor-pointer"
          >
            Asosiy menyuga qaytish
          </button>
        </div>
      </div>
    </div>
  );
}
