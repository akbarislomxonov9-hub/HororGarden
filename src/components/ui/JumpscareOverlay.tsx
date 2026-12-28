import { useGameStore } from '../../store/useGameStore';
import ghostOne from '../../assets/images/smiling_ghost_one_1798444117265.jpg';
import creatureTwo from '../../assets/images/smiling_creature_two_1798444117838.jpg';
import shadowThree from '../../assets/images/smiling_shadow_three_1798444117149.jpg';
import suzyNormal from '../../assets/images/suzy_tv_normal_1798444181766.jpg';
import suzyScary from '../../assets/images/suzy_tv_scary_1798444182482.jpg';

const DEFAULT_GHOST_IMAGES: [string, string, string] = [ghostOne, creatureTwo, shadowThree];

export function JumpscareOverlay() {
  const activeScare = useGameStore((s) => s.activeScare);
  const activeChallenge = useGameStore((s) => s.activeChallenge);
  const customGhostImages = useGameStore((s) => s.customGhostImages);
  const phase = useGameStore((s) => s.phase);

  if (phase !== 'playing') return null;

  const getScareSrc = () => {
    if (!activeScare) return suzyScary;
    const custom = customGhostImages[activeScare.imageIndex];
    if (custom) return custom;
    // Signature double-scare (turn back -> return front) & challenge fail slam Suzy's terrifying grin or the smiling creature!
    if (activeScare.kind === 'return_front') return suzyScary;
    if (activeScare.kind === 'challenge_fail') return activeScare.id % 2 === 0 ? suzyScary : creatureTwo;
    return DEFAULT_GHOST_IMAGES[activeScare.imageIndex] ?? ghostOne;
  };

  const showUrgentSuzy = activeChallenge && activeChallenge.timeLeft < 2.2;
  const challengeImage =
    activeChallenge && customGhostImages[activeChallenge.imageIndex]
      ? (customGhostImages[activeChallenge.imageIndex] as string)
      : showUrgentSuzy
        ? suzyScary
        : suzyNormal;

  const pct = activeChallenge
    ? Math.max(0, Math.min(100, (activeChallenge.timeLeft / activeChallenge.totalTime) * 100))
    : 0;

  return (
    <>
      {/* Full-Screen Sudden Jumpscare Flash & Smiling Ghost / Suzy Slam */}
      {activeScare && (
        <div
          key={activeScare.id}
          className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center bg-[#09070d] overflow-hidden"
        >
          {/* Sudden white/crimson impact flash */}
          <div
            className="fixed inset-0 kg-flash pointer-events-none"
            style={{
              backgroundColor:
                activeScare.kind === 'return_front' || activeScare.kind === 'challenge_fail'
                  ? '#b91c1c'
                  : '#f5efe4',
            }}
          />

          {/* Zooming shaking horror portrait */}
          <img
            src={getScareSrc()}
            alt="Arvoh"
            className="w-full h-full object-cover kg-jumpscare-pop select-none"
            draggable={false}
          />

          {/* CRT scanlines */}
          <div
            className="fixed inset-0 opacity-28 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 2px, transparent 2px, transparent 6px)',
            }}
          />

          {/* Huge Uzbek Scary Shout */}
          <div className="fixed bottom-14 left-1/2 -translate-x-1/2 w-[90%] max-w-2xl text-center px-6 py-3 bg-[#100b14]/92 border-2 border-[#e7c75b]/70 rounded">
            <div className="text-[11px] font-mono-ui uppercase tracking-[0.28em] text-[#e7c75b] mb-1">
              {activeScare.kind === 'return_front' ? 'SUZY AYTADI...' : 'ARVOH UYG‘ONDI'}
            </div>
            <div className="font-display text-2xl sm:text-4xl font-bold text-[#f5efe4] tracking-wide">
              {activeScare.uzbekLine}
            </div>
          </div>
        </div>
      )}

      {/* Active Simon Says / Suzy Uzbek Scary Challenge Card */}
      {!activeScare && activeChallenge && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md pointer-events-none kg-fade-in">
          <div className="bg-[#18111f]/95 border-2 border-[#d99054] rounded-md overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3.5 p-3">
              <div className="w-20 h-16 shrink-0 rounded overflow-hidden border border-[#e7c75b]/50 bg-[#0d0a12]">
                <img
                  src={challengeImage}
                  alt="Suzy"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[11px] font-mono-ui uppercase tracking-wider">
                  <span className="text-[#e7c75b]">SUZY · {activeChallenge.title}</span>
                  <span className="text-[#f08b8b] font-semibold">
                    {activeChallenge.timeLeft.toFixed(1)}s
                  </span>
                </div>
                <div className="font-display text-base sm:text-lg font-bold text-[#f5efe4] leading-snug mt-0.5">
                  {activeChallenge.uzbekDemand}
                </div>
                <div className="text-[11px] text-[#efcb9a]/75 mt-0.5">{activeChallenge.hint}</div>
              </div>
            </div>
            <div className="h-1.5 w-full bg-[#30243d]">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${pct}%`,
                  backgroundColor: pct > 35 ? '#e7c75b' : '#c94040',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
