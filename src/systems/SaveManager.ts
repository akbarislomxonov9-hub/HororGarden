import { GameSettings, SaveDataV2 } from '../types/game';

const SAVE_STORAGE_KEY_V2 = 'kindergarten_never_forgot_save_v2';
const SAVE_STORAGE_KEY_V1 = 'kindergarten_never_forgot_save_v1';
const SETTINGS_STORAGE_KEY = 'kindergarten_never_forgot_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'medium',
  resolutionScale: 1,
  masterVolume: 0.78,
  musicVolume: 0.55,
  effectsVolume: 0.85,
  ambientVolume: 0.65,
  muted: false,
  mouseSensitivity: 1.0,
  invertMouse: false,
  interactionHints: true,
  subtitles: true,
  keyBindings: {
    forward: 'KeyW',
    backward: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    interact: 'KeyE',
    flashlight: 'KeyF',
    run: 'ShiftLeft',
    crouch: 'KeyC',
    inventory: 'Tab',
    journal: 'KeyJ',
    companion: 'KeyQ',
    pause: 'Escape',
  },
};

export class SaveManager {
  static hasSave(): boolean {
    try {
      const rawV2 = localStorage.getItem(SAVE_STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<SaveDataV2>;
        if (parsed.version === 2 && Array.isArray(parsed.inventoryIds)) return true;
      }
      const rawV1 = localStorage.getItem(SAVE_STORAGE_KEY_V1);
      return Boolean(rawV1);
    } catch {
      return false;
    }
  }

  static saveGame(data: Omit<SaveDataV2, 'version' | 'savedAt'>): boolean {
    try {
      const payload: SaveDataV2 = {
        ...data,
        version: 2,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(SAVE_STORAGE_KEY_V2, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  static loadGame(): SaveDataV2 | null {
    try {
      const rawV2 = localStorage.getItem(SAVE_STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as SaveDataV2;
        if (parsed.version === 2 && Array.isArray(parsed.inventoryIds)) return parsed;
      }
      // Graceful migration from Part 1 SaveDataV1
      const rawV1 = localStorage.getItem(SAVE_STORAGE_KEY_V1);
      if (rawV1) {
        const old = JSON.parse(rawV1);
        if (old && old.version === 1) {
          return {
            version: 2,
            savedAt: old.savedAt ?? new Date().toISOString(),
            currentChapterId: old.currentChapterId ?? 'chapter_1',
            unlockedChapterNumbers: [1, 2, 3, 4, 5],
            currentObjective: old.currentObjective ?? 'Explore Sunflower Kindergarten.',
            completedObjectives: [],
            currentRoom: old.currentRoom ?? 'reception',
            playerPosition: old.playerPosition ?? [0, 0, 8.2],
            playerYaw: old.playerYaw ?? 0,
            inventoryIds: Array.isArray(old.inventoryIds) ? old.inventoryIds : ['tool_flashlight'],
            collectedDocumentIds: Array.isArray(old.collectedDocumentIds) ? old.collectedDocumentIds : [],
            unlockedDoorIds: Array.isArray(old.unlockedDoorIds) ? old.unlockedDoorIds : [],
            solvedPuzzleIds: [],
            completedInteractions: Array.isArray(old.completedInteractions) ? old.completedInteractions : [],
            companions: { pip: 'LOCKED', mimi: 'LOCKED' },
            flashlightOn: Boolean(old.flashlightOn),
            flashlightBattery: typeof old.flashlightBattery === 'number' ? old.flashlightBattery : 100,
            storyFlags: [],
            unlockedEndings: [],
            selectedItemId: null,
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  static clearSave(): void {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY_V2);
      localStorage.removeItem(SAVE_STORAGE_KEY_V1);
    } catch {
      // Ignore storage errors
    }
  }

  static loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS, keyBindings: { ...DEFAULT_SETTINGS.keyBindings } };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        keyBindings: {
          ...DEFAULT_SETTINGS.keyBindings,
          ...(parsed.keyBindings ?? {}),
        },
      };
    } catch {
      return { ...DEFAULT_SETTINGS, keyBindings: { ...DEFAULT_SETTINGS.keyBindings } };
    }
  }

  static saveSettings(settings: GameSettings): void {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }
}
