import { useRef, useState } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Backpack,
  Cog,
  CreditCard,
  EyeOff,
  Flashlight,
  KeyRound,
  Pause,
  FileText,
  Sparkles,
  Star,
  Disc3,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { CHAPTERS, ROOMS } from '../../data/chapters';
import { ITEMS_CATALOG } from '../../data/items';
import { DOCUMENTS_CATALOG } from '../../data/documents';
import { CHARACTERS_CATALOG } from '../../data/characters';
import { EndingId } from '../../types/game';

function ItemIcon({ type }: { type: string }) {
  switch (type) {
    case 'key':
      return <KeyRound className="w-5 h-5 text-[#E7C75B]" />;
    case 'file':
      return <FileText className="w-5 h-5 text-[#5799CB]" />;
    case 'flashlight':
      return <Flashlight className="w-5 h-5 text-[#EFCB9A]" />;
    case 'star':
      return <Star className="w-5 h-5 text-[#D99054]" />;
    case 'tape':
      return <Disc3 className="w-5 h-5 text-[#7954A8]" />;
    case 'battery':
      return <BatteryCharging className="w-5 h-5 text-[#78A96C]" />;
    case 'card':
      return <CreditCard className="w-5 h-5 text-[#5799CB]" />;
    case 'gear':
      return <Cog className="w-5 h-5 text-[#E7C75B]" />;
    default:
      return <Backpack className="w-5 h-5 text-[#78A96C]" />;
  }
}

const ENDING_META: Record<EndingId, { code: string; title: string; summary: string; accent: string }> = {
  escape: {
    code: 'A yakun',
    title: 'Qochish',
    summary:
      'Siz asosiy qulfni ochib sovuq tun havosiga chiqdingiz. Ortingizda Quyoshgul chirog‘i o‘chdi — ammo alla qo‘shig‘i hamon ichkarida yangramoqda.',
    accent: '#E7C75B',
  },
  truth: {
    code: 'B yakun',
    title: 'Haqiqat',
    summary:
      'Direktor xati va arxiv hujjatlari bilan 1998-yil voqealarini hammaga oshkor qildingiz. Endi yer osti bo‘limi sir bo‘lib qola olmaydi.',
    accent: '#5799CB',
  },
  secret: {
    code: 'C yakun',
    title: 'Sir',
    summary:
      'Pip, Mimi va Egizak bilan birga so‘nggi nota chalinganda, ikki bo‘lakli medalon birlashdi va bog‘chani uyg‘oq tutgan sir ochildi.',
    accent: '#7954A8',
  },
};

/** Responsive touch joystick & look zone shown on touch-capable/narrow devices */
function MobileControls() {
  const setMobileMove = useGameStore((s) => s.setMobileMove);
  const addMobileLookDelta = useGameStore((s) => s.addMobileLookDelta);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const cycleCompanionCommand = useGameStore((s) => s.cycleCompanionCommand);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);
  const lookPrev = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="md:hidden fixed inset-0 z-20 pointer-events-none">
      {/* Right half touch look surface */}
      <div
        className="absolute right-0 top-16 bottom-24 left-1/2 pointer-events-auto"
        onTouchStart={(e) => {
          const t = e.touches[0];
          lookPrev.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (!lookPrev.current) return;
          addMobileLookDelta(t.clientX - lookPrev.current.x, t.clientY - lookPrev.current.y);
          lookPrev.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={() => {
          lookPrev.current = null;
        }}
      />

      {/* Left Virtual Movement Pad */}
      <div
        className="absolute bottom-6 left-6 w-24 h-24 rounded-full bg-[#171820]/60 border border-[#EFCB9A]/25 pointer-events-auto flex items-center justify-center"
        onTouchStart={(e) => {
          const t = e.touches[0];
          joyOrigin.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (!joyOrigin.current) return;
          const dx = Math.max(-1, Math.min(1, (t.clientX - joyOrigin.current.x) / 36));
          const dy = Math.max(-1, Math.min(1, (t.clientY - joyOrigin.current.y) / 36));
          setMobileMove(dx, dy);
        }}
        onTouchEnd={() => {
          joyOrigin.current = null;
          setMobileMove(0, 0);
        }}
      >
        <div className="w-8 h-8 rounded-full bg-[#E7C75B]/55 border border-[#EFCB9A]/40" />
      </div>

      {/* Right Action Buttons */}
      <div className="absolute bottom-6 right-5 flex items-center gap-2 pointer-events-auto">
        {activePrompt && (
          <button
            onClick={() => window.dispatchEvent(new Event('kg-mobile-interact'))}
            className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#171820] bg-[#E7C75B] rounded"
          >
            Use
          </button>
        )}
        <button
          onClick={cycleCompanionCommand}
          aria-label="Command companions"
          className="px-2.5 py-3 text-xs font-mono-ui bg-[#171820]/80 border border-[#EFCB9A]/25 rounded text-[#D99054]"
        >
          Q
        </button>
        <button
          onClick={toggleFlashlight}
          aria-label="Toggle flashlight"
          className="p-3 bg-[#171820]/80 border border-[#EFCB9A]/25 rounded text-[#EFCB9A]"
        >
          <Flashlight className="w-5 h-5" />
        </button>
        <button
          onClick={pauseGame}
          aria-label="Pause"
          className="p-3 bg-[#171820]/80 border border-[#EFCB9A]/25 rounded text-[#EFCB9A]"
        >
          <Pause className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

type JournalTab = 'missions' | 'documents' | 'characters' | 'timeline';

export function GameHUD() {
  const phase = useGameStore((s) => s.phase);
  const currentRoom = useGameStore((s) => s.currentRoom);
  const currentChapterId = useGameStore((s) => s.currentChapterId);
  const currentObjective = useGameStore((s) => s.currentObjective);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const flashlightBattery = useGameStore((s) => s.flashlightBattery);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const isHiding = useGameStore((s) => s.isHiding);
  const dangerLevel = useGameStore((s) => s.dangerLevel);
  const giantState = useGameStore((s) => s.giantState);
  const companions = useGameStore((s) => s.companions);
  const isPointerLocked = useGameStore((s) => s.isPointerLocked);
  const notifications = useGameStore((s) => s.notifications);
  const subtitleText = useGameStore((s) => s.subtitleText);
  const settings = useGameStore((s) => s.settings);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const activeDocumentId = useGameStore((s) => s.activeDocumentId);
  const inventoryIds = useGameStore((s) => s.inventoryIds);
  const selectedItemId = useGameStore((s) => s.selectedItemId);
  const collectedDocIds = useGameStore((s) => s.collectedDocumentIds);
  const solvedPuzzleIds = useGameStore((s) => s.solvedPuzzleIds);
  const timeline = useGameStore((s) => s.timeline);
  const activeEnding = useGameStore((s) => s.activeEnding);
  const unlockedEndings = useGameStore((s) => s.unlockedEndings);

  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const selectItem = useGameStore((s) => s.selectItem);
  const useItem = useGameStore((s) => s.useItem);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const endCutscene = useGameStore((s) => s.endCutscene);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const returnToMainMenu = useGameStore((s) => s.returnToMainMenu);

  const [journalTab, setJournalTab] = useState<JournalTab>('missions');

  // --- Cutscene Overlay ---
  if (phase === 'cinematic') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="flex justify-end pointer-events-auto">
          <button
            onClick={endCutscene}
            className="px-4 py-2 text-xs font-medium uppercase tracking-wider text-[#EFCB9A] bg-[#171820]/85 border border-[#EFCB9A]/25 rounded hover:bg-[#30243D] transition-colors cursor-pointer"
          >
            O‘tkazib yuborish [Space]
          </button>
        </div>
        <div className="flex flex-col items-center gap-3">
          {settings.subtitles && subtitleText && (
            <div className="max-w-xl px-5 py-2.5 bg-[#12101a]/88 border border-[#EFCB9A]/15 rounded text-center text-sm text-[#F5EFE4] kg-fade-in">
              {subtitleText}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Ending Results Screen ---
  if (phase === 'ending') {
    const ending = ENDING_META[activeEnding ?? 'escape'];
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0c15]/92 p-4">
        <div className="w-full max-w-xl bg-[#1e1928] border border-[#EFCB9A]/25 rounded-md p-8 text-center shadow-2xl kg-fade-in">
          <div
            className="text-xs font-mono-ui uppercase tracking-[0.26em] mb-2"
            style={{ color: ending.accent }}
          >
            {ending.code}
          </div>
          <h1 className="font-display text-4xl font-bold text-[#F5EFE4] mb-4">{ending.title}</h1>
          <p className="text-sm text-[#EFCB9A]/82 leading-relaxed mb-7">{ending.summary}</p>

          <div className="grid grid-cols-3 gap-3 mb-7">
            <div className="p-3 rounded bg-[#171820] border border-[#EFCB9A]/12">
              <div className="font-mono-ui text-lg text-[#E7C75B]">{collectedDocIds.length}</div>
              <div className="text-[11px] uppercase tracking-wider text-[#EFCB9A]/60 mt-0.5">
                Hujjatlar
              </div>
            </div>
            <div className="p-3 rounded bg-[#171820] border border-[#EFCB9A]/12">
              <div className="font-mono-ui text-lg text-[#78A96C]">{solvedPuzzleIds.length}</div>
              <div className="text-[11px] uppercase tracking-wider text-[#EFCB9A]/60 mt-0.5">
                Jumboqlar
              </div>
            </div>
            <div className="p-3 rounded bg-[#171820] border border-[#EFCB9A]/12">
              <div className="font-mono-ui text-lg text-[#7954A8]">{unlockedEndings.length}/3</div>
              <div className="text-[11px] uppercase tracking-wider text-[#EFCB9A]/60 mt-0.5">
                Yakunlar
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => startNewGame(false)}
              className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#E7C75B] text-[#171820] rounded hover:bg-[#f0d473] cursor-pointer"
            >
              Qayta o‘ynash
            </button>
            <button
              onClick={returnToMainMenu}
              className="px-6 py-2.5 text-xs font-medium uppercase tracking-wider bg-[#30243D] text-[#EFCB9A] border border-[#EFCB9A]/20 rounded hover:bg-[#413052] cursor-pointer"
            >
              Asosiy menyu
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showHud = phase === 'playing' || phase === 'interaction' || phase === 'dialogue';
  if (!showHud) return null;

  const roomMeta = ROOMS.find((r) => r.id === currentRoom);
  const activeDoc = activeDocumentId ? DOCUMENTS_CATALOG[activeDocumentId] : null;
  const hasAnyCompanion = companions.pip !== 'LOCKED' || companions.mimi !== 'LOCKED';
  const batteryPct = Math.round(flashlightBattery);

  return (
    <>
      {/* Subtle Danger Edge Vignette (pure radial gradient, no backdrop-filter) */}
      {dangerLevel > 0.05 && (
        <div
          className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-200"
          style={{
            opacity: Math.min(0.85, dangerLevel * 0.9),
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(168, 42, 42, 0.42) 100%)',
          }}
        />
      )}

      {/* Top-Left Minimal Location, Objective & Companion Readout */}
      <div className="fixed top-5 left-5 z-20 pointer-events-none max-w-xs sm:max-w-sm">
        <div className="text-xs tracking-[0.2em] uppercase text-[#E7C75B]">
          {roomMeta?.name ?? 'Sunflower Kindergarten'}
        </div>
        <div className="text-xs text-[#EFCB9A]/78 mt-1 leading-relaxed">
          {currentObjective}
        </div>
        {hasAnyCompanion && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-mono-ui text-[#EFCB9A]/80">
            {companions.pip !== 'LOCKED' && (
              <span className="px-2 py-0.5 rounded bg-[#171820]/80 border border-[#D99054]/40 text-[#D99054]">
                PIP: {companions.pip}
              </span>
            )}
            {companions.mimi !== 'LOCKED' && (
              <span className="px-2 py-0.5 rounded bg-[#171820]/80 border border-[#5799CB]/40 text-[#7eb7dc]">
                MIMI: {companions.mimi}
              </span>
            )}
            <span className="text-[#EFCB9A]/50">[Q] Command</span>
          </div>
        )}
      </div>

      {/* Top-Right Compact Utility Icons & Battery */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        <div
          className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 bg-[#171820]/78 border border-[#EFCB9A]/18 rounded pointer-events-none"
          title="Flashlight Battery"
        >
          <Flashlight
            className={`w-3.5 h-3.5 ${flashlightOn ? 'text-[#E7C75B]' : 'text-[#EFCB9A]/40'}`}
          />
          <div className="w-12 h-1.5 rounded bg-[#30243D] overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${batteryPct}%`,
                backgroundColor: batteryPct > 25 ? '#E7C75B' : '#D99054',
              }}
            />
          </div>
          <span className="text-[11px] font-mono-ui text-[#EFCB9A]/80 w-7 text-right">
            {batteryPct}%
          </span>
        </div>

        <button
          onClick={() => setActiveOverlay(activeOverlay === 'inventory' ? 'none' : 'inventory')}
          aria-label="Open Inventory (Tab)"
          title="Inventory (Tab)"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#EFCB9A]/90 bg-[#171820]/75 border border-[#EFCB9A]/18 rounded hover:border-[#E7C75B]/55 transition-colors cursor-pointer"
        >
          <Backpack className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-mono-ui">{inventoryIds.length}</span>
        </button>
        <button
          onClick={() => setActiveOverlay(activeOverlay === 'journal' ? 'none' : 'journal')}
          aria-label="Open Journal (J)"
          title="Journal (J)"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#EFCB9A]/90 bg-[#171820]/75 border border-[#EFCB9A]/18 rounded hover:border-[#E7C75B]/55 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-mono-ui">{collectedDocIds.length}</span>
        </button>
        <button
          onClick={pauseGame}
          aria-label="Pause (ESC)"
          title="Pause (ESC)"
          className="p-1.5 text-[#EFCB9A]/90 bg-[#171820]/75 border border-[#EFCB9A]/18 rounded hover:border-[#E7C75B]/55 transition-colors cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hiding Indicator */}
      {phase === 'playing' && isHiding && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-2 px-4 py-1.5 bg-[#12101a]/90 border border-[#78A96C]/45 rounded text-xs text-[#EFCB9A]">
          <EyeOff className="w-3.5 h-3.5 text-[#78A96C]" />
          <span>Shkafda yashiringansiz · Chiqish: [E]</span>
        </div>
      )}

      {/* Center Subtle Reticle & Contextual Interaction Prompt */}
      {phase === 'playing' && (
        <>
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-20">
            <div
              className={`w-1.5 h-1.5 rounded-full transition-transform duration-150 ${
                activePrompt ? 'scale-150 bg-[#E7C75B]' : 'bg-[#EFCB9A]/70'
              }`}
            />
          </div>

          {activePrompt && settings.interactionHints && (
            <div className="fixed left-1/2 top-[56%] -translate-x-1/2 z-20 pointer-events-none text-center">
              <div className="px-4 py-1.5 bg-[#171820]/86 border border-[#E7C75B]/35 rounded">
                <span className="font-mono-ui text-xs text-[#E7C75B] mr-2">[E]</span>
                <span className="text-xs font-medium text-[#F5EFE4] tracking-wide">
                  {activePrompt.label}
                </span>
                {activePrompt.sublabel && (
                  <div className="text-[11px] text-[#EFCB9A]/70 mt-0.5">
                    {activePrompt.sublabel}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Subtle Click-to-Lock Hint */}
          {!isPointerLocked && (
            <div className="hidden md:block fixed bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-xs text-[#EFCB9A]/65 tracking-wide">
              Qarashni qulflash uchun bosing · <span className="font-mono-ui text-[#E7C75B]">WASD</span> Yurish ·{' '}
              <span className="font-mono-ui text-[#E7C75B]">F</span> Fonar ·{' '}
              <span className="font-mono-ui text-[#E7C75B]">C</span> Egilish ·{' '}
              <span className="font-mono-ui text-[#E7C75B]">Q</span> Hamroh
            </div>
          )}
          {isPointerLocked && (
            <div className="hidden md:flex fixed bottom-5 left-5 z-20 pointer-events-none items-center gap-3 text-[11px] text-[#EFCB9A]/58 font-mono-ui">
              <span>{flashlightOn ? `Fonar ${batteryPct}% [F]` : `Fonar o‘chiq [F]`}</span>
              {isCrouching && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Egilib [C]</span>
                </>
              )}
              {giantState === 'CHASING' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D99054]">QADAMLAR YAQIN — YASHIRIN!</span>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Atmospheric Subtitles */}
      {settings.subtitles && subtitleText && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-30 max-w-xl px-5 py-2 bg-[#12101a]/82 border border-[#EFCB9A]/15 rounded text-center text-sm text-[#F5EFE4] pointer-events-none kg-fade-in">
          {subtitleText}
        </div>
      )}

      {/* Quiet Toast Notifications */}
      <div className="fixed top-20 right-5 z-30 flex flex-col items-end gap-2 pointer-events-none">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`px-3.5 py-2 text-xs rounded border bg-[#1a1624]/92 kg-fade-in ${
              n.tone === 'item'
                ? 'border-[#E7C75B]/50 text-[#E7C75B]'
                : n.tone === 'danger'
                  ? 'border-[#c45151]/65 text-[#f0b4b4]'
                  : n.tone === 'warning'
                    ? 'border-[#D99054]/50 text-[#D99054]'
                    : 'border-[#EFCB9A]/25 text-[#F5EFE4]'
            }`}
          >
            {n.text}
          </div>
        ))}
      </div>

      {/* Inventory Modal (Tab) */}
      {activeOverlay === 'inventory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0e0d14]/84 p-4">
          <div className="w-full max-w-2xl bg-[#1f1a29] border border-[#EFCB9A]/20 rounded-md p-6 kg-fade-in">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#EFCB9A]/12">
              <div>
                <h2 className="font-display text-2xl text-[#F5EFE4]">Sumka</h2>
                <div className="text-[11px] font-mono-ui text-[#E7C75B]/80 mt-0.5">
                  Fonar quvvati: {batteryPct}%
                </div>
              </div>
              <button
                onClick={() => setActiveOverlay('none')}
                className="p-1.5 text-[#EFCB9A]/70 hover:text-[#F5EFE4] cursor-pointer"
                aria-label="Sumkani yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto kg-scroll pr-1">
              {inventoryIds.map((id) => {
                const item = ITEMS_CATALOG[id];
                if (!item) return null;
                const isBattery = item.category === 'battery';
                const selected = selectedItemId === id;
                return (
                  <div
                    key={id}
                    onClick={() => selectItem(selected ? null : id)}
                    className={`flex gap-3 p-3.5 rounded border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#2a223a] border-[#E7C75B]/60'
                        : 'bg-[#171820]/80 border-[#EFCB9A]/12 hover:border-[#EFCB9A]/30'
                    }`}
                  >
                    <div className="w-10 h-10 shrink-0 rounded bg-[#30243D]/70 flex items-center justify-center">
                      <ItemIcon type={item.icon} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#F5EFE4]">{item.name}</div>
                      <div className="text-[11px] uppercase tracking-wider text-[#E7C75B]/75 mt-0.5">
                        {item.category.replace('_', ' ')}
                      </div>
                      <p className="text-xs text-[#EFCB9A]/68 mt-1.5 leading-relaxed">
                        {item.description}
                      </p>
                      {item.inspectText && (
                        <p className="text-[11px] italic text-[#EFCB9A]/50 mt-1">
                          {item.inspectText}
                        </p>
                      )}
                      {isBattery && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            useItem(id);
                          }}
                          className="mt-2.5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded bg-[#78A96C] text-[#171820] hover:bg-[#8bc17f] cursor-pointer"
                        >
                          Batareyani ishlatish
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Journal Modal (J) with Tabs */}
      {activeOverlay === 'journal' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0e0d14]/84 p-4">
          <div className="w-full max-w-3xl bg-[#1f1a29] border border-[#EFCB9A]/20 rounded-md p-6 kg-fade-in">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#EFCB9A]/12">
              <h2 className="font-display text-2xl text-[#F5EFE4]">Jurnal</h2>
              <button
                onClick={() => setActiveOverlay('none')}
                className="p-1.5 text-[#EFCB9A]/70 hover:text-[#F5EFE4] cursor-pointer"
                aria-label="Jurnalni yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Tab Bar */}
            <div className="flex items-center gap-1 p-1 bg-[#171820] border border-[#EFCB9A]/12 rounded mb-4">
              {(
                [
                  { id: 'missions', label: 'Vazifalar' },
                  { id: 'documents', label: 'Hujjatlar' },
                  { id: 'characters', label: 'Personajlar' },
                  { id: 'timeline', label: 'Voqealar' },
                ] as { id: JournalTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setJournalTab(tab.id)}
                  className={`flex-1 py-1.5 text-xs uppercase font-medium tracking-wider rounded transition-colors cursor-pointer ${
                    journalTab === tab.id
                      ? 'bg-[#7954A8] text-[#F5EFE4]'
                      : 'text-[#EFCB9A]/65 hover:text-[#F5EFE4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="max-h-[56vh] overflow-y-auto kg-scroll pr-1 space-y-3">
              {journalTab === 'missions' &&
                CHAPTERS.map((ch) => {
                  const active = ch.id === currentChapterId;
                  return (
                    <div
                      key={ch.id}
                      className={`p-4 rounded border ${
                        active
                          ? 'bg-[#2a2138] border-[#E7C75B]/55'
                          : 'bg-[#171820]/75 border-[#EFCB9A]/12'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-[#E7C75B]">
                        <span>
                          Chapter {ch.number} · {ch.subtitle}
                        </span>
                        {active && <span className="font-mono-ui">ACTIVE</span>}
                      </div>
                      <h3 className="font-display text-lg text-[#F5EFE4] mt-0.5">{ch.title}</h3>
                      <ul className="mt-2 space-y-1 text-xs text-[#EFCB9A]/72 list-disc list-inside">
                        {ch.objectives.map((obj, idx) => (
                          <li key={idx}>{obj}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}

              {journalTab === 'documents' &&
                (collectedDocIds.length === 0 ? (
                  <p className="text-sm text-[#EFCB9A]/60 py-10 text-center">
                    No documents discovered yet. Inspect desks, drawers, and lockers around the kindergarten.
                  </p>
                ) : (
                  collectedDocIds.map((docId) => {
                    const doc = DOCUMENTS_CATALOG[docId];
                    if (!doc) return null;
                    return (
                      <button
                        key={docId}
                        onClick={() => setActiveOverlay('document', docId)}
                        className="w-full text-left p-4 rounded bg-[#171820]/80 border border-[#EFCB9A]/12 hover:border-[#E7C75B]/45 transition-colors cursor-pointer"
                      >
                        <div className="text-xs text-[#E7C75B]/80 mb-0.5">
                          {doc.date} · {doc.author}
                        </div>
                        <div className="font-display text-lg text-[#F5EFE4]">{doc.title}</div>
                        <p className="text-xs text-[#EFCB9A]/65 mt-1">{doc.excerpt}</p>
                      </button>
                    );
                  })
                ))}

              {journalTab === 'characters' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {Object.values(CHARACTERS_CATALOG).map((char) => (
                    <div
                      key={char.id}
                      className="p-3.5 rounded bg-[#171820]/80 border border-[#EFCB9A]/12"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base text-[#F5EFE4]">{char.name}</span>
                        <span className="text-[10px] font-mono-ui uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#30243D] text-[#EFCB9A]/85">
                          {char.threatLevel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#E7C75B]/80 mt-0.5">{char.role}</div>
                      <p className="text-xs text-[#EFCB9A]/68 mt-1.5 leading-relaxed">
                        {char.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {journalTab === 'timeline' && (
                <div className="space-y-3">
                  {timeline.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded bg-[#171820]/80 border-l-2 border-[#E7C75B]"
                    >
                      <div className="text-[11px] font-mono-ui text-[#E7C75B]/80 uppercase">
                        Chapter {ev.chapter}
                      </div>
                      <div className="text-sm font-medium text-[#F5EFE4] mt-0.5">{ev.title}</div>
                      <p className="text-xs text-[#EFCB9A]/68 mt-1">{ev.detail}</p>
                    </div>
                  ))}
                  {unlockedEndings.length > 0 && (
                    <div className="p-3.5 rounded bg-[#231b31] border border-[#7954A8]/50 flex items-center gap-2 text-xs text-[#EFCB9A]">
                      <Sparkles className="w-4 h-4 text-[#E7C75B]" />
                      <span>
                        Endings unlocked: {unlockedEndings.map((e) => ENDING_META[e].title).join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Document Reader Modal */}
      {activeOverlay === 'document' && activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c0b11]/88 p-4">
          <div className="w-full max-w-lg bg-[#e9e0cb] text-[#221d24] rounded shadow-2xl p-7 sm:p-8 kg-fade-in">
            <div className="flex items-start justify-between gap-4 border-b border-[#221d24]/20 pb-3 mb-4">
              <div>
                <div className="text-xs font-mono-ui text-[#5e476b] uppercase tracking-wider">
                  {activeDoc.date} · {activeDoc.author}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#1f1a24] mt-1">
                  {activeDoc.title}
                </h2>
              </div>
              <button
                onClick={() => setActiveOverlay('none')}
                className="p-1.5 text-[#30243D] hover:bg-[#30243D]/10 rounded cursor-pointer"
                aria-label="Close document"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-[#2d2630] max-h-[55vh] overflow-y-auto pr-1">
              {activeDoc.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setActiveOverlay('none')}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#30243D] text-[#EFCB9A] rounded hover:bg-[#423254] cursor-pointer"
              >
                Close Note
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'playing' && <MobileControls />}
    </>
  );
}
