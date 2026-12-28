import { Maximize, Upload, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { GraphicsQuality } from '../../types/game';
import { AudioManager } from '../../systems/AudioManager';

export function SettingsPanel() {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const settings = useGameStore((s) => s.settings);
  const customGhostImages = useGameStore((s) => s.customGhostImages);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setCustomGhostImage = useGameStore((s) => s.setCustomGhostImage);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);

  if (activeOverlay !== 'settings') return null;

  const toggleFullscreen = () => {
    AudioManager.playUiClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleUploadGhost = (slot: 0 | 1 | 2, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomGhostImage(slot, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0d14]/86 p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#1f1a29] border border-[#EFCB9A]/22 rounded-md overflow-hidden kg-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFCB9A]/12 shrink-0">
          <h2 className="font-display text-2xl text-[#F5EFE4]">Sozlamalar</h2>
          <button
            onClick={() => {
              AudioManager.playUiClick();
              setActiveOverlay('none');
            }}
            className="p-2 text-[#EFCB9A]/70 hover:text-[#F5EFE4] cursor-pointer"
            aria-label="Sozlamalarni yopish"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto kg-scroll space-y-7 text-sm">
          {/* Graphics */}
          <section>
            <h3 className="text-xs uppercase tracking-[0.2em] text-[#E7C75B] mb-3">Grafika va ekran</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-[#EFCB9A]/75 mb-2">Sifat darajasi</div>
                <div className="flex items-center gap-1 p-1 bg-[#171820] rounded border border-[#EFCB9A]/12">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => {
                        AudioManager.playUiClick();
                        updateSettings({ graphicsQuality: q });
                      }}
                      className={`flex-1 py-1.5 text-xs uppercase font-medium rounded transition-colors cursor-pointer ${
                        settings.graphicsQuality === q
                          ? 'bg-[#7954A8] text-[#F5EFE4]'
                          : 'text-[#EFCB9A]/65 hover:text-[#F5EFE4]'
                      }`}
                    >
                      {q === 'low' ? 'Past' : q === 'medium' ? 'O‘rta' : 'Yuqori'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[#EFCB9A]/75 mb-2">
                  <span>Ekran aniqligi</span>
                  <span className="font-mono-ui text-[#E7C75B]">{Math.round(settings.resolutionScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.25}
                  step={0.05}
                  value={settings.resolutionScale}
                  onChange={(e) => updateSettings({ resolutionScale: Number(e.target.value) })}
                  className="kg-slider w-full"
                />
                <button
                  onClick={toggleFullscreen}
                  className="mt-3 flex items-center gap-2 text-xs text-[#EFCB9A]/85 hover:text-[#E7C75B] cursor-pointer"
                >
                  <Maximize className="w-3.5 h-3.5" />
                  <span>To‘liq ekran</span>
                </button>
              </div>
            </div>
          </section>

          {/* Audio */}
          <section className="pt-4 border-t border-[#EFCB9A]/10">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#E7C75B]">Ovoz kanallari</h3>
              <label className="flex items-center gap-2 text-xs text-[#EFCB9A]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => updateSettings({ muted: e.target.checked })}
                  className="accent-[#7954A8]"
                />
                Ovozni o‘chirish
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { key: 'masterVolume' as const, label: 'Asosiy ovoz' },
                { key: 'ambientVolume' as const, label: 'Atmosfera shovqini' },
                { key: 'musicVolume' as const, label: 'Musiqa qutisi' },
                { key: 'effectsVolume' as const, label: 'Effektlar va qichqiriqlar' },
              ].map((ch) => (
                <div key={ch.key}>
                  <div className="flex justify-between text-xs text-[#EFCB9A]/75 mb-1.5">
                    <span>{ch.label}</span>
                    <span className="font-mono-ui text-[#E7C75B]">
                      {Math.round(settings[ch.key] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={settings[ch.key]}
                    onChange={(e) => updateSettings({ [ch.key]: Number(e.target.value) })}
                    className="kg-slider w-full"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Custom Ghost Image Upload */}
          <section className="pt-4 border-t border-[#EFCB9A]/10">
            <h3 className="text-xs uppercase tracking-[0.2em] text-[#E7C75B] mb-2">
              Arvoh rasmlarini yuklash (ixtiyoriy)
            </h3>
            <p className="text-xs text-[#EFCB9A]/65 mb-3">
              O‘zingizdagi arvoh rasmlarini yuklasangiz, xonalarda va ortingizga qaraganingizda o‘sha rasmlar chiqadi.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {([0, 1, 2] as const).map((slot) => (
                <label
                  key={slot}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded bg-[#171820] border border-[#EFCB9A]/18 hover:border-[#E7C75B]/55 text-xs text-[#EFCB9A]/80 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#E7C75B]" />
                  <span>{slot === 1 ? 'Suzy / Maxluq' : `Arvoh #${slot + 1}`}</span>
                  <span className="text-[10px] font-mono-ui text-[#78A96C]">
                    {customGhostImages[slot] ? 'Yuklangan' : 'Standart'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadGhost(slot, e.target.files?.[0])}
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Controls */}
          <section className="pt-4 border-t border-[#EFCB9A]/10">
            <h3 className="text-xs uppercase tracking-[0.2em] text-[#E7C75B] mb-3">Boshqaruv va o‘yin</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs text-[#EFCB9A]/75 mb-1.5">
                  <span>Sichqoncha sezgirligi</span>
                  <span className="font-mono-ui text-[#E7C75B]">{settings.mouseSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) => updateSettings({ mouseSensitivity: Number(e.target.value) })}
                  className="kg-slider w-full"
                />
              </div>
              <div className="space-y-2.5 text-xs text-[#EFCB9A]/85">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.invertMouse}
                    onChange={(e) => updateSettings({ invertMouse: e.target.checked })}
                    className="accent-[#7954A8]"
                  />
                  Vertikal qarashni teskari qilish
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.interactionHints}
                    onChange={(e) => updateSettings({ interactionHints: e.target.checked })}
                    className="accent-[#7954A8]"
                  />
                  Maslahat yozuvlarini ko‘rsatish
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.subtitles}
                    onChange={(e) => updateSettings({ subtitles: e.target.checked })}
                    className="accent-[#7954A8]"
                  />
                  Subtitrlarni yoqish
                </label>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#EFCB9A]/10 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#EFCB9A]/60 font-mono-ui">
              <span>W/A/S/D Yurish</span>
              <span>Shift Yugurish</span>
              <span>C Egilish</span>
              <span>E Foydalanish</span>
              <span>F Fonar</span>
              <span>Q Hamroh</span>
              <span>Tab Sumka</span>
              <span>J Jurnal</span>
              <span>ESC Pauza</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
