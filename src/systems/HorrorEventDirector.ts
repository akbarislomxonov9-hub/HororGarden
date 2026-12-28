import { AudioManager } from './AudioManager';

export type HorrorEventType =
  | 'flicker_corridor'
  | 'distant_knock'
  | 'music_box_whisper'
  | 'doll_shift'
  | 'lights_dip';

interface ScheduledEvent {
  id: HorrorEventType;
  cooldownSec: number;
  lastTriggered: number;
}

/**
 * Uzbek atmospheric Horror Event Director scheduling flickers, knocks,
 * whispers, and sudden room scare cues tied to exploration.
 */
class HorrorEventDirectorImpl {
  private events: Record<HorrorEventType, ScheduledEvent> = {
    flicker_corridor: { id: 'flicker_corridor', cooldownSec: 36, lastTriggered: -100 },
    distant_knock: { id: 'distant_knock', cooldownSec: 44, lastTriggered: -100 },
    music_box_whisper: { id: 'music_box_whisper', cooldownSec: 40, lastTriggered: -100 },
    doll_shift: { id: 'doll_shift', cooldownSec: 48, lastTriggered: -100 },
    lights_dip: { id: 'lights_dip', cooldownSec: 52, lastTriggered: -100 },
  };
  private globalCooldownUntil = 12;
  private flickerActiveUntil = 0;
  private lastRandomScareAt = 14;

  public isFlickerBurstActive(elapsed: number): boolean {
    return elapsed < this.flickerActiveUntil;
  }

  public shouldTriggerRoomRandomScare(elapsed: number, room: string): boolean {
    if (room === 'exterior') return false;
    if (elapsed - this.lastRandomScareAt < 22) return false;
    if (Math.random() < 0.009) {
      this.lastRandomScareAt = elapsed;
      return true;
    }
    return false;
  }

  public markScareNow(elapsed: number): void {
    this.lastRandomScareAt = elapsed;
  }

  public tick(
    elapsed: number,
    room: string,
    solvedCount: number,
    onSubtitle: (msg: string) => void,
    onLightToggle?: () => void
  ): void {
    if (elapsed < this.globalCooldownUntil) return;
    if (room === 'exterior') return;

    const tensionFactor = Math.min(1, 0.35 + solvedCount * 0.14);
    if (Math.random() > 0.018 * tensionFactor) return;

    const candidates: HorrorEventType[] = ['distant_knock', 'music_box_whisper', 'flicker_corridor'];
    if (room === 'corridor' || room === 'underground') candidates.push('lights_dip');
    if (room === 'classroom' || room === 'sleeping_room') candidates.push('doll_shift');

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const evt = this.events[pick];
    if (elapsed - evt.lastTriggered < evt.cooldownSec) return;

    evt.lastTriggered = elapsed;
    this.globalCooldownUntil = elapsed + 20;

    switch (pick) {
      case 'flicker_corridor':
        this.flickerActiveUntil = elapsed + 3.2;
        AudioManager.playHorrorSting();
        onSubtitle('Shiftdagi chiroqlar birdan miltillay boshladi...');
        AudioManager.speakUzbek('Chiroqlar... o‘chmoqda.', { pitch: 0.65, rate: 0.85 });
        break;
      case 'distant_knock':
        AudioManager.playDoorLocked();
        onSubtitle('G‘arbiy eshikdan uch marta sekin taqillash eshitildi.');
        AudioManager.speakUzbek('Eshikni... ochma.', { pitch: 0.58, rate: 0.82 });
        break;
      case 'music_box_whisper':
        AudioManager.playDollChime();
        onSubtitle('Yaqin joyda musiqa qutisi o‘zidan-o‘zi chalindi.');
        break;
      case 'doll_shift':
        AudioManager.playTone(320, 0.3, 'triangle', 0.05);
        onSubtitle('Hov anavi qo‘g‘irchoq boshini burdimi?..');
        AudioManager.speakUzbek('Menga qara... Jilmay.', { pitch: 0.72, rate: 0.88 });
        break;
      case 'lights_dip':
        if (onLightToggle) {
          onLightToggle();
          window.setTimeout(onLightToggle, 1400);
        }
        AudioManager.playSwitchClick();
        onSubtitle('Elektr toki bir lahzaga uzilib qoldi.');
        break;
    }
  }
}

export const HorrorEventDirector = new HorrorEventDirectorImpl();
