import type { StateId, TownId } from './states';

export type PartyId = 'pakat' | 'baris' | 'perikanan' | 'gps' | 'grs';

export interface Party {
  id: PartyId;
  name: string;
  short: string;
  color: string;
  colorDark: string;
  /** The state the player governs from the start. */
  homeState: StateId;
  homeTown: TownId;
  /** Second town in the home state, used for raids and events. */
  secondTown: TownId;
  /** States where the party has a base; each unlocks at a Party HQ level. */
  linkedStates: { id: StateId; unlockLevel: number }[];
  tagline: string;
  strengths: string[];
  weaknesses: string[];
}

// Parody coalitions. All are mechanically balanced: each has strengths and weaknesses,
// none is written as "the corrupt one". Names for the Borneo coalitions are placeholders.
export const PARTIES: Record<PartyId, Party> = {
  pakat: {
    id: 'pakat', name: 'Pakat Harap', short: 'PH', color: '#e8473b', colorDark: '#9e2a22',
    homeState: 'selangor', homeTown: 'klang', secondTown: 'shah-alam',
    linkedStates: [
      { id: 'penang', unlockLevel: 4 },
      { id: 'negeri-sembilan', unlockLevel: 5 },
    ],
    tagline: 'Urban reformists with big promises',
    strengths: ['High state revenue', 'Strong urban support'],
    weaknesses: ['Demanding, diverse voters', 'Weak rural base'],
  },
  baris: {
    id: 'baris', name: 'Baris National', short: 'BN', color: '#2f6fdb', colorDark: '#1b4391',
    homeState: 'johor', homeTown: 'johor-bahru', secondTown: 'muar',
    linkedStates: [
      { id: 'melaka', unlockLevel: 4 },
      { id: 'pahang', unlockLevel: 5 },
    ],
    tagline: 'The old machine, rebuilding its image',
    strengths: ['Deep grassroots network', 'Experienced civil service ties'],
    weaknesses: ['Image problem with young voters', 'Internal factions'],
  },
  perikanan: {
    id: 'perikanan', name: 'Perikanan National', short: 'PN', color: '#1fa57a', colorDark: '#11684c',
    homeState: 'kelantan', homeTown: 'kota-bharu', secondTown: 'pasir-mas',
    linkedStates: [
      { id: 'terengganu', unlockLevel: 4 },
      { id: 'kedah', unlockLevel: 5 },
      { id: 'perlis', unlockLevel: 5 },
    ],
    tagline: 'Rural heartland with a loyal base',
    strengths: ['Very loyal voters', 'Oil state unlock early (Terengganu)'],
    weaknesses: ['Low starting revenue', 'Severe monsoon floods'],
  },
  gps: {
    id: 'gps', name: 'Gabungan Pakat Sarawak', short: 'GPS', color: '#f0a020', colorDark: '#a76a0a',
    homeState: 'sarawak', homeTown: 'kuching', secondTown: 'miri',
    linkedStates: [],
    tagline: 'Sarawak first, with MA63 autonomy',
    strengths: ['Oil, gas and hydropower revenue', 'Autonomy bonuses (MA63)'],
    weaknesses: ['Far from the peninsula', 'Huge rural area to develop'],
  },
  grs: {
    id: 'grs', name: 'Gabungan Ramai Sabah', short: 'GRS', color: '#8a4fd8', colorDark: '#5a2c97',
    homeState: 'sabah', homeTown: 'kota-kinabalu', secondTown: 'sandakan',
    linkedStates: [{ id: 'labuan', unlockLevel: 6 }],
    tagline: 'A fragile coalition in the land below the wind',
    strengths: ['Oil and palm oil', 'Kingmaker in federal coalitions'],
    weaknesses: ['Highest poverty rate', 'Coalition partners defect easily'],
  },
};

export const PARTY_LIST = Object.values(PARTIES);

/** The main enemy. Fully fictional; it stokes every community and infiltrates every party. */
export const PPK = {
  name: 'Parti Perkauman & Keagamaan',
  short: 'PPK',
  color: '#3a1d4a',
  accent: '#ff3d6e',
};
