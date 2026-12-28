import { ChapterDefinition, RoomDefinition } from '../types/game';

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'chapter_1',
    number: 1,
    title: 'The Arrival',
    subtitle: 'Main Reception',
    description:
      'Restore reception power, read the visitor log & recording, collect the Director key, and unlock the Central Corridor.',
    unlocked: true,
    availableInPart1: true,
    startingRoom: 'reception',
    spawnPos: [0, 0, 8.2],
    spawnYaw: 0,
    objectives: [
      'Inspect the Reception terminal or notice board.',
      'Read the Visitor Sign-In Log on the front desk.',
      'Pick up the Director Office Key behind the desk side counter.',
      'Check the Reception locker for a spare flashlight battery.',
    ],
  },
  {
    id: 'chapter_2',
    number: 2,
    title: 'Empty Classrooms',
    subtitle: "Children's Classroom",
    description:
      'Investigate the drawings, meet BUTTON and PATCH, solve the color-symbol puzzle, and earn PIP as your helper companion.',
    unlocked: true,
    availableInPart1: true,
    startingRoom: 'classroom',
    spawnPos: [-8.5, 0, -4.4],
    spawnYaw: 0,
    objectives: [
      "Read the Teacher's Attendance Note in the classroom.",
      'Solve the Color Sequence Puzzle near the bookshelf.',
      'Meet and recruit PIP to follow you with [Q].',
    ],
  },
  {
    id: 'chapter_3',
    number: 3,
    title: 'The Playground',
    subtitle: 'Playground & Central Corridor',
    description:
      'Recover three missing toy parts, activate the carousel mechanism, meet BUNNY, and survive your first encounter with THE GIANT.',
    unlocked: true,
    availableInPart1: true,
    startingRoom: 'playground',
    spawnPos: [0.5, 0, -4.4],
    spawnYaw: 0,
    objectives: [
      'Find 3 missing toy parts across the Playground, Cafeteria, and Sleeping Room.',
      'Solve the Missing Toy Parts mechanism beside the climbing frame.',
      'Evade THE GIANT by crouching or hiding inside a corridor locker.',
    ],
  },
  {
    id: 'chapter_4',
    number: 4,
    title: 'Below the Building',
    subtitle: 'Underground Facility',
    description:
      'Obtain the Access Card from the Director Office, unlock the West Facility steel door, restore power via circuit puzzle, meet MIMI, and examine THE TWIN.',
    unlocked: true,
    availableInPart1: true,
    startingRoom: 'corridor',
    spawnPos: [-9.8, 0, -1.6],
    spawnYaw: Math.PI / 2,
    objectives: [
      'Retrieve the Underground Access Card inside the Director Office.',
      'Activate the Underground Access console to open the bolted west steel door.',
      'Solve the Electrical Circuit Puzzle and meet MIMI.',
      'Inspect File 011 and THE TWIN.',
    ],
  },
  {
    id: 'chapter_5',
    number: 5,
    title: 'The Last Day',
    subtitle: 'Final Confrontation & Three Endings',
    description:
      'Complete the Clock Timing and Music Box puzzles, play the final recording, confront THE GIANT, and choose among Escape, The Truth, or The Secret.',
    unlocked: true,
    availableInPart1: true,
    startingRoom: 'reception',
    spawnPos: [0, 0, 2.2],
    spawnYaw: 0,
    objectives: [
      'Set the Nap Time Clock puzzle to 13:30.',
      'Solve the Music Box melody using the cafeteria cassette.',
      'Activate the Final Decision console in Reception or Underground.',
    ],
  },
];

export const ROOMS: RoomDefinition[] = [
  {
    id: 'exterior',
    name: 'Kirish hovlisi',
    atmosphere: 'Tungi tuman, xira fonar',
    bounds: { minX: -20, maxX: 20, minZ: 10, maxZ: 30 },
  },
  {
    id: 'reception',
    name: 'Asosiy qabulxona',
    atmosphere: 'Xira stol chirog‘i, soat chiqillashi',
    bounds: { minX: -6, maxX: 6, minZ: 0, maxZ: 10 },
  },
  {
    id: 'corridor',
    name: 'Markaziy yo‘lak',
    atmosphere: 'Uzun soyalar, og‘ir qadamlar',
    bounds: { minX: -13, maxX: 13, minZ: -3.2, maxZ: 0 },
  },
  {
    id: 'classroom',
    name: 'Bolalar sinfxonasi',
    atmosphere: 'Sovuq oyna nuri, jimjitlik',
    bounds: { minX: -13, maxX: -4, minZ: -12, maxZ: -3.2 },
  },
  {
    id: 'playground',
    name: 'O‘yin maydonchasi',
    atmosphere: 'Xira ship nuri, g‘alati sukunat',
    bounds: { minX: -4, maxX: 5, minZ: -13, maxZ: -3.2 },
  },
  {
    id: 'cafeteria',
    name: 'Oshxona',
    atmosphere: 'Miltillovchi oq chiroqlar',
    bounds: { minX: 5, maxX: 13, minZ: -12, maxZ: -3.2 },
  },
  {
    id: 'sleeping_room',
    name: 'Uxlash xonasi',
    atmosphere: 'Past qahrabo tungi chiroq',
    bounds: { minX: -13, maxX: -6, minZ: 0, maxZ: 9 },
  },
  {
    id: 'director_office',
    name: 'Direktor xonasi',
    atmosphere: 'Yashil stol chirog‘i',
    bounds: { minX: 6, maxX: 13, minZ: 0, maxZ: 9 },
  },
  {
    id: 'underground',
    name: 'Yer osti bo‘limi',
    atmosphere: 'Og‘ir mexanizm g‘uvillashi, ko‘k favqulodda nur',
    bounds: { minX: -22, maxX: -13, minZ: -6, maxZ: 3 },
  },
];
