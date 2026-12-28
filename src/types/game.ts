export type GamePhase =
  | 'main_menu'
  | 'loading'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'dialogue'
  | 'interaction'
  | 'cinematic'
  | 'game_over'
  | 'chapter_transition'
  | 'ending';

export type RoomId =
  | 'exterior'
  | 'reception'
  | 'corridor'
  | 'classroom'
  | 'playground'
  | 'cafeteria'
  | 'sleeping_room'
  | 'director_office'
  | 'underground';

export type ItemCategory = 'key' | 'document' | 'puzzle' | 'tool' | 'collectible' | 'battery' | 'access_card';

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  icon: 'key' | 'file' | 'toy' | 'flashlight' | 'star' | 'badge' | 'tape' | 'battery' | 'card' | 'gear';
  collected: boolean;
  inspectText?: string;
  usableOn?: string;
}

export interface DocumentEntry {
  id: string;
  title: string;
  author: string;
  date: string;
  location: RoomId;
  category: 'document' | 'recording' | 'clue';
  excerpt: string;
  body: string[];
}

export interface ChapterDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  unlocked: boolean;
  availableInPart1: boolean;
  startingRoom: RoomId;
  spawnPos: [number, number, number];
  spawnYaw: number;
  objectives: string[];
}

export type CharacterId =
  | 'sunny'
  | 'bunny'
  | 'ello'
  | 'caretaker'
  | 'pip'
  | 'mimi'
  | 'giant'
  | 'button'
  | 'cracky'
  | 'ticky'
  | 'long_ears'
  | 'patch'
  | 'sleepy'
  | 'marion'
  | 'the_twin'
  | 'suzy';

export type FacialExpression =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'curious'
  | 'confused'
  | 'surprised'
  | 'worried'
  | 'suspicious';

export type CharacterMotionState = 'idle' | 'walk' | 'run' | 'turn' | 'look_around' | 'talk' | 'wave' | 'search';

export type CompanionState = 'LOCKED' | 'FOLLOWING' | 'WAITING' | 'INVESTIGATING' | 'HIDING' | 'IN_DANGER';

export type GiantAIState =
  | 'DORMANT'
  | 'PATROLLING'
  | 'LISTENING'
  | 'INVESTIGATING'
  | 'SEARCHING'
  | 'CHASING'
  | 'LOST_TARGET'
  | 'RETURNING'
  | 'SCRIPTED_EVENT';

export type PuzzleId =
  | 'color_sequence'
  | 'electrical_circuit'
  | 'missing_toy_parts'
  | 'drawing_symbol'
  | 'cctv_investigation'
  | 'computer_terminal'
  | 'music_box'
  | 'clock_timing'
  | 'underground_access'
  | 'final_decision';

export type EndingId = 'escape' | 'truth' | 'secret';

export type CutsceneId =
  | 'first_sunny'
  | 'first_pip'
  | 'first_mimi'
  | 'first_giant'
  | 'underground_discovery'
  | 'final_confrontation'
  | 'ending_escape'
  | 'ending_truth'
  | 'ending_secret';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  role: string;
  primaryColor: string;
  secondaryColor: string;
  defaultRoom: RoomId;
  threatLevel: 'Helper' | 'Friendly' | 'Harmless' | 'Observer' | 'Suspicious' | 'Extreme';
  description: string;
  modelUrl?: string;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  interact: string;
  flashlight: string;
  run: string;
  crouch: string;
  inventory: string;
  journal: string;
  companion: string;
  pause: string;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  resolutionScale: number;
  masterVolume: number;
  musicVolume: number;
  effectsVolume: number;
  ambientVolume: number;
  muted: boolean;
  mouseSensitivity: number;
  invertMouse: boolean;
  interactionHints: boolean;
  subtitles: boolean;
  keyBindings: KeyBindings;
}

export interface SaveDataV2 {
  version: 2;
  savedAt: string;
  currentChapterId: string;
  unlockedChapterNumbers: number[];
  currentObjective: string;
  completedObjectives: string[];
  currentRoom: RoomId;
  playerPosition: [number, number, number];
  playerYaw: number;
  inventoryIds: string[];
  collectedDocumentIds: string[];
  unlockedDoorIds: string[];
  solvedPuzzleIds: PuzzleId[];
  completedInteractions: string[];
  companions: {
    pip: CompanionState;
    mimi: CompanionState;
  };
  flashlightOn: boolean;
  flashlightBattery: number;
  storyFlags: string[];
  unlockedEndings: EndingId[];
  selectedItemId: string | null;
}

export interface InteractionPrompt {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'door' | 'drawer' | 'pickup' | 'document' | 'switch' | 'computer' | 'toy' | 'inspect' | 'puzzle' | 'hide' | 'companion';
  locked?: boolean;
}

export interface HudNotification {
  id: string;
  text: string;
  tone: 'info' | 'item' | 'warning' | 'danger';
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  atmosphere: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface TimelineEntry {
  id: string;
  chapter: number;
  title: string;
  detail: string;
}

export type ScareTriggerKind =
  | 'room_entry'
  | 'random_pop'
  | 'look_back'
  | 'return_front'
  | 'challenge_fail';

export type GhostChallengeType =
  | 'freeze'
  | 'lights_off'
  | 'crouch'
  | 'turn_away';

export interface ActiveScare {
  id: number;
  kind: ScareTriggerKind;
  imageIndex: 0 | 1 | 2;
  uzbekLine: string;
  intensity: number;
  durationMs: number;
}

export interface GhostChallenge {
  id: number;
  type: GhostChallengeType;
  title: string;
  uzbekDemand: string;
  hint: string;
  timeLeft: number;
  totalTime: number;
  baseYaw: number;
  imageIndex: 0 | 1 | 2;
}

export type SuzyPenaltyStage = 'none' | 'blackout' | 'suzy_attack';

