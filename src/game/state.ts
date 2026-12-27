import { BUILDINGS } from '../data/buildings';
import { EVENTS, type Effects } from '../data/events';
import { METRICS, type MetricId } from '../data/metrics';
import { PARTIES, type PartyId } from '../data/parties';
import { HQ_LEVELS } from '../data/progression';
import { QUESTS, type Quest } from '../data/quests';
import { STATE_MAPS } from '../data/stateMaps';
import type { StateId } from '../data/states';

export type Zoom = 'country' | 'state';
export type Overlay = 'normal' | 'support' | 'ppk' | 'flood';
/** The one side menu that can be open at a time. */
export type Panel = 'missions' | 'build' | 'inbox' | 'state';

/** A building on the map: which type, and which plot it sits on. */
export interface Placed {
  buildingId: string;
  slot: number;
}

export interface Construction extends Placed {
  secondsLeft: number;
  total: number;
}

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'bad';
}

export interface GameState {
  partyId: PartyId;
  hqLevel: number;
  treasury: number; // RM million
  capital: number; // Political Capital
  capitalCap: number;
  uncollected: number; // RM million waiting at the home state
  collectRate: number; // RM million per second (sped up for the prototype)
  collectCap: number;
  metrics: Record<MetricId, number>;
  ppk: number; // enemy influence, %
  selected: StateId;
  zoom: Zoom;
  overlay: Overlay;
  district: string | null;
  built: Placed[];
  inbox: string[];
  activeEvent: { id: string; chosen: number | null } | null;
  raidActive: boolean;
  raidSecondsLeft: number;
  builders: number;
  constructions: Construction[];
  quests: Quest[];
  toasts: Toast[];
  hqOpen: boolean;
  panel: Panel | null;
}

const START: Record<PartyId, {
  treasury: number; rate: number; metrics: Record<MetricId, number>; ppk: number;
}> = {
  pakat: {
    treasury: 186, rate: 0.6, ppk: 24,
    metrics: { happiness: 62, corruption: 31, unemployment: 3.1, gdpGrowth: 5.4, inflation: 2.0, cohesion: 58, debt: 64, ringgit: 4.4 },
  },
  baris: {
    treasury: 150, rate: 0.5, ppk: 27,
    metrics: { happiness: 57, corruption: 44, unemployment: 3.4, gdpGrowth: 5.9, inflation: 2.2, cohesion: 60, debt: 64, ringgit: 4.4 },
  },
  perikanan: {
    treasury: 70, rate: 0.25, ppk: 31,
    metrics: { happiness: 66, corruption: 35, unemployment: 4.2, gdpGrowth: 3.6, inflation: 1.9, cohesion: 52, debt: 64, ringgit: 4.4 },
  },
  gps: {
    treasury: 240, rate: 0.7, ppk: 18,
    metrics: { happiness: 63, corruption: 38, unemployment: 3.6, gdpGrowth: 4.1, inflation: 1.8, cohesion: 71, debt: 64, ringgit: 4.4 },
  },
  grs: {
    treasury: 95, rate: 0.4, ppk: 26,
    metrics: { happiness: 51, corruption: 47, unemployment: 6.1, gdpGrowth: 3.2, inflation: 1.9, cohesion: 63, debt: 64, ringgit: 4.4 },
  },
};

export function initialState(partyId: PartyId): GameState {
  const s = START[partyId];
  return {
    partyId,
    hqLevel: 3,
    treasury: s.treasury,
    capital: 42,
    capitalCap: 100,
    uncollected: 9,
    collectRate: s.rate,
    collectCap: 40,
    metrics: { ...s.metrics },
    ppk: s.ppk,
    selected: PARTIES[partyId].homeState,
    zoom: 'state',
    overlay: 'normal',
    district: null,
    built: [],
    inbox: ['flash-flood', 'developer-gift'],
    activeEvent: null,
    raidActive: true,
    raidSecondsLeft: 1 * 3600 + 45 * 60 + 12,
    builders: 2,
    constructions: [{ buildingId: 'flood', slot: 0, secondsLeft: 3 * 3600 + 20 * 60, total: 4 * 3600 }],
    quests: QUESTS.map((q) => ({ ...q })),
    toasts: [],
    hqOpen: false,
    panel: null,
  };
}

export type Action =
  | { type: 'tick' }
  | { type: 'collect' }
  | { type: 'select'; id: StateId }
  | { type: 'setZoom'; zoom: Zoom }
  | { type: 'setOverlay'; overlay: Overlay }
  | { type: 'selectDistrict'; id: string | null }
  | { type: 'openEvent'; id: string }
  | { type: 'choose'; index: number }
  | { type: 'closeEvent' }
  | { type: 'build'; buildingId: string }
  | { type: 'fastTrack'; index: number }
  | { type: 'toast'; text: string; tone?: Toast['tone'] }
  | { type: 'dismissToast'; id: number }
  | { type: 'toggleHq' }
  | { type: 'closeHq' }
  | { type: 'togglePanel'; panel: Panel }
  | { type: 'closePanel' }
  | { type: 'escape' }
  | { type: 'claimQuest'; id: string }
  | { type: 'setParty'; partyId: PartyId };

let toastId = 0;
const withToast = (s: GameState, text: string, tone: Toast['tone'] = 'info'): GameState => ({
  ...s,
  toasts: [...s.toasts.slice(-2), { id: ++toastId, text, tone }],
});

export const storageCap = (s: GameState) =>
  HQ_LEVELS.find((l) => l.level === s.hqLevel)!.storageCap;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function applyEffects(s: GameState, e: Effects): GameState {
  const metrics = { ...s.metrics };
  for (const [id, delta] of Object.entries(e.metrics ?? {})) {
    const def = METRICS.find((m) => m.id === id)!;
    metrics[id as MetricId] = clamp(+(metrics[id as MetricId] + delta!).toFixed(1), def.min, def.max);
  }
  return {
    ...s,
    metrics,
    treasury: clamp(s.treasury + (e.treasury ?? 0), 0, storageCap(s)),
    capital: clamp(s.capital + (e.capital ?? 0), 0, s.capitalCap),
    ppk: clamp(s.ppk + (e.ppk ?? 0), 0, 100),
  };
}

export const FAST_TRACK_COST = 5;

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'tick': {
      let next: GameState = {
        ...s,
        uncollected: Math.min(s.collectCap, s.uncollected + s.collectRate),
        raidSecondsLeft: Math.max(0, s.raidSecondsLeft - 1),
        constructions: s.constructions.map((c) => ({ ...c, secondsLeft: c.secondsLeft - 1 })),
      };
      for (const c of next.constructions.filter((c) => c.secondsLeft <= 0)) next = completeBuild(next, c);
      if (s.raidActive && next.raidSecondsLeft === 0) {
        const ignore = EVENTS['ppk-fake-news'].choices.at(-1)!;
        next = withToast(
          { ...applyEffects(next, ignore.effects), raidActive: false },
          'You did not respond to the PPK raid. The rumour spread unchecked.',
          'bad',
        );
      }
      return next;
    }
    case 'collect': {
      const room = storageCap(s) - s.treasury;
      const amount = Math.min(room, s.uncollected);
      if (amount <= 0) return withToast(s, 'Treasury is full. Upgrade Party HQ for more storage.', 'bad');
      return { ...s, treasury: s.treasury + amount, uncollected: s.uncollected - amount };
    }
    case 'select':
      return { ...s, selected: a.id, panel: s.zoom === 'country' ? 'state' : s.panel };
    case 'setZoom':
      return {
        ...s, zoom: a.zoom, district: null,
        selected: a.zoom === 'state' ? PARTIES[s.partyId].homeState : s.selected,
        panel: a.zoom === 'country' ? 'state' : s.panel === 'state' ? null : s.panel,
      };
    case 'setOverlay':
      return { ...s, overlay: a.overlay };
    case 'selectDistrict':
      return { ...s, district: a.id === s.district ? null : a.id };
    case 'openEvent':
      return { ...s, activeEvent: { id: a.id, chosen: null } };
    case 'choose': {
      if (!s.activeEvent || s.activeEvent.chosen !== null) return s;
      const choice = EVENTS[s.activeEvent.id].choices[a.index];
      if ((choice.cost?.treasury ?? 0) > s.treasury) return withToast(s, 'Not enough money in the treasury.', 'bad');
      if ((choice.cost?.capital ?? 0) > s.capital) return withToast(s, 'Not enough Political Capital.', 'bad');
      const applied = applyEffects(s, choice.effects);
      return { ...applied, activeEvent: { ...s.activeEvent, chosen: a.index } };
    }
    case 'closeEvent': {
      if (!s.activeEvent) return s;
      const resolved = s.activeEvent.chosen !== null ? s.activeEvent.id : null;
      return {
        ...s,
        activeEvent: null,
        inbox: s.inbox.filter((id) => id !== resolved),
        raidActive: resolved === 'ppk-fake-news' ? false : s.raidActive,
      };
    }
    case 'build': {
      const b = BUILDINGS.find((x) => x.id === a.buildingId)!;
      if (s.constructions.length >= s.builders) return withToast(s, 'All contractors are busy.', 'bad');
      if (b.cost > s.treasury) return withToast(s, `Need RM ${b.cost}m to build ${b.name}.`, 'bad');
      const slot = freeSlot(s, b.id);
      if (slot < 0) return withToast(s, `No free plots left for ${b.name} in this state.`, 'bad');
      const total = 2 * 3600;
      return withToast(
        { ...s, treasury: s.treasury - b.cost, constructions: [...s.constructions, { buildingId: b.id, slot, secondsLeft: total, total }] },
        `Construction started: ${b.name}`,
        'good',
      );
    }
    case 'fastTrack': {
      if (s.capital < FAST_TRACK_COST) return withToast(s, 'Not enough Political Capital to fast-track.', 'bad');
      const c = s.constructions[a.index];
      return completeBuild({ ...s, capital: s.capital - FAST_TRACK_COST }, c);
    }
    case 'toast':
      return withToast(s, a.text, a.tone);
    case 'dismissToast':
      return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) };
    case 'toggleHq':
      return { ...s, hqOpen: !s.hqOpen };
    case 'closeHq':
      return { ...s, hqOpen: false };
    case 'togglePanel':
      return { ...s, panel: s.panel === a.panel ? null : a.panel };
    case 'closePanel':
      return { ...s, panel: null };
    case 'escape':
      // Close the topmost layer only: event, then Party HQ, then the side menu.
      if (s.activeEvent) return reducer(s, { type: 'closeEvent' });
      if (s.hqOpen) return { ...s, hqOpen: false };
      return { ...s, panel: null };
    case 'claimQuest': {
      const q = s.quests.find((x) => x.id === a.id);
      if (!q || q.claimed || q.progress < q.goal) return s;
      const next = applyEffects({ ...s, quests: s.quests.map((x) => (x === q ? { ...x, claimed: true } : x)) }, q.effects);
      return withToast(next, `Reward claimed: ${q.reward}`, 'good');
    }
    case 'setParty':
      return initialState(a.partyId);
  }
}

/** First plot for this building type that is not built on or under construction. -1 if none. */
export function freeSlot(s: GameState, buildingId: string) {
  const slots = STATE_MAPS[PARTIES[s.partyId].homeState]?.slots[buildingId] ?? [];
  const used = new Set([...s.built, ...s.constructions].filter((p) => p.buildingId === buildingId).map((p) => p.slot));
  return slots.findIndex((_, i) => !used.has(i));
}

function completeBuild(s: GameState, c: Construction): GameState {
  const b = BUILDINGS.find((x) => x.id === c.buildingId)!;
  const quests = s.quests.map((q) =>
    q.id === 'ch3' && b.id === 'flood' ? { ...q, progress: Math.min(q.goal, q.progress + 1) } : q,
  );
  const gains: Record<string, Effects> = {
    flood: { metrics: { happiness: 1 } },
    pbt: { metrics: { happiness: 2 } },
    water: { metrics: { happiness: 2 } },
    housing: { metrics: { happiness: 3 } },
    industrial: { metrics: { gdpGrowth: 0.3, unemployment: -0.2, happiness: -1 } },
  };
  const next = applyEffects(
    { ...s, quests, constructions: s.constructions.filter((x) => x !== c), built: [...s.built, { buildingId: c.buildingId, slot: c.slot }] },
    gains[b.id] ?? {},
  );
  return withToast(next, `${b.name} complete!`, 'good');
}
