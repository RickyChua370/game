import { PARTIES, type PartyId } from '../data/parties';
import { STATES, type StateId } from '../data/states';
import { HQ_LEVELS } from '../data/progression';
import { BUILDINGS } from '../data/buildings';
import { freeContractors, freeSlot, type GameState } from './state';

export type StateStatus =
  | { kind: 'governing' }
  | { kind: 'linked'; unlockLevel: number }
  | { kind: 'rival'; holder: PartyId }
  | { kind: 'federal-territory' };

export function stateStatus(g: GameState, id: StateId): StateStatus {
  const party = PARTIES[g.partyId];
  if (party.homeState === id) return { kind: 'governing' };
  const link = party.linkedStates.find((l) => l.id === id);
  if (link) {
    return link.unlockLevel <= g.hqLevel ? { kind: 'governing' } : { kind: 'linked', unlockLevel: link.unlockLevel };
  }
  const info = STATES[id];
  if (info.kind === 'federal-territory' || !info.startingHolder) return { kind: 'federal-territory' };
  return { kind: 'rival', holder: info.startingHolder };
}

/** Mock seat split for the prototype. Real numbers come from the simulation later. */
export function seatSplit(g: GameState, id: StateId) {
  const info = STATES[id];
  const status = stateStatus(g, id);
  const dun = info.dunSeats ?? 0;
  const share = status.kind === 'governing' ? 0.61 : status.kind === 'linked' ? 0.45 : 0.08;
  return {
    dunYours: Math.round(dun * share),
    dunTotal: dun,
    parlYours: Math.round(info.parlSeats * (status.kind === 'federal-territory' ? 0.3 : share)),
    parlTotal: info.parlSeats,
  };
}

/** Money is stored in RM million. Small amounts show in thousands (RM 12k). */
export const formatRM = (m: number) => {
  if (Math.abs(m) < 1) return `RM ${Math.round(m * 1000)}k`;
  return `RM ${m >= 1000 ? (m / 1000).toFixed(2) + 'b' : m.toFixed(m < 100 ? 1 : 0) + 'm'}`;
};

/** A time in quarters, shown in months: "about 2 months". */
export const formatMonths = (quarters: number) => {
  const months = Math.max(1, Math.ceil(quarters * 3 - 0.05));
  return `${months} mo`;
};

export const fill = (text: string, g: GameState, towns: Record<string, string>) => {
  const p = PARTIES[g.partyId];
  return text
    .replaceAll('{home}', STATES[p.homeState].name)
    .replaceAll('{town2}', towns[p.secondTown])
    .replaceAll('{town}', towns[p.homeTown]);
};

export const TOWN_NAMES: Record<string, string> = {
  'kangar': 'Kangar', 'alor-setar': 'Alor Setar', 'george-town': 'George Town', 'ipoh': 'Ipoh',
  'kota-bharu': 'Kota Bharu', 'pasir-mas': 'Pasir Mas', 'kuala-terengganu': 'Kuala Terengganu',
  'kuantan': 'Kuantan', 'shah-alam': 'Shah Alam', 'klang': 'Klang', 'seremban': 'Seremban',
  'melaka': 'Melaka', 'johor-bahru': 'Johor Bahru', 'kuching': 'Kuching', 'miri': 'Miri',
  'kota-kinabalu': 'Kota Kinabalu', 'sandakan': 'Sandakan', 'kemaman': 'Kemaman', 'muar': 'Muar',
};

/** The player's title. At Level 3 it is the head of the home state's government. */
export function roleTitle(g: GameState) {
  const lvl = HQ_LEVELS.find((l) => l.level === g.hqLevel)!;
  const town = TOWN_NAMES[PARTIES[g.partyId].homeTown];
  if (g.hqLevel === 1) return `Branch leader, ${town}`;
  if (g.hqLevel === 2) return `ADUN for ${town}`;
  if (g.hqLevel !== 3) return lvl.role;
  const home = PARTIES[g.partyId].homeState;
  if (home === 'sarawak') return 'Premier of Sarawak';
  if (home === 'sabah' || home === 'penang' || home === 'melaka') return `Ketua Menteri of ${STATES[home].name}`;
  return `Menteri Besar of ${STATES[home].name}`;
}

/**
 * Red badge counts on the dock: things waiting for the player.
 * aduan: complaints nobody is working on. inbox: unread reports and events waiting for a decision.
 * build: idle contractors, counted only when something is affordable and has a free plot.
 */
export function pending(g: GameState) {
  if (g.mode === 'campaign') {
    return { aduan: g.complaints.filter((c) => !c.job).length, build: 0, inbox: g.unread };
  }
  const idle = freeContractors(g);
  const canBuild = BUILDINGS.some((b) => b.unlockLevel <= g.hqLevel && b.cost <= g.treasury && freeSlot(g, b.id) >= 0);
  return { aduan: 0, build: canBuild ? idle : 0, inbox: g.inbox.length + (g.raidActive ? 1 : 0) + g.unread };
}
