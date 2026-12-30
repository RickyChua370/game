// Level 1: Party Branch leader. Same mechanics for every party; only names and scenery differ.
// Money here is in RM thousands; the game state stores RM millions (see k()).

import type { StateId } from './states';

/** Problems the branch can fix itself. */
export type BranchKind = 'pothole' | 'drain' | 'rubbish' | 'tree' | 'aedes' | 'lot';
/** Problems that belong to another authority. The branch can only escalate them. */
export type OutsideKind = 'water' | 'streetlight' | 'school' | 'burning';
export type ComplaintKind = BranchKind | OutsideKind;
/** contractor, council and gotong fix branch problems; agency and rep escalate outside ones. */
export type FixMethod = 'contractor' | 'council' | 'gotong' | 'agency' | 'rep';
export const BRANCH_METHODS: FixMethod[] = ['contractor', 'council', 'gotong'];
export const OUTSIDE_METHODS: FixMethod[] = ['agency', 'rep'];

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
  /** Outside complaints start after this many quarters, at most this many open at once. */
  outsideFrom: 1,
  maxOutside: 2,
  /** New complaints avoid the kinds of the last few. */
  recentMemory: 5,
  secondSpawnChance: 0.4,
  /** New complaints arrive at random times in this part of the quarter, so there is something to do mid-quarter. */
  arriveFrom: 0.1,
  arriveTo: 0.8,
};

interface BaseDef {
  name: string;
  /** Map caption. */
  short: string;
  malay: string;
  glyph: string;
  body: string;
  /** Happens once if the complaint is left untouched for L1.oldAge quarters. */
  worsens: { happiness: number; text: string };
  didYouKnow: string;
  source?: string;
}

export interface BranchDef extends BaseDef {
  scope: 'branch';
  /** Contractor price, RM thousands. */
  cost: number;
  /** Why residents can't fix it themselves. Leave out if a gotong-royong works. */
  noGotong?: string;
}

export interface OutsideDef extends BaseDef {
  scope: 'outside';
  /** Who is responsible, as shown to the player. byState overrides it per home state. */
  agency: string;
  byState?: Partial<Record<StateId, string>>;
  /** Why the branch can't fix it. */
  notYours: string;
  /** Who to ask, and why they are the right person. */
  rep: 'ADUN' | 'MP';
  repWhy: string;
  /** Quarters until the agency fixes it after a report, and after the rep pushes. */
  quarters: number;
  repQuarters: number;
}

export type ComplaintDef = BranchDef | OutsideDef;

export const COMPLAINTS: Record<ComplaintKind, ComplaintDef> = {
  pothole: {
    scope: 'branch', name: 'Pothole', short: 'Pothole', malay: 'Lubang jalan', glyph: 'pothole', cost: 4,
    body: 'Motorcyclists swerve around a deep pothole at {place}. Residents have posted photos in the neighbourhood WhatsApp group.',
    worsens: { happiness: -3, text: 'A motorcyclist fell at the {place} pothole' },
    noGotong: 'Potholes need a road crew and asphalt. Residents can\'t fix them safely.',
    didYouKnow: 'Who fixes a road depends on who owns it: the local council looks after town roads, the state Public Works Department (JKR) state roads, and federal JKR the federal roads.',
  },
  drain: {
    scope: 'branch', name: 'Blocked drain', short: 'Blocked drain', malay: 'Longkang tersumbat', glyph: 'drain', cost: 3,
    body: 'The roadside drain at {place} is full of leaves and plastic. Water pools on the road every time it rains.',
    worsens: { happiness: -3, text: 'Heavy rain flooded the street at {place}' },
    didYouKnow: 'Roadside drains are usually the local council\'s job. Big monsoon drains and rivers belong to the Department of Irrigation and Drainage (JPS). Drainage is on the Concurrent List: state and federal governments share it.',
  },
  rubbish: {
    scope: 'branch', name: 'Uncollected rubbish', short: 'Rubbish', malay: 'Sampah tidak dikutip', glyph: 'dumpsite', cost: 2,
    body: 'Rubbish bins at {place} have not been emptied for two weeks. The smell reaches the shops next door.',
    worsens: { happiness: -2, text: 'Rats were seen around the rubbish at {place}' },
    didYouKnow: 'Rubbish collection is a local council service, paid for by assessment tax (cukai taksiran). Some states have handed it to a federal agency, SWCorp, under the Solid Waste and Public Cleansing Management Act 2007.',
  },
  tree: {
    scope: 'branch', name: 'Leaning tree', short: 'Leaning tree', malay: 'Pokok condong', glyph: 'tree', cost: 3,
    body: 'After last week\'s storm, a big angsana tree at {place} is leaning over the road. Parents now walk their kids around it to school.',
    worsens: { happiness: -3, text: 'A branch from the leaning tree at {place} fell on a parked car' },
    noGotong: 'Cutting a big tree needs chainsaws and a trained crew. Volunteers could get badly hurt.',
    didYouKnow: 'Councils look after trees on roadsides and in parks: planting, trimming and removing them. In December 2025 the Court of Appeal found Langkawi\'s council liable after a coconut tree it had not looked after fell on a holidaymaker.',
    source: 'Local Government Act 1976, section 101; Court of Appeal, December 2025',
  },
  aedes: {
    scope: 'branch', name: 'Aedes breeding spot', short: 'Aedes', malay: 'Tempat pembiakan Aedes', glyph: 'mosquito', cost: 2,
    body: 'Old tyres and containers behind the shops at {place} are full of rainwater. Neighbours are worried about dengue.',
    worsens: { happiness: -3, text: 'A resident near {place} was admitted to hospital with dengue' },
    didYouKnow: 'Aedes mosquitoes lay their eggs in clean standing water, even in a bottle cap. Fogging only kills adult mosquitoes, so emptying the water is what stops the next batch. Fogging is done by the district health office, part of the federal Ministry of Health, and owners can be fined if larvae are found on their premises.',
    source: 'Destruction of Disease-Bearing Insects Act 1975 (Act 154)',
  },
  lot: {
    scope: 'branch', name: 'Overgrown empty lot', short: 'Overgrown lot', malay: 'Tanah kosong bersemak', glyph: 'grass', cost: 2,
    body: 'The empty lot at {place} has grass up to your waist. Someone saw a snake near the houses next to it.',
    worsens: { happiness: -2, text: 'A python was caught in a house next to the lot at {place}' },
    didYouKnow: 'Councils cut grass on public land on a fixed schedule, paid for by assessment tax. If an empty lot is privately owned, the council can send the owner a notice to clear it and fine them if they ignore it.',
    source: 'Local council by-laws made under the Local Government Act 1976',
  },
  water: {
    scope: 'outside', name: 'Water cut', short: 'Water cut', malay: 'Gangguan bekalan air', glyph: 'water',
    body: 'Taps at {place} have been dry for three days. Families are buying bottled water and showering at relatives\' houses.',
    worsens: { happiness: -3, text: 'Families at {place} queued for hours at a water tanker' },
    agency: 'the state water operator',
    byState: {
      selangor: 'Air Selangor', johor: 'Ranhill SAJ', kelantan: 'Air Kelantan (AKSB)',
      sarawak: 'Sarawak Water', sabah: 'the Sabah State Water Department (JANS)',
    },
    notYours: 'Pipes, pumps and treatment plants belong to the state water operator. A party branch can\'t repair them.',
    rep: 'ADUN', repWhy: 'Water is run by the state, so your ADUN can raise it with the state government.',
    quarters: 1, repQuarters: 0.5,
    didYouKnow: 'Water has been shared between the federal and state governments since 2005 (the Concurrent List). In Peninsular Malaysia and Labuan, each state\'s water company is licensed by the national regulator, SPAN. Sabah and Sarawak run their water under their own state laws.',
    source: 'Federal Constitution, Ninth Schedule, Concurrent List item 9D (2005); Water Services Industry Act 2006',
  },
  streetlight: {
    scope: 'outside', name: 'Broken street lights', short: 'Street lights', malay: 'Lampu jalan rosak', glyph: 'lamp',
    body: 'Three street lights at {place} have been dark for weeks. Parents no longer let their kids walk home after tuition.',
    worsens: { happiness: -3, text: 'A house on the dark street at {place} was broken into' },
    agency: 'TNB',
    byState: { sarawak: 'Sarawak Energy', sabah: 'Kota Kinabalu City Hall (DBKK)' },
    notYours: 'Street lights are wired into the power grid. Only licensed crews working for the lights\' owner may repair them.',
    rep: 'ADUN', repWhy: 'Your ADUN can press the council and the power company.',
    quarters: 1, repQuarters: 0.5,
    didYouKnow: 'Councils pay for street lights in town. In Peninsular Malaysia, TNB maintains many of them, and anyone can report a dark lamp by SMS to 15454 or in the myTNB app. In Sarawak, Sarawak Energy looks after street lights. In Sabah, they belong to the local council.',
    source: 'TNB customer care; Sarawak Energy (2023); SESB (2024)',
  },
  school: {
    scope: 'outside', name: 'Leaking school roof', short: 'School roof', malay: 'Bumbung sekolah bocor', glyph: 'school',
    body: 'Rain drips onto the desks at the primary school near {place}. Teachers move pupils around buckets during lessons.',
    worsens: { happiness: -3, text: 'Part of a classroom ceiling at the school near {place} fell in' },
    agency: 'the District Education Office (PPD)',
    notYours: 'A government school is federal property. Your branch can\'t send builders in without the Ministry of Education\'s approval.',
    rep: 'MP', repWhy: 'Schools are federal, so your MP can raise it with the Ministry of Education or in Parliament.',
    quarters: 3, repQuarters: 1.5,
    didYouKnow: 'Education is on the Federal List. Government schools are run by the federal Ministry of Education through state and district education offices (JPN and PPD), which approve and pay for big repairs. Some government-aided schools own their buildings and must raise repair money themselves, often with help from the parent-teacher association (PIBG).',
    source: 'Federal Constitution, Ninth Schedule, Federal List item 13',
  },
  burning: {
    scope: 'outside', name: 'Open burning', short: 'Open burning', malay: 'Pembakaran terbuka', glyph: 'fire',
    body: 'Every evening someone burns rubbish on the empty land behind {place}. Smoke drifts into houses, and people with asthma are struggling.',
    worsens: { happiness: -3, text: 'Smoke from {place} sent a child with asthma to the clinic' },
    agency: 'the Department of Environment (JAS)',
    notYours: 'Stopping someone from burning needs the power to investigate and fine them. Only the authorities have it.',
    rep: 'MP', repWhy: 'JAS is a federal department, so your MP can press it to act.',
    quarters: 1, repQuarters: 0.5,
    didYouKnow: 'Open burning is banned under section 29A of the Environmental Quality Act 1974. Since the 2024 amendment, offenders face a fine of RM25,000 to RM1 million, up to five years in jail, or both. The Department of Environment (JAS), a federal agency, enforces it.',
    source: 'Environmental Quality Act 1974, section 29A, as amended in 2024; Department of Environment, 2026',
  },
};

export const KINDS = Object.keys(COMPLAINTS) as ComplaintKind[];
/** Contractor price in RM thousands (0 for outside complaints, which contractors can't fix). */
export const costOf = (kind: ComplaintKind) => { const d = COMPLAINTS[kind]; return d.scope === 'branch' ? d.cost : 0; };
export const isOutside = (kind: ComplaintKind) => COMPLAINTS[kind].scope === 'outside';
export const methodsFor = (kind: ComplaintKind) => (isOutside(kind) ? OUTSIDE_METHODS : BRANCH_METHODS);

/** Who is responsible for an outside complaint in this home state. */
export function agencyFor(kind: ComplaintKind, state: StateId): string {
  const d = COMPLAINTS[kind];
  return d.scope === 'outside' ? d.byState?.[state] ?? d.agency : 'the local council';
}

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
  // Outside complaints set their own times (OutsideDef.quarters and repQuarters).
  agency: {
    label: 'Report it to {agency}', short: 'after your report', quarters: 1, happiness: 3,
    tradeOff: 'Free, and the proper channel. You can send as many reports as you like, but each one waits its turn.',
  },
  rep: {
    label: 'Ask your {rep} to push it', short: 'after your {rep} stepped in', quarters: 0.5, happiness: 4,
    tradeOff: '{why} Faster than a report. Your elected reps take up one case from you a quarter.',
  },
};

/** How many quarters a method takes for this complaint. */
export function methodQuarters(kind: ComplaintKind, m: FixMethod): number {
  const d = COMPLAINTS[kind];
  if (d.scope === 'outside' && m === 'agency') return d.quarters;
  if (d.scope === 'outside' && m === 'rep') return d.repQuarters;
  return METHODS[m].quarters;
}

/** Method text with the agency and elected rep filled in. */
export function methodText(kind: ComplaintKind, state: StateId, text: string): string {
  const d = COMPLAINTS[kind];
  return text
    .replaceAll('{agency}', agencyFor(kind, state))
    .replaceAll('{rep}', d.scope === 'outside' ? d.rep : 'ADUN')
    .replaceAll('{why}', d.scope === 'outside' ? d.repWhy : '');
}

/** Generic street and neighbourhood names that fit any Malaysian town. */
export const PLACES = [
  'Jalan Sekolah', 'Taman Bunga Raya', 'Pasar Pagi', 'Kampung Seri Murni', 'Lorong Perdana',
  'Taman Harmoni', 'Jalan Pasar', 'Taman Sri Mewah', 'Kampung Baru', 'Jalan Stesen',
];

export const SPOT_COUNT = 8;

export type Stat = 'fixed' | 'councilFixed' | 'gotongDone' | 'escalatedFixed';
export type GoalCheck =
  | { type: 'count'; stats: Stat[]; target: number }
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
      check: { type: 'count', stats: ['fixed'], target: 6 },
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
      id: 'gotong3', title: 'Organiser: run 3 gotong-royong', hint: 'Only for jobs residents can do safely, one a quarter.',
      check: { type: 'count', stats: ['gotongDone'], target: 3 },
    },
    {
      id: 'council3', title: 'Work the system: get 3 complaints fixed through official channels',
      hint: 'Council reports and escalations both count. Slow but free.',
      check: { type: 'count', stats: ['councilFixed', 'escalatedFixed'], target: 3 },
    },
  ],
};
