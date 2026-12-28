import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Cpu,
  KeyRound,
  Lock,
  Music,
  ShieldAlert,
  Sparkles,
  Sun,
  Rabbit,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AudioManager } from '../../systems/AudioManager';

const COLOR_SEQUENCE_TARGET = ['yellow', 'purple', 'blue', 'green'] as const;
const COLOR_OPTIONS: { id: (typeof COLOR_SEQUENCE_TARGET)[number]; label: string; bg: string; ring: string; freq: number }[] = [
  { id: 'yellow', label: 'Sunny Yellow', bg: '#E7C75B', ring: '#F5EFE4', freq: 523.25 },
  { id: 'purple', label: 'Bunny Purple', bg: '#7954A8', ring: '#EFCB9A', freq: 440.0 },
  { id: 'blue', label: 'Ello Blue', bg: '#5799CB', ring: '#EFCB9A', freq: 392.0 },
  { id: 'green', label: 'Garden Green', bg: '#78A96C', ring: '#EFCB9A', freq: 329.63 },
];

const MUSIC_NOTES: { id: string; label: string; freq: number }[] = [
  { id: 'C', label: 'C', freq: 523.25 },
  { id: 'D', label: 'D', freq: 587.33 },
  { id: 'E', label: 'E', freq: 659.25 },
  { id: 'A', label: 'A', freq: 440.0 },
];
const MUSIC_TARGET = ['E', 'C', 'D', 'A'];

const CCTV_FEEDS = [
  { id: 'cam1', name: 'CAM 01 · Reception', status: 'Static Warm Lamp', clue: 'Front shutter bolted from inside. Notice board intact.' },
  { id: 'cam2', name: 'CAM 02 · Central Corridor', status: 'Motion Detected', clue: 'Archived Director PIN etched near the east doorframe: 1984.' },
  { id: 'cam3', name: 'CAM 03 · Playground', status: 'Low Light', clue: 'Carousel missing 3 parts: Brass Gear, Toy Spring, Wooden Star.' },
  { id: 'cam4', name: 'CAM 04 · Underground', status: 'Signal Interference', clue: 'Backup breaker panel awaits Access Card #0014 (PIN 1984).' },
];

// Each tile rotates to align a glowing path segment. Solving checks all 4 nodes match target orientation (0).
const CIRCUIT_LABELS = ['Main Bus', 'Relay A', 'Relay B', 'Lower Lock'];

export function PuzzleModal() {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const solvedPuzzleIds = useGameStore((s) => s.solvedPuzzleIds);
  const inventoryIds = useGameStore((s) => s.inventoryIds);
  const collectedDocIds = useGameStore((s) => s.collectedDocumentIds);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const markPuzzleSolved = useGameStore((s) => s.markPuzzleSolved);
  const triggerEnding = useGameStore((s) => s.triggerEnding);

  // Local puzzle states
  const [colorInput, setColorInput] = useState<string[]>([]);
  const [colorFeedback, setColorFeedback] = useState<string>('Press the 4 symbols in wall-chart order.');

  const [symbolPicks, setSymbolPicks] = useState<Record<string, string>>({
    sunny: '',
    bunny: '',
    ello: '',
    giant: '',
  });
  const [symbolFeedback, setSymbolFeedback] = useState<string>('Match each mascot to the crayon sketch on the sleeping room wall.');

  const [insertedParts, setInsertedParts] = useState<string[]>([]);

  const [activeCam, setActiveCam] = useState<string>('cam1');
  const [viewedCams, setViewedCams] = useState<string[]>(['cam1']);

  const [pin, setPin] = useState<string>('');
  const [pinFeedback, setPinFeedback] = useState<string>('Enter the 4-digit Director clearance PIN.');

  const [breakers, setBreakers] = useState<boolean[]>([false, false, false]);

  // 4 circuit node orientations (0..3, solved when all === 0)
  const [circuitTurns, setCircuitTurns] = useState<number[]>([1, 2, 3, 1]);

  const [hourVal, setHourVal] = useState<number>(12);
  const [minVal, setMinVal] = useState<number>(0);
  const [clockFeedback, setClockFeedback] = useState<string>('Set the nap-room clock to 13:30 and press Chime.');

  const [musicSeq, setMusicSeq] = useState<string[]>([]);
  const [musicFeedback, setMusicFeedback] = useState<string>('Play the lullaby notes: E · C · D · A');

  useEffect(() => {
    setColorInput([]);
    setColorFeedback('Press the 4 symbols in wall-chart order.');
    setPin('');
    setPinFeedback('Enter the 4-digit Director clearance PIN.');
    setMusicSeq([]);
    setMusicFeedback('Play the lullaby notes: E · C · D · A');
  }, [activePuzzleId]);

  if (activeOverlay !== 'puzzle' || !activePuzzleId) return null;

  const isSolved = solvedPuzzleIds.includes(activePuzzleId);
  const close = () => {
    AudioManager.playUiClick();
    setActiveOverlay('none');
  };

  // --- Handlers ---
  const handleColorPress = (id: string, freq: number) => {
    if (isSolved) return;
    AudioManager.playTone(freq, 0.22);
    const next = [...colorInput, id];
    const idx = next.length - 1;
    if (COLOR_SEQUENCE_TARGET[idx] !== id) {
      AudioManager.playPuzzleError();
      setColorInput([]);
      setColorFeedback('Wrong order! Hint: Yellow → Purple → Blue → Green.');
      return;
    }
    setColorInput(next);
    if (next.length === COLOR_SEQUENCE_TARGET.length) {
      setColorFeedback('Latch released! Brass Wind-Up Gear added to Inventory.');
      markPuzzleSolved('color_sequence', 'Solved Color Sequence! Acquired Brass Wind-Up Gear.');
    } else {
      setColorFeedback(`Correct (${next.length}/4). Keep going...`);
    }
  };

  const handleSymbolCheck = () => {
    const ok =
      symbolPicks.sunny === 'sun' &&
      symbolPicks.bunny === 'rabbit' &&
      symbolPicks.ello === 'elephant' &&
      symbolPicks.giant === 'bars';
    if (ok) {
      setSymbolFeedback('Symbols aligned! A hidden note confirms the lullaby ends at 13:30.');
      markPuzzleSolved('drawing_symbol', 'Decoded the kindergarten crayon drawings.');
    } else {
      AudioManager.playPuzzleError();
      setSymbolFeedback('One or more symbols do not match the drawings. Try again.');
    }
  };

  const handleInsertPart = (partId: string) => {
    if (!inventoryIds.includes(partId) || insertedParts.includes(partId)) return;
    AudioManager.playTone(580 + insertedParts.length * 110, 0.18);
    const next = [...insertedParts, partId];
    setInsertedParts(next);
    if (next.length === 3) {
      markPuzzleSolved('missing_toy_parts', 'Carousel restored! Acquired Main Entrance Deadbolt Key.');
    }
  };

  const handleCamSelect = (camId: string) => {
    AudioManager.playSwitchClick();
    setActiveCam(camId);
    if (!viewedCams.includes(camId)) {
      setViewedCams((prev) => [...prev, camId]);
    }
  };

  const handlePinKey = (digit: string) => {
    AudioManager.playTone(420 + Number(digit) * 28, 0.08);
    if (pin.length >= 4) return;
    setPin((p) => p + digit);
  };

  const handlePinSubmit = () => {
    if (pin === '1984') {
      setPinFeedback('Access Granted. Underground Access Card dispensed!');
      markPuzzleSolved('computer_terminal', 'Terminal unlocked! Acquired Underground Access Card.');
    } else {
      AudioManager.playPuzzleError();
      setPin('');
      setPinFeedback('Invalid PIN. Check CCTV Cam 02 or the Director memo.');
    }
  };

  const handleToggleBreaker = (i: number) => {
    AudioManager.playSwitchClick();
    setBreakers((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
  };

  const handleEngageUnderground = () => {
    const hasCard = inventoryIds.includes('access_card_underground');
    if (!hasCard) {
      AudioManager.playPuzzleError();
      return;
    }
    if (!breakers.every(Boolean)) {
      AudioManager.playPuzzleError();
      return;
    }
    markPuzzleSolved('underground_access', 'West Underground Facility door unbolted!');
  };

  const handleRotateCircuit = (i: number) => {
    if (isSolved) return;
    AudioManager.playSwitchClick();
    const next = circuitTurns.map((v, idx) => (idx === i ? (v + 1) % 4 : v));
    setCircuitTurns(next);
    if (next.every((v) => v === 0)) {
      markPuzzleSolved('electrical_circuit', 'Underground power routed! Acquired Twin Pendant Half.');
    }
  };

  const handleCheckClock = () => {
    if (hourVal === 13 && minVal === 30) {
      setClockFeedback('13:30 — The afternoon bell echoes and drops a Painted Wooden Star.');
      markPuzzleSolved('clock_timing', 'Clock Timing solved! Acquired Painted Wooden Star.');
    } else {
      AudioManager.playPuzzleError();
      setClockFeedback(`Currently ${String(hourVal).padStart(2, '0')}:${String(minVal).padStart(2, '0')}. Match nap time (13:30).`);
    }
  };

  const handleMusicKey = (noteId: string, freq: number) => {
    if (isSolved) return;
    AudioManager.playTone(freq, 0.35);
    const next = [...musicSeq, noteId];
    const idx = next.length - 1;
    if (MUSIC_TARGET[idx] !== noteId) {
      AudioManager.playPuzzleError();
      setMusicSeq([]);
      setMusicFeedback('Off-key note. Replay sequence: E · C · D · A.');
      return;
    }
    setMusicSeq(next);
    if (next.length === MUSIC_TARGET.length) {
      setMusicFeedback('The lullaby plays gently through the vents. Final console ready.');
      markPuzzleSolved('music_box', 'Music Box melody restored!');
    } else {
      setMusicFeedback(`Matched ${next.join(' · ')} (${next.length}/4)`);
    }
  };

  // Ending unlock checks
  const canTruth =
    collectedDocIds.includes('doc_director_memo') &&
    (collectedDocIds.includes('doc_research_report') || inventoryIds.includes('collectible_sun_pin'));
  const canSecret =
    inventoryIds.includes('evidence_twin_note') &&
    solvedPuzzleIds.includes('music_box') &&
    collectedDocIds.includes('doc_twin_dossier');

  const titles: Record<string, string> = {
    color_sequence: 'Classroom Color Sequence',
    drawing_symbol: 'Crayon Symbol Board',
    missing_toy_parts: 'Carousel Toy Mechanism',
    cctv_investigation: 'Security CCTV Archive',
    computer_terminal: 'Director Office Terminal',
    underground_access: 'West Facility Access Panel',
    electrical_circuit: 'Underground Power Circuit',
    clock_timing: 'Nap Time Wall Clock',
    music_box: 'Kindergarten Music Box',
    final_decision: 'Final Decision Console',
  };

  const hasCassette = inventoryIds.includes('puzzle_cassette');
  const hasAccessCard = inventoryIds.includes('access_card_underground');
  const activeFeed = CCTV_FEEDS.find((f) => f.id === activeCam) ?? CCTV_FEEDS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0c14]/88 p-4">
      <div className="w-full max-w-xl bg-[#1e1928] border border-[#EFCB9A]/25 rounded-md shadow-2xl overflow-hidden kg-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#171420] border-b border-[#EFCB9A]/12">
          <div>
            <div className="text-[11px] font-mono-ui uppercase tracking-[0.2em] text-[#E7C75B]">
              {isSolved ? 'Completed' : 'Interactive Mechanism'}
            </div>
            <h2 className="font-display text-2xl text-[#F5EFE4] mt-0.5">
              {titles[activePuzzleId] ?? 'Mechanism'}
            </h2>
          </div>
          <button
            onClick={close}
            aria-label="Close puzzle"
            className="p-2 text-[#EFCB9A]/70 hover:text-[#F5EFE4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto kg-scroll space-y-5">
          {/* 1. COLOR SEQUENCE */}
          {activePuzzleId === 'color_sequence' && (
            <>
              <p className="text-sm text-[#EFCB9A]/80">{colorFeedback}</p>
              <div className="grid grid-cols-2 gap-3">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleColorPress(c.id, c.freq)}
                    className="h-24 rounded-md border border-[#F5EFE4]/20 font-semibold text-sm text-[#171820] transition-transform active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1"
                    style={{ backgroundColor: c.bg }}
                  >
                    <span>{c.label}</span>
                    {colorInput.includes(c.id) && (
                      <span className="text-[11px] font-mono-ui px-2 py-0.5 rounded bg-[#171820]/20">
                        #{colorInput.indexOf(c.id) + 1}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-[#EFCB9A]/60 pt-1">
                <span>Sequence clue: Sunny · Bunny · Ello · Garden</span>
                {isSolved && (
                  <span className="flex items-center gap-1 text-[#78A96C] font-medium">
                    <Check className="w-4 h-4" /> Unlocked
                  </span>
                )}
              </div>
            </>
          )}

          {/* 2. DRAWING SYMBOL */}
          {activePuzzleId === 'drawing_symbol' && (
            <>
              <p className="text-sm text-[#EFCB9A]/80">{symbolFeedback}</p>
              <div className="space-y-3">
                {[
                  { id: 'sunny', name: 'Sunny', choices: ['sun', 'bars', 'rabbit'] },
                  { id: 'bunny', name: 'Bunny', choices: ['elephant', 'rabbit', 'sun'] },
                  { id: 'ello', name: 'Ello', choices: ['elephant', 'bars', 'rabbit'] },
                  { id: 'giant', name: 'The Giant', choices: ['sun', 'bars', 'elephant'] },
                ].map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded bg-[#171820]/80 border border-[#EFCB9A]/12"
                  >
                    <span className="text-sm font-medium text-[#F5EFE4]">{row.name}</span>
                    <div className="flex items-center gap-2">
                      {row.choices.map((ch) => (
                        <button
                          key={ch}
                          onClick={() => {
                            AudioManager.playUiClick();
                            setSymbolPicks((prev) => ({ ...prev, [row.id]: ch }));
                          }}
                          className={`px-3 py-1.5 text-xs uppercase tracking-wider rounded border cursor-pointer ${
                            symbolPicks[row.id] === ch
                              ? 'bg-[#7954A8] border-[#E7C75B] text-[#F5EFE4]'
                              : 'bg-[#262033] border-[#EFCB9A]/15 text-[#EFCB9A]/75 hover:border-[#E7C75B]/45'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={handleSymbolCheck}
                disabled={isSolved}
                className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider rounded bg-[#E7C75B] text-[#171820] hover:bg-[#f1d574] disabled:bg-[#78A96C] disabled:text-[#171820] cursor-pointer"
              >
                {isSolved ? 'Symbols Verified' : 'Verify Drawing Match'}
              </button>
            </>
          )}

          {/* 3. MISSING TOY PARTS */}
          {activePuzzleId === 'missing_toy_parts' && (
            <>
              <p className="text-sm text-[#EFCB9A]/80">
                Insert all 3 missing parts into the carousel gear housing to unlock the Main Entrance Deadbolt Key.
              </p>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { id: 'toy_part_gear', name: 'Brass Gear', hint: 'Classroom Color Puzzle' },
                  { id: 'toy_part_spring', name: 'Toy Spring', hint: 'Cafeteria Counter' },
                  { id: 'toy_part_heart', name: 'Wooden Star', hint: 'Clock Timing (13:30)' },
                ].map((part) => {
                  const owned = inventoryIds.includes(part.id);
                  const placed = insertedParts.includes(part.id) || isSolved;
                  return (
                    <button
                      key={part.id}
                      onClick={() => handleInsertPart(part.id)}
                      disabled={!owned || placed}
                      className={`p-4 rounded border text-left transition-colors ${
                        placed
                          ? 'bg-[#223023] border-[#78A96C] text-[#F5EFE4]'
                          : owned
                            ? 'bg-[#30243D] border-[#E7C75B] text-[#F5EFE4] hover:bg-[#3f3050] cursor-pointer'
                            : 'bg-[#171820]/70 border-[#EFCB9A]/12 text-[#EFCB9A]/45 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-sm font-medium">{part.name}</div>
                      <div className="text-[11px] mt-1 font-mono-ui text-[#E7C75B]/80">
                        {placed ? 'INSTALLED' : owned ? 'CLICK TO FIT' : part.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
              {isSolved && (
                <div className="p-3 rounded bg-[#223023] border border-[#78A96C]/60 text-xs text-[#EFCB9A]">
                  Carousel melody restored! Main Entrance Deadbolt Key added to Inventory.
                </div>
              )}
            </>
          )}

          {/* 4. CCTV INVESTIGATION */}
          {activePuzzleId === 'cctv_investigation' && (
            <>
              <div className="p-4 rounded bg-[#0c1114] border border-[#78A96C]/35 font-mono-ui">
                <div className="flex items-center justify-between text-xs text-[#78A96C]">
                  <span>{activeFeed.name}</span>
                  <span>{activeFeed.status}</span>
                </div>
                <div className="my-5 h-28 rounded bg-[#141d22] border border-[#78A96C]/20 flex flex-col items-center justify-center px-4 text-center relative overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-15 pointer-events-none"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(0deg, #78A96C 0px, #78A96C 1px, transparent 1px, transparent 4px)',
                    }}
                  />
                  <span className="text-[11px] uppercase tracking-widest text-[#E7C75B] relative">
                    Archive Frame · Oct 15, 1998
                  </span>
                  <p className="text-xs text-[#EFCB9A]/90 mt-2 relative max-w-sm">
                    {activeFeed.clue}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CCTV_FEEDS.map((f, i) => (
                    <button
                      key={f.id}
                      onClick={() => handleCamSelect(f.id)}
                      className={`py-2 text-xs rounded border cursor-pointer ${
                        activeCam === f.id
                          ? 'bg-[#78A96C] text-[#171820] border-[#78A96C] font-semibold'
                          : 'bg-[#172126] text-[#EFCB9A]/75 border-[#78A96C]/25 hover:border-[#78A96C]'
                      }`}
                    >
                      CAM 0{i + 1}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() =>
                  markPuzzleSolved('cctv_investigation', 'Security footage logged! PIN 1984 confirmed.')
                }
                disabled={isSolved || !viewedCams.includes('cam2')}
                className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider rounded bg-[#E7C75B] text-[#171820] hover:bg-[#f1d574] disabled:bg-[#30243D] disabled:text-[#EFCB9A]/45 cursor-pointer"
              >
                {isSolved
                  ? 'Anomaly Logged (PIN: 1984)'
                  : viewedCams.includes('cam2')
                    ? 'Log Corridor Anomaly'
                    : 'Inspect CAM 02 First'}
              </button>
            </>
          )}

          {/* 5. COMPUTER TERMINAL (PIN 1984) */}
          {activePuzzleId === 'computer_terminal' && (
            <>
              <div className="p-4 rounded bg-[#0e1418] border border-[#5799CB]/35 font-mono-ui text-center">
                <div className="flex items-center justify-center gap-2 text-xs text-[#5799CB] mb-2">
                  <Cpu className="w-4 h-4" />
                  <span>SUNFLOWER OS v2.4 · CLEARANCE</span>
                </div>
                <div className="text-2xl tracking-[0.45em] text-[#E7C75B] py-2 bg-[#162027] rounded border border-[#5799CB]/20">
                  {isSolved ? '1984' : pin.padEnd(4, '•')}
                </div>
                <p className="text-xs text-[#EFCB9A]/75 mt-2">{pinFeedback}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      if (k === 'C') {
                        AudioManager.playSwitchClick();
                        setPin('');
                      } else if (k === 'OK') {
                        handlePinSubmit();
                      } else {
                        handlePinKey(k);
                      }
                    }}
                    className={`py-3 rounded text-sm font-mono-ui font-semibold border cursor-pointer ${
                      k === 'OK'
                        ? 'bg-[#E7C75B] text-[#171820] border-[#E7C75B]'
                        : k === 'C'
                          ? 'bg-[#30243D] text-[#D99054] border-[#EFCB9A]/15'
                          : 'bg-[#171820] text-[#F5EFE4] border-[#EFCB9A]/18 hover:border-[#5799CB]'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* 6. UNDERGROUND ACCESS PANEL */}
          {activePuzzleId === 'underground_access' && (
            <>
              <div className="flex items-center justify-between p-3.5 rounded bg-[#171820] border border-[#EFCB9A]/15">
                <div className="flex items-center gap-2.5 text-sm">
                  {hasAccessCard ? (
                    <KeyRound className="w-4 h-4 text-[#78A96C]" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#D99054]" />
                  )}
                  <span className="text-[#F5EFE4]">Underground Access Card #0014</span>
                </div>
                <span className={`text-xs font-mono-ui ${hasAccessCard ? 'text-[#78A96C]' : 'text-[#D99054]'}`}>
                  {hasAccessCard ? 'SWIPED' : 'MISSING'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {breakers.map((on, i) => (
                  <button
                    key={i}
                    onClick={() => handleToggleBreaker(i)}
                    className={`p-4 rounded border text-center cursor-pointer transition-colors ${
                      on
                        ? 'bg-[#223023] border-[#78A96C] text-[#F5EFE4]'
                        : 'bg-[#171820] border-[#EFCB9A]/15 text-[#EFCB9A]/65'
                    }`}
                  >
                    <Zap className={`w-5 h-5 mx-auto mb-1 ${on ? 'text-[#E7C75B]' : 'text-[#EFCB9A]/35'}`} />
                    <div className="text-xs font-mono-ui">BOLT {i + 1}</div>
                    <div className="text-[11px] mt-0.5">{on ? 'OPEN' : 'LOCKED'}</div>
                  </button>
                ))}
              </div>
              <button
                onClick={handleEngageUnderground}
                disabled={isSolved}
                className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider rounded bg-[#E7C75B] text-[#171820] hover:bg-[#f1d574] disabled:bg-[#78A96C] cursor-pointer"
              >
                {isSolved
                  ? 'Steel Door Unbolted'
                  : !hasAccessCard
                    ? 'Need Access Card from Director Terminal'
                    : !breakers.every(Boolean)
                      ? 'Flip All 3 Bolt Breakers ON'
                      : 'Retract Heavy Steel Bolts'}
              </button>
            </>
          )}

          {/* 7. ELECTRICAL CIRCUIT */}
          {activePuzzleId === 'electrical_circuit' && (
            <>
              <p className="text-sm text-[#EFCB9A]/80">
                Click each relay switch until all 4 conduits align straight (`0°`) to energize The Twin’s vault.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {circuitTurns.map((turn, i) => {
                  const aligned = turn === 0 || isSolved;
                  return (
                    <button
                      key={i}
                      onClick={() => handleRotateCircuit(i)}
                      className={`p-4 rounded border flex flex-col items-center gap-2 cursor-pointer transition-colors ${
                        aligned
                          ? 'bg-[#1e3139] border-[#5799CB] text-[#F5EFE4]'
                          : 'bg-[#171820] border-[#EFCB9A]/15 text-[#EFCB9A]/70'
                      }`}
                    >
                      <div
                        className="w-10 h-2 rounded transition-transform duration-150"
                        style={{
                          transform: `rotate(${isSolved ? 0 : turn * 90}deg)`,
                          backgroundColor: aligned ? '#78A96C' : '#D99054',
                        }}
                      />
                      <span className="text-xs font-mono-ui">{CIRCUIT_LABELS[i]}</span>
                      <span className="text-[10px] uppercase tracking-wider">
                        {aligned ? 'LIVE' : `${turn * 90}°`}
                      </span>
                    </button>
                  );
                })}
              </div>
              {isSolved && (
                <div className="p-3 rounded bg-[#223023] border border-[#78A96C]/60 text-xs text-[#EFCB9A]">
                  Power stabilized! Twin Pendant Half recovered from the relay compartment.
                </div>
              )}
            </>
          )}

          {/* 8. CLOCK TIMING (13:30) */}
          {activePuzzleId === 'clock_timing' && (
            <>
              <p className="text-sm text-[#EFCB9A]/80">{clockFeedback}</p>
              <div className="p-5 rounded bg-[#171820] border border-[#E7C75B]/25 text-center space-y-4">
                <div className="flex items-center justify-center gap-2 text-3xl font-mono-ui text-[#E7C75B]">
                  <Clock className="w-6 h-6" />
                  <span>
                    {String(hourVal).padStart(2, '0')}:{String(minVal).padStart(2, '0')}
                  </span>
                </div>
                <div className="space-y-3 text-left max-w-sm mx-auto">
                  <label className="block text-xs text-[#EFCB9A]/75">
                    Hour ({hourVal})
                    <input
                      type="range"
                      min={8}
                      max={18}
                      step={1}
                      value={hourVal}
                      onChange={(e) => setHourVal(Number(e.target.value))}
                      className="kg-slider w-full mt-1"
                    />
                  </label>
                  <label className="block text-xs text-[#EFCB9A]/75">
                    Minute ({String(minVal).padStart(2, '0')})
                    <input
                      type="range"
                      min={0}
                      max={55}
                      step={5}
                      value={minVal}
                      onChange={(e) => setMinVal(Number(e.target.value))}
                      className="kg-slider w-full mt-1"
                    />
                  </label>
                </div>
              </div>
              <button
                onClick={handleCheckClock}
                disabled={isSolved}
                className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider rounded bg-[#E7C75B] text-[#171820] hover:bg-[#f1d574] disabled:bg-[#78A96C] cursor-pointer"
              >
                {isSolved ? 'Chime Activated' : 'Chime Afternoon Bell'}
              </button>
            </>
          )}

          {/* 9. MUSIC BOX */}
          {activePuzzleId === 'music_box' && (
            <>
              <div className="flex items-center justify-between text-xs p-3 rounded bg-[#171820] border border-[#EFCB9A]/12">
                <span className="flex items-center gap-2 text-[#EFCB9A]/85">
                  <Music className="w-4 h-4 text-[#7954A8]" />
                  {hasCassette ? 'Lullaby Cassette Loaded' : 'No cassette found (Preview hint active)'}
                </span>
                <button
                  onClick={() => {
                    MUSIC_TARGET.forEach((n, idx) => {
                      const found = MUSIC_NOTES.find((m) => m.id === n);
                      if (found) {
                        window.setTimeout(() => AudioManager.playTone(found.freq, 0.25), idx * 320);
                      }
                    });
                  }}
                  className="flex items-center gap-1 text-[#E7C75B] hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Play Cue
                </button>
              </div>
              <p className="text-sm text-[#EFCB9A]/80">{musicFeedback}</p>
              <div className="grid grid-cols-4 gap-3">
                {MUSIC_NOTES.map((note) => (
                  <button
                    key={note.id}
                    onClick={() => handleMusicKey(note.id, note.freq)}
                    className="h-24 rounded-md bg-[#f0e7d5] text-[#231d29] font-display text-2xl font-bold border-b-4 border-[#9f8f77] active:translate-y-0.5 hover:bg-[#fff6e3] cursor-pointer"
                  >
                    {note.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* 10. FINAL DECISION (3 Endings) */}
          {activePuzzleId === 'final_decision' && (
            <div className="space-y-3">
              <p className="text-sm text-[#EFCB9A]/80">
                The front deadbolt hums under emergency power. Decide how your night at Sunflower Kindergarten ends.
              </p>

              <button
                onClick={() => triggerEnding('escape')}
                className="w-full text-left p-4 rounded bg-[#171820] border border-[#E7C75B]/35 hover:border-[#E7C75B] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg text-[#F5EFE4] flex items-center gap-2">
                    <Sun className="w-4 h-4 text-[#E7C75B]" /> Ending A · Escape
                  </span>
                  <span className="text-[11px] font-mono-ui text-[#78A96C]">AVAILABLE</span>
                </div>
                <p className="text-xs text-[#EFCB9A]/70 mt-1">
                  Unlatch the entrance doors and leave before dawn breaks, keeping the mascots sealed behind you.
                </p>
              </button>

              <button
                disabled={!canTruth}
                onClick={() => triggerEnding('truth')}
                className={`w-full text-left p-4 rounded border transition-colors ${
                  canTruth
                    ? 'bg-[#221c33] border-[#5799CB] hover:bg-[#2c2442] cursor-pointer'
                    : 'bg-[#171820]/60 border-[#EFCB9A]/12 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg text-[#F5EFE4] flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-[#5799CB]" /> Ending B · The Truth
                  </span>
                  <span className="text-[11px] font-mono-ui text-[#E7C75B]">
                    {canTruth ? 'UNLOCKED' : 'NEED MEMO + REPORT/PIN'}
                  </span>
                </div>
                <p className="text-xs text-[#EFCB9A]/70 mt-1">
                  Broadcast the archived records and free the building from what was hidden in 1998.
                </p>
              </button>

              <button
                disabled={!canSecret}
                onClick={() => triggerEnding('secret')}
                className={`w-full text-left p-4 rounded border transition-colors ${
                  canSecret
                    ? 'bg-[#2c1f35] border-[#7954A8] hover:bg-[#382744] cursor-pointer'
                    : 'bg-[#171820]/60 border-[#EFCB9A]/12 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg text-[#F5EFE4] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#E7C75B]" /> Ending C · The Secret
                  </span>
                  <span className="text-[11px] font-mono-ui text-[#E7C75B]">
                    {canSecret ? 'UNLOCKED' : 'NEED PENDANT + MUSIC + FILE 011'}
                  </span>
                </div>
                <p className="text-xs text-[#EFCB9A]/70 mt-1">
                  Answer The Twin’s lullaby with Pip and Mimi beside you and reveal the forgotten prototype.
                </p>
              </button>

              <div className="flex items-center gap-2 text-[11px] text-[#EFCB9A]/55 pt-1">
                <Rabbit className="w-3.5 h-3.5 text-[#7954A8]" />
                <span>You can return to explore and unlock other endings anytime.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
