import { useEffect, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { CHAPTERS } from '../../data/chapters';
import { AudioManager } from '../../systems/AudioManager';

export function MainMenu() {
  const phase = useGameStore((s) => s.phase);
  const hasSaveFile = useGameStore((s) => s.hasSaveFile);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const muted = useGameStore((s) => s.settings.muted);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const startChapter = useGameStore((s) => s.startChapter);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const unlockedEndings = useGameStore((s) => s.unlockedEndings);
  const skipIntro = useGameStore((s) => s.skipIntro);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [showIntroTitle, setShowIntroTitle] = useState(false);

  useEffect(() => {
    if (phase !== 'intro') {
      setShowIntroTitle(false);
      return;
    }
    const t = window.setTimeout(() => setShowIntroTitle(true), 2400);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === 'intro') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-between p-8 sm:p-12 pointer-events-none">
        <div className="w-full flex justify-end pointer-events-auto">
          <button
            onClick={skipIntro}
            className="px-4 py-2 text-xs font-medium tracking-wider uppercase text-[#EFCB9A] bg-[#171820]/80 border border-[#EFCB9A]/25 rounded hover:bg-[#30243D] transition-colors cursor-pointer"
          >
            O‘tkazib yuborish
          </button>
        </div>

        <div
          className={`text-center transition-all duration-1000 ${
            showIntroTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-wide text-[#EFCB9A] drop-shadow-lg">
            Bog‘cha
          </h1>
          <p className="mt-3 text-sm sm:text-base tracking-[0.26em] uppercase text-[#E7C75B]">
            Hech qachon unutmagan joy
          </p>
        </div>

        <div className="text-xs text-[#EFCB9A]/60 tracking-widest uppercase">
          Quyoshgul bog‘chasi · Oktyabr 1998
        </div>
      </div>
    );
  }

  if (phase !== 'main_menu') return null;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between">
      {/* Left gradient scrim for crisp WCAG AA contrast against the live 3D reception */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,15,24,0.88) 0%, rgba(23,24,32,0.58) 44%, rgba(23,24,32,0.12) 100%)',
        }}
      />

      {/* Top right audio toggle */}
      <div className="relative z-10 flex justify-end p-6 sm:p-8">
        <button
          onClick={() => {
            AudioManager.unlock();
            AudioManager.playUiClick();
            updateSettings({ muted: !muted });
          }}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex items-center gap-2 px-3 py-2 text-xs text-[#EFCB9A]/85 bg-[#171820]/75 border border-[#EFCB9A]/20 rounded hover:border-[#E7C75B]/50 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#D99054]" /> : <Volume2 className="w-4 h-4 text-[#E7C75B]" />}
          <span className="whitespace-nowrap">{muted ? 'Ovoz o‘chiq' : 'Ovoz yoniq'}</span>
        </button>
      </div>

      {/* Main Editorial Title & Menu Stack */}
      <div className="relative z-10 px-8 sm:px-16 pb-14 sm:pb-20 max-w-xl">
        <p className="text-xs tracking-[0.26em] uppercase text-[#E7C75B]/90 mb-3">
          Quyoshgul bog‘chasi · Simon Says
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-bold leading-[1.05] text-[#F5EFE4] mb-3">
          The Kindergarten
        </h1>
        <p className="font-display text-lg sm:text-xl italic text-[#EFCB9A]/80 mb-10">
          Hech qachon unutmagan joy
        </p>

        <nav className="flex flex-col items-start gap-2.5" aria-label="Asosiy menyu">
          <button
            onMouseEnter={() => AudioManager.playUiHover()}
            onClick={() => startNewGame(false)}
            className="w-60 text-left px-5 py-3 text-sm font-semibold tracking-wider uppercase text-[#171820] bg-[#E7C75B] rounded hover:bg-[#f0d473] transition-colors cursor-pointer"
          >
            Yangi o‘yin
          </button>

          <button
            onMouseEnter={() => AudioManager.playUiHover()}
            disabled={!hasSaveFile}
            onClick={() => continueSavedGame()}
            className={`w-60 text-left px-5 py-2.5 text-sm font-medium tracking-wider uppercase rounded border transition-colors ${
              hasSaveFile
                ? 'text-[#F5EFE4] bg-[#30243D]/75 border-[#EFCB9A]/25 hover:bg-[#30243D] hover:border-[#E7C75B]/60 cursor-pointer'
                : 'text-[#EFCB9A]/35 bg-[#171820]/45 border-[#EFCB9A]/10 cursor-not-allowed'
            }`}
          >
            Davom etish
          </button>

          <button
            onMouseEnter={() => AudioManager.playUiHover()}
            onClick={() => {
              AudioManager.unlock();
              AudioManager.playUiClick();
              setActiveOverlay('chapters');
            }}
            className="w-60 text-left px-5 py-2.5 text-sm font-medium tracking-wider uppercase text-[#EFCB9A] bg-[#171820]/65 border border-[#EFCB9A]/20 rounded hover:bg-[#30243D]/80 hover:border-[#7954A8] transition-colors cursor-pointer"
          >
            Boblar tanlash
          </button>

          <button
            onMouseEnter={() => AudioManager.playUiHover()}
            onClick={() => {
              AudioManager.unlock();
              AudioManager.playUiClick();
              setActiveOverlay('settings');
            }}
            className="w-60 text-left px-5 py-2.5 text-sm font-medium tracking-wider uppercase text-[#EFCB9A] bg-[#171820]/65 border border-[#EFCB9A]/20 rounded hover:bg-[#30243D]/80 hover:border-[#7954A8] transition-colors cursor-pointer"
          >
            Sozlamalar
          </button>

          <button
            onMouseEnter={() => AudioManager.playUiHover()}
            onClick={() => {
              AudioManager.unlock();
              AudioManager.playUiClick();
              setActiveOverlay('credits');
            }}
            className="w-60 text-left px-5 py-2.5 text-sm font-medium tracking-wider uppercase text-[#EFCB9A]/85 bg-transparent border border-transparent rounded hover:text-[#F5EFE4] hover:border-[#EFCB9A]/20 transition-colors cursor-pointer"
          >
            Mualliflar
          </button>
        </nav>

        <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-[#EFCB9A]/55">
          <span>WASD Yurish</span>
          <span aria-hidden="true">·</span>
          <span>F Fonar</span>
          <span aria-hidden="true">·</span>
          <span>E Foydalanish</span>
          <span aria-hidden="true">·</span>
          <button
            onClick={() => {
              AudioManager.unlock();
              useGameStore.getState().beginIntro();
            }}
            className="underline hover:text-[#E7C75B] transition-colors cursor-pointer"
          >
            Kirishni qayta ko‘rish
          </button>
        </div>
      </div>

      {/* Chapter Select Modal */}
      {activeOverlay === 'chapters' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0e0d14]/82 p-4">
          <div className="w-full max-w-2xl bg-[#1f1a29] border border-[#EFCB9A]/20 rounded-md p-6 sm:p-8 kg-fade-in">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#EFCB9A]/12">
              <h2 className="font-display text-2xl text-[#F5EFE4]">Boblar tanlash</h2>
              <button
                onClick={() => setActiveOverlay('none')}
                className="p-2 text-[#EFCB9A]/70 hover:text-[#F5EFE4] cursor-pointer"
                aria-label="Yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto kg-scroll pr-1">
              {CHAPTERS.map((ch) => (
                <div
                  key={ch.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded bg-[#171820]/80 border border-[#EFCB9A]/12"
                >
                  <div>
                    <div className="text-xs text-[#E7C75B]/85 mb-1">
                      {ch.number}-bob · {ch.subtitle}
                    </div>
                    <h3 className="font-display text-lg text-[#F5EFE4]">{ch.title}</h3>
                    <p className="text-xs text-[#EFCB9A]/65 mt-1 max-w-md">{ch.description}</p>
                  </div>
                  <button
                    disabled={!ch.unlocked}
                    onClick={() => startChapter(ch.id)}
                    className={`px-4 py-2 text-xs font-medium uppercase tracking-wider rounded shrink-0 whitespace-nowrap ${
                      ch.unlocked
                        ? 'bg-[#7954A8] text-[#F5EFE4] hover:bg-[#8c66bd] cursor-pointer'
                        : 'bg-[#30243D]/40 text-[#EFCB9A]/35 cursor-not-allowed'
                    }`}
                  >
                    {ch.unlocked ? 'Boshlash' : 'Yopiq'}
                  </button>
                </div>
              ))}
            </div>
            {unlockedEndings.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#EFCB9A]/10 text-xs text-[#E7C75B]/80 font-mono-ui">
                Ochilgan yakunlar: {unlockedEndings.length} / 3
              </div>
            )}
          </div>
        </div>
      )}

      {/* Credits Modal */}
      {activeOverlay === 'credits' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0e0d14]/82 p-4">
          <div className="w-full max-w-md bg-[#1f1a29] border border-[#EFCB9A]/20 rounded-md p-6 sm:p-8 kg-fade-in">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#EFCB9A]/12">
              <h2 className="font-display text-2xl text-[#F5EFE4]">Mualliflar</h2>
              <button
                onClick={() => setActiveOverlay('none')}
                className="p-2 text-[#EFCB9A]/70 hover:text-[#F5EFE4] cursor-pointer"
                aria-label="Yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm text-[#EFCB9A]/85">
              <div>
                <div className="text-xs uppercase tracking-wider text-[#E7C75B]">Loyiha</div>
                <div>The Kindergarten: Hech qachon unutmagan joy</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-[#E7C75B]">Nashr</div>
                <div>To‘liq versiya — 5 bob · 10 jumboq · 3 yakun · Suzy va Arvohlar</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-[#E7C75B]">Asosiy qahramonlar</div>
                <div>Suzy · Sunny · Bunny · Ello · Pip · Mimi · Gigant · 8 qo‘g‘irchoq</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
