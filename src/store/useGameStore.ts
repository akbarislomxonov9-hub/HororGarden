import { create } from 'zustand';
import {
  ActiveScare,
  CompanionState,
  CutsceneId,
  EndingId,
  GamePhase,
  GameSettings,
  GhostChallenge,
  GhostChallengeType,
  GiantAIState,
  HudNotification,
  InteractionPrompt,
  PuzzleId,
  RoomId,
  SaveDataV2,
  ScareTriggerKind,
  SuzyPenaltyStage,
  TimelineEntry,
} from '../types/game';
import { AudioManager } from '../systems/AudioManager';
import { SaveManager } from '../systems/SaveManager';
import { CHAPTERS } from '../data/chapters';

export interface MobileInputState {
  moveX: number;
  moveY: number;
  lookDeltaX: number;
  lookDeltaY: number;
}

interface GameStoreState {
  phase: GamePhase;
  previousPhase: GamePhase | null;
  introTarget: 'main_menu' | 'playing';
  activeCutscene: CutsceneId | null;
  activeEnding: EndingId | null;
  unlockedEndings: EndingId[];
  isPointerLocked: boolean;
  loadingProgress: number;
  loadingStatus: string;
  currentChapterId: string;
  currentRoom: RoomId;
  currentObjective: string;
  completedObjectives: string[];
  activePrompt: InteractionPrompt | null;
  activePuzzleId: PuzzleId | null;
  inventoryIds: string[];
  selectedItemId: string | null;
  collectedDocumentIds: string[];
  unlockedDoorIds: string[];
  openDoorIds: string[];
  solvedPuzzleIds: PuzzleId[];
  storyFlags: string[];
  timeline: TimelineEntry[];
  roomLightsOn: Record<string, boolean>;
  completedInteractions: string[];
  companions: {
    pip: CompanionState;
    mimi: CompanionState;
  };
  giantState: GiantAIState;
  dangerLevel: number;
  isHiding: boolean;
  hidingSpotId: string | null;
  flashlightOn: boolean;
  flashlightBattery: number;
  isCrouching: boolean;
  isRunning: boolean;
  activeOverlay:
    | 'none'
    | 'inventory'
    | 'journal'
    | 'settings'
    | 'chapters'
    | 'credits'
    | 'document'
    | 'puzzle';
  activeDocumentId: string | null;
  notifications: HudNotification[];
  hasSaveFile: boolean;
  playerTransform: { position: [number, number, number]; yaw: number };
  pendingTeleport: { position: [number, number, number]; yaw: number } | null;
  settings: GameSettings;
  mobileInput: MobileInputState;
  subtitleText: string | null;
  activeScare: ActiveScare | null;
  activeChallenge: GhostChallenge | null;
  roomScaredIds: string[];
  customGhostImages: [string | null, string | null, string | null];
  blackoutActive: boolean;
  suzyPenaltyStage: SuzyPenaltyStage;
  suzyPenaltyLine: string;

  // Actions
  setPhase: (phase: GamePhase) => void;
  setPointerLocked: (locked: boolean) => void;
  setLoading: (progress: number, status: string) => void;
  startNewGame: (skipIntro?: boolean) => void;
  startChapter: (chapterId: string) => void;
  beginIntro: () => void;
  skipIntro: () => void;
  playCutscene: (id: CutsceneId, afterSubtitle?: string) => void;
  endCutscene: () => void;
  triggerEnding: (ending: EndingId) => void;
  continueSavedGame: () => boolean;
  saveCurrentGame: () => boolean;
  resetAllProgress: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  returnToMainMenu: () => void;
  setCurrentRoom: (room: RoomId) => void;
  setObjective: (text: string) => void;
  completeObjective: (text: string) => void;
  setActivePrompt: (prompt: InteractionPrompt | null) => void;
  openPuzzle: (id: PuzzleId) => void;
  markPuzzleSolved: (id: PuzzleId, rewardText?: string) => void;
  addItem: (itemId: string, label?: string) => void;
  selectItem: (itemId: string | null) => void;
  useItem: (itemId: string) => void;
  collectDocument: (docId: string, openNow?: boolean) => void;
  unlockDoor: (doorId: string) => void;
  toggleDoorOpen: (doorId: string, open: boolean) => void;
  toggleRoomLight: (lightId: string) => void;
  markInteractionComplete: (id: string) => void;
  addStoryFlag: (flag: string, timelineEntry?: TimelineEntry) => void;
  recruitCompanion: (who: 'pip' | 'mimi') => void;
  cycleCompanionCommand: () => void;
  setGiantTelemetry: (state: GiantAIState, danger: number) => void;
  toggleHiding: (spotId: string | null) => void;
  handlePlayerCaught: () => void;
  toggleFlashlight: () => void;
  setFlashlightOn: (on: boolean) => void;
  drainBattery: (amount: number) => void;
  setCrouching: (crouching: boolean) => void;
  setRunning: (running: boolean) => void;
  setActiveOverlay: (overlay: GameStoreState['activeOverlay'], docId?: string | null) => void;
  pushNotification: (text: string, tone?: HudNotification['tone']) => void;
  setSubtitle: (text: string | null, durationMs?: number) => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  updatePlayerTransform: (position: [number, number, number], yaw: number) => void;
  clearPendingTeleport: () => void;
  setMobileMove: (x: number, y: number) => void;
  addMobileLookDelta: (dx: number, dy: number) => void;
  consumeMobileLookDelta: () => { dx: number; dy: number };
  triggerScare: (kind: ScareTriggerKind, opts?: { uzbekLine?: string; imageIndex?: 0 | 1 | 2; durationMs?: number; heavy?: boolean }) => void;
  clearScare: () => void;
  startGhostChallenge: (baseYaw: number, forceType?: GhostChallengeType) => void;
  tickGhostChallenge: (dt: number, isMoving: boolean, currentYaw: number) => void;
  triggerSuzyBlackoutAttack: (reasonLine?: string) => void;
  setCustomGhostImage: (slot: 0 | 1 | 2, dataUrl: string | null) => void;
}

const initialSettings = SaveManager.loadSettings();
AudioManager.syncSettings(initialSettings);

let subtitleTimer: number | null = null;
let scareTimer: number | null = null;
let penaltyTimer1: number | null = null;
let penaltyTimer2: number | null = null;

function clearPenaltyTimers() {
  if (penaltyTimer1 !== null) {
    window.clearTimeout(penaltyTimer1);
    penaltyTimer1 = null;
  }
  if (penaltyTimer2 !== null) {
    window.clearTimeout(penaltyTimer2);
    penaltyTimer2 = null;
  }
}

const ROOM_SCARE_LINES: Record<string, string> = {
  reception: 'Qaytib keldingmi?.. Qabulxonadan chiqa olmaysan!',
  corridor: 'Yo‘lakda yolg‘iz emassan... Ortingga qara!',
  classroom: 'Bugungi dars boshlandi... Joyingga o‘tir!',
  playground: 'O‘ynaymizmi? Men seni uzoq kutdim!',
  cafeteria: 'Tushlik vaqti... Jilmayishni unutma!',
  sleeping_room: 'Uxlama... Men karavoting ostidaman!',
  director_office: 'Bu yerga kirish mumkin emas edi!',
  underground: 'Haqiqatni bilding... Endi meniki bo‘lasan!',
};

const LOOK_BACK_LINES = [
  'ORTINGGA QARADINGMI?! Men shu yerdaman!',
  'Kimni qidiryapsan?.. Men seni kuzatyapman!',
  'Yana oldinga qara... Kutayotganimni ko‘rasan!',
];

const RETURN_FRONT_LINES = [
  'JILMAY! Endi mening shartimni bajar!',
  'MANA MEN! Qochib qutula olmaysan!',
  'Qaytib oldinga qarading... Endi o‘yin boshlanadi!',
];

const CHALLENGE_POOL: {
  type: GhostChallengeType;
  title: string;
  uzbekDemand: string;
  hint: string;
  totalTime: number;
  imageIndex: 0 | 1 | 2;
}[] = [
  {
    type: 'freeze',
    title: 'ARVOH SHARTI',
    uzbekDemand: 'JILMAY... 5 soniya umuman QIMIRLAMA!',
    hint: 'Hech qaysi tugmani bosma — jim tur!',
    totalTime: 5,
    imageIndex: 1,
  },
  {
    type: 'lights_off',
    title: 'MAXLUQ SHARTI',
    uzbekDemand: 'Fonarni O‘CHIR! 6 soniya qorong‘uda tur!',
    hint: '[F] tugmasini bosib chiroqni o‘chir',
    totalTime: 6,
    imageIndex: 0,
  },
  {
    type: 'crouch',
    title: 'ARVOH SHARTI',
    uzbekDemand: 'Egilib TIZ CHO‘K! 6 soniya bosh egib tur!',
    hint: '[C] tugmasini bosib egil',
    totalTime: 6,
    imageIndex: 2,
  },
  {
    type: 'turn_away',
    title: 'MAXLUQ SHARTI',
    uzbekDemand: 'Ko‘zlarimga qarama! Ortingga BURIL va 5 soniya tur!',
    hint: 'Kamerani orqaga burib qimirlamay tur',
    totalTime: 5,
    imageIndex: 1,
  },
];

function shortestAngleDiff(a: number, b: number): number {
  let diff = ((a - b + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

const VALID_TRANSITIONS: Record<GamePhase, GamePhase[]> = {
  main_menu: ['loading', 'intro', 'playing', 'cinematic', 'ending'],
  loading: ['intro', 'playing', 'main_menu'],
  intro: ['main_menu', 'loading', 'playing'],
  playing: ['paused', 'dialogue', 'interaction', 'cinematic', 'game_over', 'chapter_transition', 'main_menu', 'ending'],
  paused: ['playing', 'main_menu', 'loading'],
  dialogue: ['playing', 'paused', 'cinematic', 'main_menu', 'ending'],
  interaction: ['playing', 'paused', 'main_menu', 'cinematic', 'ending'],
  cinematic: ['playing', 'main_menu', 'chapter_transition', 'ending'],
  game_over: ['main_menu', 'loading', 'playing'],
  chapter_transition: ['playing', 'loading', 'main_menu'],
  ending: ['main_menu', 'loading', 'playing'],
};

const DEFAULT_SPAWN: [number, number, number] = [0, 0, 8.2];
const DEFAULT_YAW = 0;

const DEFAULT_ROOM_LIGHTS: Record<string, boolean> = {
  reception: true,
  corridor: true,
  classroom: true,
  playground: true,
  cafeteria: true,
  sleeping_room: true,
  director_office: true,
  underground: true,
};

const BASE_UNLOCKED_DOORS = [
  'door_reception_corridor',
  'door_classroom',
  'door_playground',
  'door_cafeteria',
  'door_sleeping',
];

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'loading',
  previousPhase: null,
  introTarget: 'main_menu',
  activeCutscene: null,
  activeEnding: null,
  unlockedEndings: [],
  isPointerLocked: false,
  loadingProgress: 0,
  loadingStatus: 'Quyoshgul bog‘chasi tayyorlanmoqda...',
  currentChapterId: 'chapter_1',
  currentRoom: 'reception',
  currentObjective: 'Qabulxonani tekshiring: mehmonlar daftari, zaxira batareya va Direktor kalitini toping.',
  completedObjectives: [],
  activePrompt: null,
  activePuzzleId: null,
  inventoryIds: ['tool_flashlight'],
  selectedItemId: null,
  collectedDocumentIds: [],
  unlockedDoorIds: [...BASE_UNLOCKED_DOORS],
  openDoorIds: [],
  solvedPuzzleIds: [],
  storyFlags: [],
  timeline: [
    {
      id: 'tl_arrival',
      chapter: 1,
      title: 'Arrived at Sunflower Kindergarten',
      detail: 'The front doors locked shut behind you. Only the reception desk lamp remains warm.',
    },
  ],
  roomLightsOn: { ...DEFAULT_ROOM_LIGHTS },
  completedInteractions: [],
  companions: {
    pip: 'LOCKED',
    mimi: 'LOCKED',
  },
  giantState: 'PATROLLING',
  dangerLevel: 0,
  isHiding: false,
  hidingSpotId: null,
  flashlightOn: true,
  flashlightBattery: 100,
  isCrouching: false,
  isRunning: false,
  activeOverlay: 'none',
  activeDocumentId: null,
  notifications: [],
  hasSaveFile: SaveManager.hasSave(),
  playerTransform: { position: [...DEFAULT_SPAWN], yaw: DEFAULT_YAW },
  pendingTeleport: null,
  settings: initialSettings,
  mobileInput: { moveX: 0, moveY: 0, lookDeltaX: 0, lookDeltaY: 0 },
  subtitleText: null,
  activeScare: null,
  activeChallenge: null,
  roomScaredIds: [],
  customGhostImages: [null, null, null],
  blackoutActive: false,
  suzyPenaltyStage: 'none',
  suzyPenaltyLine: '',

  setPhase: (next) => {
    const curr = get().phase;
    if (curr === next) return;
    if (!(VALID_TRANSITIONS[curr] ?? []).includes(next)) return;
    set({ phase: next, previousPhase: curr });
  },

  setPointerLocked: (locked) => set({ isPointerLocked: locked }),

  setLoading: (progress, status) =>
    set({
      loadingProgress: Math.max(0, Math.min(100, Math.round(progress))),
      loadingStatus: status,
    }),

  beginIntro: () => {
    AudioManager.unlock();
    AudioManager.playIntroSting();
    AudioManager.fadeMusic(0.85, 1.5);
    set({ phase: 'intro', introTarget: 'main_menu', activeOverlay: 'none', activePrompt: null });
  },

  skipIntro: () => {
    AudioManager.playUiClick();
    if (get().introTarget === 'playing') {
      AudioManager.fadeMusic(0.28, 1.8);
      set({ phase: 'playing', introTarget: 'main_menu', activeOverlay: 'none' });
      get().setSubtitle('Qabulxona ichida nimadir hali ham chiqillamoqda...', 4500);
      AudioManager.speakUzbek('Bu yerga nega kelding? Endi chiqa olmaysan.', { pitch: 0.62, rate: 0.88 });
    } else {
      AudioManager.fadeMusic(0.65, 1.2);
      set({ phase: 'main_menu', activeOverlay: 'none' });
    }
  },

  playCutscene: (id, afterSubtitle) => {
    document.exitPointerLock?.();
    AudioManager.playHorrorSting();
    set({ phase: 'cinematic', activeCutscene: id, activeOverlay: 'none', activePrompt: null });
    if (afterSubtitle) get().setSubtitle(afterSubtitle, 4800);
  },

  endCutscene: () => {
    const cs = get().activeCutscene;
    set({ activeCutscene: null });
    if (cs === 'ending_escape') {
      set({ phase: 'ending', activeEnding: 'escape' });
      return;
    }
    if (cs === 'ending_truth') {
      set({ phase: 'ending', activeEnding: 'truth' });
      return;
    }
    if (cs === 'ending_secret') {
      set({ phase: 'ending', activeEnding: 'secret' });
      return;
    }
    set({ phase: 'playing' });
  },

  triggerEnding: (ending) => {
    document.exitPointerLock?.();
    AudioManager.playEndingChord(ending);
    const unlocked = get().unlockedEndings;
    const nextUnlocked = unlocked.includes(ending) ? unlocked : [...unlocked, ending];
    set({
      unlockedEndings: nextUnlocked,
      activeEnding: ending,
      activeOverlay: 'none',
      activePuzzleId: null,
      phase: 'cinematic',
      activeCutscene:
        ending === 'secret' ? 'ending_secret' : ending === 'truth' ? 'ending_truth' : 'ending_escape',
    });
    get().saveCurrentGame();
  },

  startNewGame: (skipIntro = false) => {
    clearPenaltyTimers();
    AudioManager.unlock();
    AudioManager.playUiClick();
    SaveManager.clearSave();
    set({
      phase: skipIntro ? 'playing' : 'intro',
      introTarget: skipIntro ? 'main_menu' : 'playing',
      blackoutActive: false,
      suzyPenaltyStage: 'none',
      suzyPenaltyLine: '',
      activeCutscene: null,
      activeEnding: null,
      currentChapterId: 'chapter_1',
      currentRoom: 'reception',
      currentObjective: 'Qabulxonani tekshiring: mehmonlar daftari, zaxira batareya va Direktor kalitini toping.',
      completedObjectives: [],
      activePrompt: null,
      activePuzzleId: null,
      inventoryIds: ['tool_flashlight'],
      selectedItemId: null,
      collectedDocumentIds: [],
      unlockedDoorIds: [...BASE_UNLOCKED_DOORS],
      openDoorIds: [],
      solvedPuzzleIds: [],
      storyFlags: [],
      roomScaredIds: [],
      activeScare: null,
      activeChallenge: null,
      timeline: [
        {
          id: 'tl_arrival',
          chapter: 1,
          title: 'Quyoshgul bog‘chasiga kirildi',
          detail: 'Kirish eshigi ortingizdan yopildi. Faqat qabulxona chirog‘i xira yonib turibdi.',
        },
      ],
      roomLightsOn: { ...DEFAULT_ROOM_LIGHTS },
      completedInteractions: [],
      companions: { pip: 'LOCKED', mimi: 'LOCKED' },
      giantState: 'PATROLLING',
      dangerLevel: 0,
      isHiding: false,
      hidingSpotId: null,
      flashlightOn: true,
      flashlightBattery: 100,
      isCrouching: false,
      isRunning: false,
      activeOverlay: 'none',
      activeDocumentId: null,
      hasSaveFile: false,
      playerTransform: { position: [...DEFAULT_SPAWN], yaw: DEFAULT_YAW },
      pendingTeleport: { position: [...DEFAULT_SPAWN], yaw: DEFAULT_YAW },
    });
    if (skipIntro) {
      AudioManager.fadeMusic(0.28, 1.8);
      get().setSubtitle('Qabulxona ichida nimadir hali ham chiqillamoqda...', 4500);
      AudioManager.speakUzbek('Xush kelibsan. Ortingga qaramaslikka harakat qil.', { pitch: 0.62, rate: 0.88 });
    } else {
      AudioManager.playIntroSting();
    }
  },

  startChapter: (chapterId) => {
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    AudioManager.unlock();
    AudioManager.playUiClick();
    AudioManager.fadeMusic(0.28, 1.8);

    const inv = new Set<string>(['tool_flashlight']);
    const doors = new Set<string>(BASE_UNLOCKED_DOORS);
    const solved = new Set<PuzzleId>();
    const companions = { pip: 'LOCKED' as CompanionState, mimi: 'LOCKED' as CompanionState };

    if (ch.number >= 2) {
      inv.add('key_director_office');
      doors.add('door_director');
    }
    if (ch.number >= 3) {
      solved.add('color_sequence');
      companions.pip = 'FOLLOWING';
      inv.add('battery_cell_1');
    }
    if (ch.number >= 4) {
      inv.add('access_card_underground');
      doors.add('door_underground');
      solved.add('missing_toy_parts');
      solved.add('underground_access');
    }
    if (ch.number >= 5) {
      inv.add('puzzle_cassette');
      inv.add('collectible_sun_pin');
      inv.add('key_exit_gate');
      solved.add('electrical_circuit');
      companions.mimi = 'FOLLOWING';
    }

    set({
      phase: 'playing',
      activeEnding: null,
      activeCutscene: null,
      currentChapterId: ch.id,
      currentRoom: ch.startingRoom,
      currentObjective: ch.objectives[0] ?? ch.description,
      activeOverlay: 'none',
      activePuzzleId: null,
      isHiding: false,
      hidingSpotId: null,
      inventoryIds: Array.from(inv),
      unlockedDoorIds: Array.from(doors),
      solvedPuzzleIds: Array.from(solved),
      companions,
      openDoorIds: ch.number >= 4 ? ['door_underground'] : [],
      playerTransform: { position: [...ch.spawnPos], yaw: ch.spawnYaw },
      pendingTeleport: { position: [...ch.spawnPos], yaw: ch.spawnYaw },
    });
    get().setSubtitle(`Chapter ${ch.number}: ${ch.title}`, 3800);
  },

  continueSavedGame: () => {
    const save: SaveDataV2 | null = SaveManager.loadGame();
    if (!save) return false;
    AudioManager.unlock();
    AudioManager.playUiClick();
    AudioManager.fadeMusic(0.28, 1.8);
    set({
      phase: 'playing',
      currentChapterId: save.currentChapterId,
      currentRoom: save.currentRoom,
      currentObjective: save.currentObjective,
      completedObjectives: save.completedObjectives,
      inventoryIds: save.inventoryIds,
      selectedItemId: save.selectedItemId,
      collectedDocumentIds: save.collectedDocumentIds,
      unlockedDoorIds: save.unlockedDoorIds,
      solvedPuzzleIds: save.solvedPuzzleIds,
      completedInteractions: save.completedInteractions,
      companions: save.companions,
      flashlightOn: save.flashlightOn,
      flashlightBattery: save.flashlightBattery,
      storyFlags: save.storyFlags,
      unlockedEndings: save.unlockedEndings,
      isHiding: false,
      hidingSpotId: null,
      openDoorIds: [],
      activeOverlay: 'none',
      activePuzzleId: null,
      activeDocumentId: null,
      activePrompt: null,
      playerTransform: { position: save.playerPosition, yaw: save.playerYaw },
      pendingTeleport: { position: save.playerPosition, yaw: save.playerYaw },
    });
    get().pushNotification('Saved progress restored.', 'info');
    return true;
  },

  saveCurrentGame: () => {
    const s = get();
    const ok = SaveManager.saveGame({
      currentChapterId: s.currentChapterId,
      unlockedChapterNumbers: [1, 2, 3, 4, 5],
      currentObjective: s.currentObjective,
      completedObjectives: s.completedObjectives,
      currentRoom: s.currentRoom,
      playerPosition: s.playerTransform.position,
      playerYaw: s.playerTransform.yaw,
      inventoryIds: s.inventoryIds,
      collectedDocumentIds: s.collectedDocumentIds,
      unlockedDoorIds: s.unlockedDoorIds,
      solvedPuzzleIds: s.solvedPuzzleIds,
      completedInteractions: s.completedInteractions,
      companions: s.companions,
      flashlightOn: s.flashlightOn,
      flashlightBattery: s.flashlightBattery,
      storyFlags: s.storyFlags,
      unlockedEndings: s.unlockedEndings,
      selectedItemId: s.selectedItemId,
    });
    if (ok) {
      set({ hasSaveFile: true });
      get().pushNotification('Progress saved locally.', 'info');
    }
    return ok;
  },

  resetAllProgress: () => {
    SaveManager.clearSave();
    set({ hasSaveFile: false, unlockedEndings: [] });
    get().pushNotification('Local save cleared.', 'warning');
  },

  pauseGame: () => {
    const { phase } = get();
    if (phase === 'playing' || phase === 'interaction' || phase === 'dialogue') {
      document.exitPointerLock?.();
      AudioManager.setMuffled(false);
      set({ phase: 'paused', activeOverlay: 'none', activePrompt: null });
    }
  },

  resumeGame: () => {
    AudioManager.playUiClick();
    set({ phase: 'playing', activeOverlay: 'none', activeDocumentId: null, activePuzzleId: null });
  },

  returnToMainMenu: () => {
    clearPenaltyTimers();
    document.exitPointerLock?.();
    AudioManager.playUiClick();
    AudioManager.setMuffled(false);
    AudioManager.fadeMusic(0.7, 1.5);
    set({
      phase: 'main_menu',
      activeOverlay: 'none',
      activeDocumentId: null,
      activePuzzleId: null,
      activeCutscene: null,
      activePrompt: null,
      isHiding: false,
      hidingSpotId: null,
      dangerLevel: 0,
      activeScare: null,
      activeChallenge: null,
      blackoutActive: false,
      suzyPenaltyStage: 'none',
      suzyPenaltyLine: '',
      roomLightsOn: { ...DEFAULT_ROOM_LIGHTS },
    });
  },

  setCurrentRoom: (room) => {
    if (get().currentRoom === room) return;
    set({ currentRoom: room });
    const flags = get().storyFlags;

    // Trigger a sudden screen jumpscare when entering every new room for the first time
    if (room !== 'exterior' && !get().roomScaredIds.includes(room) && get().phase === 'playing') {
      set((s) => ({ roomScaredIds: [...s.roomScaredIds, room] }));
      const imgIdx = (
        room === 'classroom' || room === 'director_office'
          ? 1
          : room === 'corridor' || room === 'underground'
            ? 2
            : 0
      ) as 0 | 1 | 2;
      window.setTimeout(() => {
        if (get().phase === 'playing') {
          get().triggerScare('room_entry', {
            uzbekLine: ROOM_SCARE_LINES[room] ?? 'Bu yerda yolg‘iz emassan!',
            imageIndex: imgIdx,
            durationMs: 1150,
            heavy: room === 'underground' || room === 'corridor',
          });
        }
      }, 650);
    }

    if (room === 'classroom' && !flags.includes('seen_sunny')) {
      get().addStoryFlag('seen_sunny', {
        id: 'tl_sunny',
        chapter: 2,
        title: 'Sinf xonasida Sunny uchradi',
        detail: 'Quyoshgul maskoti doskaga qarab jim turibdi, ko‘zlari esa sizni kuzatmoqda.',
      });
      set({ currentChapterId: 'chapter_2' });
      get().playCutscene('first_sunny', 'Sunny hali ham doira ichida jim turibdi...');
    } else if (room === 'playground' && !flags.includes('seen_giant')) {
      get().addStoryFlag('seen_giant', {
        id: 'tl_giant',
        chapter: 3,
        title: 'Gigant uyg‘ondi',
        detail: 'Markaziy yo‘lakda og‘ir qadam tovushlari eshitilmoqda. Shkafga yashirinishingiz mumkin.',
      });
      set({ currentChapterId: 'chapter_3' });
      get().playCutscene('first_giant', 'Yo‘lakda og‘ir qadamlar! Yaqinlashsa shkafga yashirin!');
    } else if (room === 'underground' && !flags.includes('entered_underground')) {
      get().addStoryFlag('entered_underground', {
        id: 'tl_ug',
        chapter: 4,
        title: 'Yer osti bo‘limiga tushildi',
        detail: 'Yopiq yer osti xonasida eski xotira tajribalari va Egizak yashiringan.',
      });
      set({ currentChapterId: 'chapter_4' });
      get().playCutscene('underground_discovery', 'Bu yerda havo sovuqroq va g‘alati g‘uvillaydi...');
    }
  },

  setObjective: (text) => set({ currentObjective: text }),
  completeObjective: (text) =>
    set((s) => ({
      completedObjectives: s.completedObjectives.includes(text)
        ? s.completedObjectives
        : [...s.completedObjectives, text],
    })),

  setActivePrompt: (prompt) => {
    const prev = get().activePrompt;
    if (prev?.id === prompt?.id && prev?.label === prompt?.label && prev?.locked === prompt?.locked) {
      return;
    }
    set({ activePrompt: prompt });
  },

  openPuzzle: (id) => {
    document.exitPointerLock?.();
    AudioManager.playUiClick();
    set({
      phase: 'interaction',
      activeOverlay: 'puzzle',
      activePuzzleId: id,
      activePrompt: null,
    });
  },

  markPuzzleSolved: (id, rewardText) => {
    const solved = get().solvedPuzzleIds;
    if (!solved.includes(id)) {
      AudioManager.playPuzzleSolved();
      set({ solvedPuzzleIds: [...solved, id] });
      if (rewardText) get().pushNotification(rewardText, 'item');

      if (id === 'color_sequence') {
        get().addItem('toy_part_gear', 'Brass Wind-Up Gear');
        get().addStoryFlag('solved_colors', {
          id: 'tl_colors',
          chapter: 2,
          title: 'Opened Classroom Storage',
          detail: 'The color sequence released the brass wind-up gear and woke Pip.',
        });
      } else if (id === 'missing_toy_parts') {
        get().addItem('key_exit_gate', 'Main Entrance Deadbolt Key');
        get().addStoryFlag('solved_playground', {
          id: 'tl_pg',
          chapter: 3,
          title: 'Restored Playground Carousel',
          detail: 'The melody calmed the hall and yielded the Main Entrance Key.',
        });
      } else if (id === 'underground_access') {
        get().unlockDoor('door_underground');
        get().toggleDoorOpen('door_underground', true);
        AudioManager.playDoorOpen(true);
        get().setSubtitle('Heavy bolts retract. The Underground Facility is open.', 4200);
      } else if (id === 'electrical_circuit') {
        get().addItem('evidence_twin_note', 'Twin Pendant Half');
        get().setSubtitle('Underground power stabilized. The Twin reveals its hidden pendant.', 4200);
      } else if (id === 'cctv_investigation') {
        get().pushNotification('CCTV Anomaly Logged: Director PIN is 1984.', 'info');
      } else if (id === 'computer_terminal') {
        get().addItem('access_card_underground', 'Underground Access Card');
        get().setSubtitle('Access card dispensed from the Director terminal.', 4200);
      } else if (id === 'clock_timing') {
        get().addItem('toy_part_heart', 'Painted Wooden Star');
        get().setSubtitle('13:30 chime rings out. A wooden star drops free.', 4000);
      } else if (id === 'music_box') {
        get().addStoryFlag('music_box_played', {
          id: 'tl_music',
          chapter: 5,
          title: 'Played the Lullaby Tape',
          detail: 'The final recording unlocked the full truth at the Decision Console.',
        });
        get().setObjective('Approach the Final Decision Console in Reception or Underground.');
      }
    }
  },

  addItem: (itemId, label) => {
    const { inventoryIds } = get();
    if (inventoryIds.includes(itemId)) return;
    AudioManager.playPickup();
    set({ inventoryIds: [...inventoryIds, itemId] });
    get().pushNotification(`Acquired: ${label ?? itemId}`, 'item');
    if (itemId === 'key_director_office') {
      set({ currentObjective: "Unlock the Director's Office at the east end of the Central Corridor." });
    } else if (itemId === 'access_card_underground') {
      set({ currentObjective: 'Unlock the bolted Underground Facility door at the west corridor.' });
    }
  },

  selectItem: (itemId) => set({ selectedItemId: itemId }),

  useItem: (itemId) => {
    const { inventoryIds, flashlightBattery } = get();
    if (!inventoryIds.includes(itemId)) return;
    if (itemId === 'battery_cell_1' || itemId === 'battery_cell_2') {
      const boost = itemId === 'battery_cell_2' ? 50 : 45;
      const nextBat = Math.min(100, flashlightBattery + boost);
      set({
        flashlightBattery: nextBat,
        inventoryIds: inventoryIds.filter((i) => i !== itemId),
        selectedItemId: null,
      });
      AudioManager.playPickup();
      get().pushNotification(`Flashlight recharged to ${Math.round(nextBat)}%.`, 'item');
    }
  },

  collectDocument: (docId, openNow = true) => {
    const { collectedDocumentIds, inventoryIds } = get();
    AudioManager.playPaperRustle();
    const nextDocs = collectedDocumentIds.includes(docId)
      ? collectedDocumentIds
      : [...collectedDocumentIds, docId];
    const nextInv = inventoryIds.includes(docId) ? inventoryIds : [...inventoryIds, docId];
    set({
      collectedDocumentIds: nextDocs,
      inventoryIds: nextInv,
      ...(openNow
        ? {
            phase: 'interaction' as GamePhase,
            activeOverlay: 'document' as const,
            activeDocumentId: docId,
          }
        : {}),
    });
    if (openNow) document.exitPointerLock?.();
  },

  unlockDoor: (doorId) => {
    const { unlockedDoorIds } = get();
    if (unlockedDoorIds.includes(doorId)) return;
    set({ unlockedDoorIds: [...unlockedDoorIds, doorId] });
    AudioManager.playPickup();
    get().pushNotification('Door unlocked.', 'info');
  },

  toggleDoorOpen: (doorId, open) => {
    const { openDoorIds } = get();
    const exists = openDoorIds.includes(doorId);
    if (open && !exists) set({ openDoorIds: [...openDoorIds, doorId] });
    if (!open && exists) set({ openDoorIds: openDoorIds.filter((id) => id !== doorId) });
  },

  toggleRoomLight: (lightId) => {
    AudioManager.playSwitchClick();
    const prev = get().roomLightsOn;
    set({ roomLightsOn: { ...prev, [lightId]: !(prev[lightId] ?? true) } });
  },

  markInteractionComplete: (id) => {
    const prev = get().completedInteractions;
    if (prev.includes(id)) return;
    set({ completedInteractions: [...prev, id] });
  },

  addStoryFlag: (flag, timelineEntry) => {
    const s = get();
    if (s.storyFlags.includes(flag)) return;
    set({
      storyFlags: [...s.storyFlags, flag],
      timeline: timelineEntry ? [...s.timeline, timelineEntry] : s.timeline,
    });
  },

  recruitCompanion: (who) => {
    const prev = get().companions[who];
    if (prev !== 'LOCKED') {
      const next: CompanionState = prev === 'FOLLOWING' ? 'WAITING' : 'FOLLOWING';
      set((s) => ({ companions: { ...s.companions, [who]: next } }));
      AudioManager.playDollChime();
      get().pushNotification(`${who === 'pip' ? 'PIP' : 'MIMI'} is now ${next}.`, 'info');
      return;
    }
    set((s) => ({ companions: { ...s.companions, [who]: 'FOLLOWING' } }));
    AudioManager.playDollChime();
    get().pushNotification(`${who === 'pip' ? 'PIP' : 'MIMI'} joined you as a helper companion!`, 'item');
    get().playCutscene(
      who === 'pip' ? 'first_pip' : 'first_mimi',
      who === 'pip'
        ? 'PIP: "You remembered us... Press [Q] if you want me to wait or follow."'
        : 'MIMI: "I know what lies past the breaker wall. Keep your light steady."'
    );
  },

  cycleCompanionCommand: () => {
    const { companions } = get();
    if (companions.pip === 'LOCKED' && companions.mimi === 'LOCKED') {
      get().pushNotification('No helper dolls recruited yet. Find Pip in Classroom or Mimi below.', 'info');
      return;
    }
    AudioManager.playDollChime();
    const cycle = (st: CompanionState): CompanionState => {
      if (st === 'LOCKED') return 'LOCKED';
      if (st === 'FOLLOWING') return 'WAITING';
      if (st === 'WAITING') return 'INVESTIGATING';
      return 'FOLLOWING';
    };
    const nextPip = cycle(companions.pip);
    const nextMimi = cycle(companions.mimi);
    set({ companions: { pip: nextPip, mimi: nextMimi } });
    const label = nextPip !== 'LOCKED' ? nextPip : nextMimi;
    get().pushNotification(`Companions set to: ${label}`, 'info');
  },

  setGiantTelemetry: (state, danger) => {
    const prev = get();
    if (prev.giantState === state && Math.abs(prev.dangerLevel - danger) < 0.02) return;
    set({ giantState: state, dangerLevel: Math.max(0, Math.min(1, danger)) });
  },

  toggleHiding: (spotId) => {
    const entering = spotId !== null;
    AudioManager.playLocker(entering);
    AudioManager.setMuffled(entering);
    set({
      isHiding: entering,
      hidingSpotId: spotId,
      companions: {
        pip: get().companions.pip === 'FOLLOWING' ? (entering ? 'HIDING' : 'FOLLOWING') : get().companions.pip,
        mimi: get().companions.mimi === 'FOLLOWING' ? (entering ? 'HIDING' : 'FOLLOWING') : get().companions.mimi,
      },
    });
    if (entering) {
      get().setSubtitle('You step inside the locker and hold your breath. Press [E] to exit.', 3200);
    }
  },

  handlePlayerCaught: () => {
    AudioManager.playHorrorSting();
    set({
      isHiding: false,
      hidingSpotId: null,
      dangerLevel: 0,
      giantState: 'RETURNING',
      pendingTeleport: { position: [0, 0, 6.2], yaw: 0 },
      currentRoom: 'reception',
    });
    get().pushNotification('The Giant forced you back to Reception. Crouch or hide in lockers!', 'danger');
    get().setSubtitle('He let you go... this time.', 4200);
  },

  toggleFlashlight: () => {
    const s = get();
    if (!s.flashlightOn && s.flashlightBattery <= 1) {
      AudioManager.playSwitchClick();
      s.pushNotification('Flashlight battery depleted. Use a Spare Battery in Inventory.', 'warning');
      return;
    }
    const next = !s.flashlightOn;
    AudioManager.playFlashlightClick(next);
    set({ flashlightOn: next });
  },

  setFlashlightOn: (on) => set({ flashlightOn: on }),

  drainBattery: (amount) => {
    const s = get();
    if (!s.flashlightOn || s.phase !== 'playing') return;
    const next = Math.max(0, s.flashlightBattery - amount);
    if (next <= 0) {
      AudioManager.playFlashlightClick(false);
      set({ flashlightBattery: 0, flashlightOn: false });
      s.pushNotification('Flashlight battery ran out.', 'warning');
    } else if (Math.abs(next - s.flashlightBattery) > 0.25) {
      set({ flashlightBattery: next });
    }
  },

  setCrouching: (crouching) => set({ isCrouching: crouching }),
  setRunning: (running) => set({ isRunning: running }),

  setActiveOverlay: (overlay, docId = null) => {
    const s = get();
    if (overlay === 'inventory' || overlay === 'journal' || overlay === 'document' || overlay === 'puzzle') {
      document.exitPointerLock?.();
      set({
        phase: s.phase === 'playing' ? 'interaction' : s.phase,
        activeOverlay: overlay,
        activeDocumentId: docId,
        activePrompt: null,
      });
    } else if (overlay === 'none' && s.phase === 'interaction') {
      set({ phase: 'playing', activeOverlay: 'none', activeDocumentId: null, activePuzzleId: null });
    } else {
      set({ activeOverlay: overlay, activeDocumentId: docId });
    }
  },

  pushNotification: (text, tone = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ notifications: [...s.notifications.slice(-3), { id, text, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) }));
    }, 3800);
  },

  setSubtitle: (text, durationMs = 4000) => {
    if (subtitleTimer !== null) {
      window.clearTimeout(subtitleTimer);
      subtitleTimer = null;
    }
    set({ subtitleText: text });
    if (text && durationMs > 0) {
      subtitleTimer = window.setTimeout(() => {
        set({ subtitleText: null });
        subtitleTimer = null;
      }, durationMs);
    }
  },

  updateSettings: (partial) => {
    const merged: GameSettings = {
      ...get().settings,
      ...partial,
      keyBindings: {
        ...get().settings.keyBindings,
        ...(partial.keyBindings ?? {}),
      },
    };
    set({ settings: merged });
    AudioManager.syncSettings(merged);
    SaveManager.saveSettings(merged);
  },

  updatePlayerTransform: (position, yaw) => set({ playerTransform: { position, yaw } }),
  clearPendingTeleport: () => set({ pendingTeleport: null }),

  setMobileMove: (x, y) => set((s) => ({ mobileInput: { ...s.mobileInput, moveX: x, moveY: y } })),
  addMobileLookDelta: (dx, dy) =>
    set((s) => ({
      mobileInput: {
        ...s.mobileInput,
        lookDeltaX: s.mobileInput.lookDeltaX + dx,
        lookDeltaY: s.mobileInput.lookDeltaY + dy,
      },
    })),
  consumeMobileLookDelta: () => {
    const { lookDeltaX, lookDeltaY } = get().mobileInput;
    if (lookDeltaX !== 0 || lookDeltaY !== 0) {
      set((s) => ({ mobileInput: { ...s.mobileInput, lookDeltaX: 0, lookDeltaY: 0 } }));
    }
    return { dx: lookDeltaX, dy: lookDeltaY };
  },

  triggerScare: (kind, opts) => {
    if (get().phase !== 'playing') return;
    if (scareTimer !== null) {
      window.clearTimeout(scareTimer);
      scareTimer = null;
    }

    const imageIndex: 0 | 1 | 2 =
      opts?.imageIndex ??
      (kind === 'return_front' || kind === 'challenge_fail'
        ? 1
        : kind === 'look_back'
          ? 2
          : (Math.floor(Math.random() * 3) as 0 | 1 | 2));

    const fallbackList =
      kind === 'look_back'
        ? LOOK_BACK_LINES
        : kind === 'return_front'
          ? RETURN_FRONT_LINES
          : ['MEN SENI KO‘RYAPMAN!'];
    const uzbekLine = opts?.uzbekLine ?? fallbackList[Math.floor(Math.random() * fallbackList.length)];
    const durationMs = opts?.durationMs ?? (kind === 'return_front' || kind === 'challenge_fail' ? 1450 : 1050);
    const heavy = opts?.heavy ?? (kind === 'return_front' || kind === 'challenge_fail');

    AudioManager.playJumpscareScreech(heavy);
    AudioManager.speakUzbek(uzbekLine, { pitch: heavy ? 0.48 : 0.62, rate: 0.94, urgent: true });

    const scare: ActiveScare = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      kind,
      imageIndex,
      uzbekLine,
      intensity: heavy ? 1 : 0.78,
      durationMs,
    };

    set({ activeScare: scare });
    get().setSubtitle(uzbekLine, durationMs + 1600);

    scareTimer = window.setTimeout(() => {
      set({ activeScare: null });
      scareTimer = null;
    }, durationMs);
  },

  clearScare: () => {
    if (scareTimer !== null) {
      window.clearTimeout(scareTimer);
      scareTimer = null;
    }
    set({ activeScare: null });
  },

  startGhostChallenge: (baseYaw, forceType) => {
    if (get().activeChallenge || get().phase !== 'playing') return;
    const picked = forceType
      ? CHALLENGE_POOL.find((c) => c.type === forceType) ?? CHALLENGE_POOL[0]
      : CHALLENGE_POOL[Math.floor(Math.random() * CHALLENGE_POOL.length)];

    const challenge: GhostChallenge = {
      id: Date.now(),
      type: picked.type,
      title: picked.title,
      uzbekDemand: picked.uzbekDemand,
      hint: picked.hint,
      timeLeft: picked.totalTime,
      totalTime: picked.totalTime,
      baseYaw,
      imageIndex: picked.imageIndex,
    };

    set({ activeChallenge: challenge });
    AudioManager.speakUzbek(picked.uzbekDemand, { pitch: 0.52, rate: 0.92, urgent: true });
  },

  tickGhostChallenge: (dt, isMoving, currentYaw) => {
    const ch = get().activeChallenge;
    if (!ch || get().phase !== 'playing') return;

    const nextTime = ch.timeLeft - dt;

    // Immediate failure check for "freeze" if player moves significantly after 0.65s grace window
    const elapsed = ch.totalTime - ch.timeLeft;
    if (ch.type === 'freeze' && elapsed > 0.65 && isMoving) {
      set({ activeChallenge: null });
      get().triggerSuzyBlackoutAttack('QIMIRLADING!! CHIROQLAR O‘CHDI... SUZY KELDI!');
      return;
    }

    if (nextTime <= 0) {
      let passed = false;
      if (ch.type === 'freeze') passed = !isMoving;
      else if (ch.type === 'lights_off') passed = !get().flashlightOn;
      else if (ch.type === 'crouch') passed = get().isCrouching;
      else if (ch.type === 'turn_away') passed = shortestAngleDiff(currentYaw, ch.baseYaw) >= 1.5;

      set({ activeChallenge: null });

      if (passed) {
        AudioManager.playChallengeSuccess();
        const boosted = Math.min(100, get().flashlightBattery + 18);
        set({ flashlightBattery: boosted });
        get().pushNotification('Shart bajarildi! +18% fonar quvvati', 'item');
        get().setSubtitle('Yaxshi... Hozircha tirik qolding.', 3200);
        AudioManager.speakUzbek('Yaxshi... Hozircha tirik qolding.', { pitch: 0.65, rate: 0.85, urgent: true });
      } else {
        get().triggerSuzyBlackoutAttack('SHARTNI BAJARMADING!! ENDI MEN KELMOQDAMAN!');
      }
      return;
    }

    set({ activeChallenge: { ...ch, timeLeft: nextTime } });
  },

  triggerSuzyBlackoutAttack: (reasonLine = 'SHARTNI BUZDING!! ENDI MENING NAVBATIM!') => {
    clearPenaltyTimers();
    if (scareTimer !== null) {
      window.clearTimeout(scareTimer);
      scareTimer = null;
    }

    const savedLights = { ...get().roomLightsOn };
    const allDark: Record<string, boolean> = {};
    for (const k of Object.keys(DEFAULT_ROOM_LIGHTS)) {
      allDark[k] = false;
    }

    // Stage 1: Total pitch blackout — ALL room lights & flashlight cut out
    AudioManager.playPowerOutage();
    AudioManager.setMuffled(true);
    AudioManager.speakUzbek('Chiroqlar o‘chdi... Suzy kelmoqda!', {
      pitch: 0.5,
      rate: 0.85,
      urgent: true,
    });

    set({
      activeScare: null,
      activeChallenge: null,
      activePrompt: null,
      flashlightOn: false,
      roomLightsOn: allDark,
      blackoutActive: true,
      suzyPenaltyStage: 'blackout',
      suzyPenaltyLine: reasonLine,
    });
    get().setSubtitle('Hamma yoq qorong‘u bo‘ldi... Suzy kelmoqda...', 2200);

    // Stage 2: Suzy slams straight into the pitch-black screen with a giant grin!
    penaltyTimer1 = window.setTimeout(() => {
      penaltyTimer1 = null;
      if (get().phase !== 'playing') return;
      AudioManager.playJumpscareScreech(true);
      AudioManager.speakUzbek(reasonLine, { pitch: 0.44, rate: 0.96, urgent: true });
      set({
        suzyPenaltyStage: 'suzy_attack',
      });
      get().setSubtitle(reasonLine, 3200);
    }, 2100);

    // Stage 3: Restore lights after terror subsides, leaving slight battery drain
    penaltyTimer2 = window.setTimeout(() => {
      penaltyTimer2 = null;
      AudioManager.setMuffled(false);
      const nextBat = Math.max(10, get().flashlightBattery - 12);
      set({
        blackoutActive: false,
        suzyPenaltyStage: 'none',
        suzyPenaltyLine: '',
        roomLightsOn: savedLights,
        flashlightBattery: nextBat,
      });
      if (get().phase === 'playing') {
        get().pushNotification('Suzy shartni buzganing uchun jazoladi (-12% batareya)', 'danger');
        get().setSubtitle('Yana bir bor shartni buzma...', 3600);
      }
    }, 4900);
  },

  setCustomGhostImage: (slot, dataUrl) => {
    set((s) => {
      const next: [string | null, string | null, string | null] = [...s.customGhostImages];
      next[slot] = dataUrl;
      return { customGhostImages: next };
    });
    get().pushNotification(`Arvoh rasmi #${slot + 1} yangilandi!`, 'item');
  },
}));
