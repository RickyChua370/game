export type StateId =
  | 'perlis' | 'kedah' | 'penang' | 'perak' | 'kelantan' | 'terengganu' | 'pahang'
  | 'selangor' | 'kuala-lumpur' | 'putrajaya' | 'negeri-sembilan' | 'melaka' | 'johor'
  | 'labuan' | 'sabah' | 'sarawak';

export type TownId =
  | 'kangar' | 'alor-setar' | 'george-town' | 'ipoh' | 'kota-bharu' | 'kuala-terengganu'
  | 'kuantan' | 'shah-alam' | 'klang' | 'seremban' | 'melaka' | 'johor-bahru' | 'kuching'
  | 'miri' | 'kota-kinabalu' | 'sandakan' | 'kemaman' | 'muar' | 'pasir-mas';

export interface StateInfo {
  id: StateId;
  name: string;
  kind: 'state' | 'federal-territory';
  region: 'peninsula' | 'borneo';
  capital: string;
  /** State assembly (DUN) seats. Federal territories have no state assembly. */
  dunSeats: number | null;
  /** Dewan Rakyat (Parliament) seats. Total across all states = 222. */
  parlSeats: number;
  /** Hand-tuned label position in map units, where the centroid looks wrong. */
  labelAt?: [number, number];
  /** Show a marker dot instead of relying on the (tiny) shape. */
  marker?: boolean;
  revenueNote: string;
  /** Real statistics, each with its source and year. */
  realStats?: { label: string; value: string; source: string }[];
}

// Seat counts: DUN per state constitution as of the latest state elections;
// Parliament per the 2018 delimitation (222 seats).
export const STATES: Record<StateId, StateInfo> = {
  perlis: {
    id: 'perlis', name: 'Perlis', kind: 'state', region: 'peninsula', capital: 'Kangar',
    dunSeats: 15, parlSeats: 3, labelAt: [58, 84],
    revenueNote: 'Small land base. Relies heavily on federal grants.',
  },
  kedah: {
    id: 'kedah', name: 'Kedah', kind: 'state', region: 'peninsula', capital: 'Alor Setar',
    dunSeats: 36, parlSeats: 15,
    revenueNote: 'Rice bowl of Malaysia. Land and forestry revenue.',
  },
  penang: {
    id: 'penang', name: 'Pulau Pinang', kind: 'state', region: 'peninsula', capital: 'George Town',
    dunSeats: 40, parlSeats: 13, labelAt: [66, 200],
    revenueNote: 'Electronics manufacturing hub. Land premiums from development.',
  },
  perak: {
    id: 'perak', name: 'Perak', kind: 'state', region: 'peninsula', capital: 'Ipoh',
    dunSeats: 59, parlSeats: 24,
    revenueNote: 'Former tin-mining state. Land, quarries and forestry.',
  },
  kelantan: {
    id: 'kelantan', name: 'Kelantan', kind: 'state', region: 'peninsula', capital: 'Kota Bharu',
    dunSeats: 45, parlSeats: 14,
    revenueNote: 'Low own-revenue state. Long-running oil royalty dispute with Putrajaya.',
    realStats: [
      { label: 'Absolute poverty', value: '11.5%', source: 'DOSM, 2024' },
      { label: 'Treated water coverage', value: '73.9%', source: 'Auditor-General\'s Report 2/2024' },
    ],
  },
  terengganu: {
    id: 'terengganu', name: 'Terengganu', kind: 'state', region: 'peninsula', capital: 'Kuala Terengganu',
    dunSeats: 32, parlSeats: 8, labelAt: [318, 240],
    revenueNote: 'Offshore oil and gas. Receives petroleum cash payments.',
  },
  pahang: {
    id: 'pahang', name: 'Pahang', kind: 'state', region: 'peninsula', capital: 'Kuantan',
    dunSeats: 42, parlSeats: 14,
    revenueNote: 'Largest peninsular state. Land, forestry, mining.',
  },
  selangor: {
    id: 'selangor', name: 'Selangor', kind: 'state', region: 'peninsula', capital: 'Shah Alam',
    dunSeats: 56, parlSeats: 22, labelAt: [176, 338],
    revenueNote: 'Richest state economy. Land premiums, quit rent, sand royalties.',
    realStats: [{ label: 'Median monthly household income', value: 'RM 10,726', source: 'DOSM, 2024' }],
  },
  'kuala-lumpur': {
    id: 'kuala-lumpur', name: 'Kuala Lumpur', kind: 'federal-territory', region: 'peninsula',
    capital: 'Kuala Lumpur', dunSeats: null, parlSeats: 11, marker: true,
    revenueNote: 'Federal Territory. Run by DBKL under the Federal Territories Ministry.',
  },
  putrajaya: {
    id: 'putrajaya', name: 'Putrajaya', kind: 'federal-territory', region: 'peninsula',
    capital: 'Putrajaya', dunSeats: null, parlSeats: 1, marker: true,
    revenueNote: 'Federal administrative capital since 1999. Ministries moved here from Kuala Lumpur.',
  },
  'negeri-sembilan': {
    id: 'negeri-sembilan', name: 'Negeri Sembilan', kind: 'state', region: 'peninsula', capital: 'Seremban',
    dunSeats: 36, parlSeats: 8, labelAt: [270, 424],
    revenueNote: 'Land revenue and growing industrial parks near the Klang Valley.',
  },
  melaka: {
    id: 'melaka', name: 'Melaka', kind: 'state', region: 'peninsula', capital: 'Melaka',
    dunSeats: 28, parlSeats: 6, labelAt: [252, 462],
    revenueNote: 'Tourism (UNESCO heritage city) and land revenue.',
  },
  johor: {
    id: 'johor', name: 'Johor', kind: 'state', region: 'peninsula', capital: 'Johor Bahru',
    dunSeats: 56, parlSeats: 26,
    revenueNote: 'Linked to Singapore. Land premiums, data centres, ports.',
    realStats: [{ label: 'Median monthly household income', value: 'RM 7,712', source: 'DOSM, 2024' }],
  },
  labuan: {
    id: 'labuan', name: 'Labuan', kind: 'federal-territory', region: 'borneo',
    capital: 'Victoria', dunSeats: null, parlSeats: 1, marker: true,
    revenueNote: 'Federal Territory and offshore financial centre.',
  },
  sabah: {
    id: 'sabah', name: 'Sabah', kind: 'state', region: 'borneo', capital: 'Kota Kinabalu',
    dunSeats: 73, parlSeats: 25, labelAt: [1180, 200],
    revenueNote: 'Oil, gas and palm oil. MA63 special rights. Highest poverty rate.',
    realStats: [{ label: 'Absolute poverty', value: '17.7%', source: 'DOSM, 2024' }],
  },
  sarawak: {
    id: 'sarawak', name: 'Sarawak', kind: 'state', region: 'borneo', capital: 'Kuching',
    dunSeats: 82, parlSeats: 31, labelAt: [800, 430],
    revenueNote: 'Oil, gas, hydropower. Collects its own state sales tax on petroleum.',
  },
};

export const STATE_LIST = Object.values(STATES);

/** States the player can start in. The town where the branch sits, and a second town for events. */
export type HomeStateId = 'selangor' | 'johor' | 'kelantan' | 'sarawak' | 'sabah';
export const HOME_STATES: Record<HomeStateId, { homeTown: TownId; secondTown: TownId }> = {
  selangor: { homeTown: 'klang', secondTown: 'shah-alam' },
  johor: { homeTown: 'johor-bahru', secondTown: 'muar' },
  kelantan: { homeTown: 'kota-bharu', secondTown: 'pasir-mas' },
  sarawak: { homeTown: 'kuching', secondTown: 'miri' },
  sabah: { homeTown: 'kota-kinabalu', secondTown: 'sandakan' },
};
export const HOME_STATE_LIST = Object.keys(HOME_STATES) as HomeStateId[];
export const TOTAL_PARLIAMENT_SEATS = STATE_LIST.reduce((n, s) => n + s.parlSeats, 0); // 222
export const FEDERAL_MAJORITY = Math.floor(TOTAL_PARLIAMENT_SEATS / 2) + 1; // 112
