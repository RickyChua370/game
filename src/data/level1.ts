// Level 1: Party Branch leader. Same mechanics for every party; only names and scenery differ.
// Money here is in RM thousands; the game state stores RM millions (see k()).

export type ComplaintKind = 'pothole' | 'drain' | 'rubbish';
export type FixMethod = 'contractor' | 'council' | 'gotong';

/** RM thousands to the RM millions the game state uses. */
export const k = (thousands: number) => thousands / 1000;

export const L1 = {
  startFunds: 12,
  contractors: 2,
  startHappiness: 50,
  councilSlots: 2,
  dues: 5,
  rent: 2,
  donationPer5: 1,
  donationMax: 4,
  fundraiser: 3,
  fundraiserHappiness: -1,
  dragUntouched: 1,
  dragOld: 2,
  dragWaiting: 1,
  oldAge: 2,
  maxOpen: 5,
  secondSpawnChance: 0.4,
};

export interface ComplaintDef {
  name: string;
  /** Map caption. */
  short: string;
  malay: string;
  glyph: string;
  /** Contractor price, RM thousands. */
  cost: number;
  body: string;
  escalation: { happiness: number; text: string };
  /** Can residents fix it themselves? */
  gotong: boolean;
  didYouKnow: string;
}

export const COMPLAINTS: Record<ComplaintKind, ComplaintDef> = {
  pothole: {
    name: 'Pothole', short: 'Pothole', malay: 'Lubang jalan', glyph: 'pothole', cost: 4,
    body: 'Motorcyclists swerve around a deep pothole at {place}. Residents have posted photos in the neighbourhood WhatsApp group.',
    escalation: { happiness: -3, text: 'A motorcyclist fell at the {place} pothole' },
    gotong: false,
    didYouKnow: 'Who fixes a road depends on who owns it: the local council looks after town roads, the state Public Works Department (JKR) state roads, and federal JKR the federal roads.',
  },
  drain: {
    name: 'Blocked drain', short: 'Blocked drain', malay: 'Longkang tersumbat', glyph: 'drain', cost: 3,
    body: 'The roadside drain at {place} is full of leaves and plastic. Water pools on the road every time it rains.',
    escalation: { happiness: -3, text: 'Heavy rain flooded the street at {place}' },
    gotong: true,
    didYouKnow: 'Roadside drains are usually the local council\'s job. Big monsoon drains and rivers belong to the Department of Irrigation and Drainage (JPS). Drainage is on the Concurrent List: state and federal governments share it.',
  },
  rubbish: {
    name: 'Uncollected rubbish', short: 'Rubbish', malay: 'Sampah tidak dikutip', glyph: 'dumpsite', cost: 2,
    body: 'Rubbish bins at {place} have not been emptied for two weeks. The smell reaches the shops next door.',
    escalation: { happiness: -2, text: 'Rats were seen around the rubbish at {place}' },
    gotong: true,
    didYouKnow: 'Rubbish collection is a local council service, paid for by assessment tax (cukai taksiran). Some states have handed it to a federal agency, SWCorp, under the Solid Waste and Public Cleansing Management Act 2007.',
  },
};

export interface MethodDef {
  label: string;
  short: string;
  quarters: number;
  happiness: number;
  /** Who wins and who loses, in one line. */
  tradeOff: string;
}

export const METHODS: Record<FixMethod, MethodDef> = {
  contractor: {
    label: 'Hire a contractor', short: 'by a contractor', quarters: 0.5, happiness: 4,
    tradeOff: 'Fast and visible. Uses branch money that other streets could have had.',
  },
  council: {
    label: 'Report it to the local council', short: 'by the council', quarters: 2, happiness: 3,
    tradeOff: 'Free, because it is the council\'s job. Residents keep waiting about 6 months.',
  },
  gotong: {
    label: 'Gotong-royong with residents', short: 'by a gotong-royong', quarters: 0.5, happiness: 3,
    tradeOff: 'Free and brings neighbours together. Your volunteers can only do one a quarter.',
  },
};

/** Generic street and neighbourhood names that fit any Malaysian town. */
export const PLACES = [
  'Jalan Sekolah', 'Taman Bunga Raya', 'Pasar Pagi', 'Kampung Seri Murni', 'Lorong Perdana',
  'Taman Harmoni', 'Jalan Pasar', 'Taman Sri Mewah', 'Kampung Baru', 'Jalan Stesen',
];

export const SPOT_COUNT = 8;

export type GoalCheck =
  | { type: 'count'; stat: 'fixed' | 'councilFixed' | 'gotongDone'; target: number }
  | { type: 'hold'; threshold: number; quarters: number }
  | { type: 'funds'; target: number };

export interface GoalDef {
  id: string;
  title: string;
  hint: string;
  check: GoalCheck;
}

export const LEVEL1_GOALS: { required: GoalDef[]; optional: GoalDef[] } = {
  required: [
    {
      id: 'fix6', title: 'Fix 6 complaints', hint: 'Any method counts.',
      check: { type: 'count', stat: 'fixed', target: 6 },
    },
    {
      id: 'happy4', title: 'Keep Happiness at 60+ for 4 quarters in a row',
      hint: 'Checked at the end of each quarter. Dropping below 60 starts the count again.',
      check: { type: 'hold', threshold: 60, quarters: 4 },
    },
  ],
  optional: [
    {
      id: 'funds25', title: 'Treasurer: have RM 25k in Funds', hint: 'Spend carefully and let dues build up.',
      check: { type: 'funds', target: 25 },
    },
    {
      id: 'gotong3', title: 'Organiser: run 3 gotong-royong', hint: 'Drains and rubbish only, one a quarter.',
      check: { type: 'count', stat: 'gotongDone', target: 3 },
    },
    {
      id: 'council3', title: 'Work the system: the council fixes 3 complaints', hint: 'Slow but free.',
      check: { type: 'count', stat: 'councilFixed', target: 3 },
    },
  ],
};
