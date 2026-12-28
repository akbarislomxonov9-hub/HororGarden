import { CharacterId, CharacterProfile } from '../types/game';

export const CHARACTERS_CATALOG: Record<CharacterId, CharacterProfile> = {
  sunny: {
    id: 'sunny',
    name: 'Sunny',
    role: 'Main Mascot',
    primaryColor: '#E7C75B',
    secondaryColor: '#78A96C',
    defaultRoom: 'classroom',
    threatLevel: 'Suspicious',
    description:
      'Yellow sunflower mascot stationed in the Classroom. Watches politely at first, then subtly shifts expression as clues surface.',
  },
  bunny: {
    id: 'bunny',
    name: 'Bunny',
    role: 'Silent Observer',
    primaryColor: '#7954A8',
    secondaryColor: '#30243D',
    defaultRoom: 'playground',
    threatLevel: 'Observer',
    description:
      'Purple rabbit mascot with one floppy damaged ear. Quietly observes beside the ball pit near vital clues.',
  },
  ello: {
    id: 'ello',
    name: 'Ello',
    role: 'Forgotten Friend',
    primaryColor: '#5799CB',
    secondaryColor: '#D99054',
    defaultRoom: 'cafeteria',
    threatLevel: 'Friendly',
    description:
      'Gentle blue elephant mascot near the cafeteria counter. Remembers the old lullaby routine and offers calm guidance.',
  },
  pip: {
    id: 'pip',
    name: 'Pip',
    role: 'Helper Doll A (Fox)',
    primaryColor: '#D99054',
    secondaryColor: '#78A96C',
    defaultRoom: 'classroom',
    threatLevel: 'Helper',
    description:
      'Small orange fox plush wearing a green scarf and tiny backpack. Follows you, points toward nearby clues, and warns when danger approaches.',
  },
  mimi: {
    id: 'mimi',
    name: 'Mimi',
    role: 'Helper Doll B (Rabbit)',
    primaryColor: '#7eb7dc',
    secondaryColor: '#d98fa8',
    defaultRoom: 'underground',
    threatLevel: 'Helper',
    description:
      'Light-blue rabbit doll wearing a pink ribbon. Connected to the Underground Facility; helps decode symbols and distracts danger.',
  },
  giant: {
    id: 'giant',
    name: 'The Giant',
    role: 'The Man Who Never Left',
    primaryColor: '#171820',
    secondaryColor: '#30243D',
    defaultRoom: 'corridor',
    threatLevel: 'Extreme',
    description:
      'Towering caretaker figure patrolling the corridors and underground wing. Reacts to sightlines and sprinting footsteps. Hide in lockers to evade him.',
  },
  caretaker: {
    id: 'caretaker',
    name: 'The Caretaker',
    role: 'Night Attendant',
    primaryColor: '#171820',
    secondaryColor: '#30243D',
    defaultRoom: 'underground',
    threatLevel: 'Suspicious',
    description:
      'Archival identity of the towering underground attendant whose protocols merged into The Giant.',
  },
  button: {
    id: 'button',
    name: 'Button',
    role: 'Teddy Bear Doll',
    primaryColor: '#9e7348',
    secondaryColor: '#2c221d',
    defaultRoom: 'classroom',
    threatLevel: 'Harmless',
    description:
      'Small stitched teddy bear with glossy button eyes. Tied to the classroom color puzzle.',
  },
  cracky: {
    id: 'cracky',
    name: 'Cracky',
    role: 'Porcelain Doll',
    primaryColor: '#ded6c9',
    secondaryColor: '#695c68',
    defaultRoom: 'sleeping_room',
    threatLevel: 'Observer',
    description:
      'Aged porcelain doll resting near the Sleeping Room beds with a painted smile and hairline glaze crack.',
  },
  ticky: {
    id: 'ticky',
    name: 'Ticky',
    role: 'Clock Doll',
    primaryColor: '#d8b447',
    secondaryColor: '#30243D',
    defaultRoom: 'cafeteria',
    threatLevel: 'Harmless',
    description:
      'Round clockwork doll holding miniature hands on its chest near the cafeteria. Hints at the 13:30 nap time puzzle.',
  },
  long_ears: {
    id: 'long_ears',
    name: 'Long Ears',
    role: 'Corridor Rabbit',
    primaryColor: '#3c3148',
    secondaryColor: '#1f1a26',
    defaultRoom: 'corridor',
    threatLevel: 'Observer',
    description:
      'Slender dark rabbit doll with floor-length drooping ears watching silently down the Central Corridor.',
  },
  patch: {
    id: 'patch',
    name: 'Patch',
    role: 'Patchwork Doll',
    primaryColor: '#78A96C',
    secondaryColor: '#D99054',
    defaultRoom: 'classroom',
    threatLevel: 'Harmless',
    description:
      'Unevenly stitched multi-colored fabric doll guarding a clue beside the classroom toy shelf.',
  },
  sleepy: {
    id: 'sleepy',
    name: 'Sleepy',
    role: 'Pajama Doll',
    primaryColor: '#5799CB',
    secondaryColor: '#EFCB9A',
    defaultRoom: 'sleeping_room',
    threatLevel: 'Harmless',
    description:
      'Drooping nightcap pajama doll with shut eyes that softly hums when approached in the Sleeping Room.',
  },
  marion: {
    id: 'marion',
    name: 'Marion',
    role: 'Marionette Doll',
    primaryColor: '#b59469',
    secondaryColor: '#4c3424',
    defaultRoom: 'playground',
    threatLevel: 'Suspicious',
    description:
      'Articulated wooden marionette suspended from a crossbar near the playground slide.',
  },
  the_twin: {
    id: 'the_twin',
    name: 'The Twin',
    role: 'Ikki yuzli prototip',
    primaryColor: '#E7C75B',
    secondaryColor: '#30243D',
    defaultRoom: 'underground',
    threatLevel: 'Suspicious',
    description:
      'Yer osti bo‘limidagi sirli ikki yuzli qo‘g‘irchoq. C yakuni uchun muhim kalitni saqlaydi.',
  },
  suzy: {
    id: 'suzy',
    name: 'Suzy',
    role: 'Simon Says TV boshlovchisi',
    primaryColor: '#e87a24',
    secondaryColor: '#7954A8',
    defaultRoom: 'reception',
    threatLevel: 'Extreme',
    description:
      'Eski qora televizordan chiquvchi quvnoq multfilm boshlovchisi. Ortingga qarab yana oldinga qaraganingda ulkan jilmayish bilan ekranga otilib, o‘zbekcha qo‘rqinchli shart beradi!',
  },
};
