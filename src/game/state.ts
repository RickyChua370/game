import { BUILDINGS } from '../data/buildings';
import { quarterSecondsFor, type Speed } from '../data/clock';
import { EVENTS, type Effects } from '../data/events';
import { k, L1, type FixMethod } from '../data/level1';
import type { MetricId } from '../data/metrics';
import { PARTIES, PARTY_LIST, type PartyId } from '../data/parties';
import { QUESTS } from '../data/quests';
import { STATE_MAPS } from '../data/stateMaps';
import { HOME_STATE_LIST, type HomeStateId, type StateId } from '../data/states';
import {
  applyEffects, buildReport, decisionOpen, freeContractors, snapshot, storageCap, withToast,
  type Construction, type GameState, type Overlay, type Panel, type Toast, type Zoom,
} from './core';
import { arriveComplaints, endQuarterL1, fixComplaint, fundraiser, latchGoals, levelReady, progressJobs, scheduleArrivals, startingComplaints } from './level1';
import type { Lang } from '../data/story';
import type { Community, Gender } from '../data/communities';
import { nextRandom } from './rng';
import { afterAction, guardOpen, newStory, playTape, storyChoose, storyNext, storySkip } from './story';
import { updateVision } from './vision';

export * from './core';

// Same opening values for every party at Level 1. Regions start to differ at Level 3.
const BASE_METRICS: Record<MetricId, number> = {
  happiness: L1.startHappiness, corruption: 35, unemployment: 3.4, gdpGrowth: 4.5, inflation: 2.0, cohesion: 60, debt: 64, ringgit: 4.4,
};

export interface NewCharacter {
  name: string;
  gender: Gender;
  community: Community;
  partyId: PartyId;
  /** Dad's party, possibly renamed. */
  partyName?: string;
  stateId: HomeStateId;
  lang: Lang;
}

/** The rival's new party, and which computer party holds which other state. All from the seed. */
function drawRival(seed: number, partyId: PartyId, stateId: HomeStateId) {
  const r1 = nextRandom(seed);
  const r2 = nextRandom(r1.seed);
  const others = PARTY_LIST.filter((p) => p.id !== partyId).map((p) => p.id);
  const rivalPartyId = others[Math.floor(r1.value * others.length)];
  // Shuffle the remaining parties over the remaining home states.
  const rest = others.filter((id) => id !== rivalPartyId || true);
  const order = [...rest];
  let rseed = r2.seed;
  for (let i = order.length - 1; i > 0; i--) {
    const r = nextRandom(rseed);
    rseed = r.seed;
    const j = Math.floor(r.value * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const stateHolders: Partial<Record<StateId, PartyId>> = {};
  HOME_STATE_LIST.filter((id) => id !== stateId).forEach((id, i) => { stateHolders[id] = order[i]; });
  return { rivalPartyId, stateHolders };
}

function common(partyId: PartyId, tick: number | undefined, level: number, seed: number, name = '', lang: Lang = 'en', stateId: HomeStateId = 'selangor') {
  return {
    partyId,
    playerName: cleanName(name),
    lang,
    gender: 'm' as Gender,
    community: 'malay' as Community,
    partyName: PARTIES[partyId].name,
    stateId,
    rivalName: '',
    rivalPartyId: PARTY_LIST.find((p) => p.id !== partyId)!.id,
    stateHolders: {},
    coach: null,
    visionStreak: {},
    visionDone: [],
    arrivals: [],
    arrivalNotes: [],
    capitalCap: 100,
    selected: stateId,
    zoom: 'state' as Zoom,
    overlay: 'normal' as Overlay,
    district: null,
    activeEvent: null,
    toasts: [],
    hqOpen: false,
    panel: null,
    clock: { quarter: 0, elapsed: 0, speed: 1 as Speed, paused: true, tickSeconds: tick ?? quarterSecondsFor(level), fixedTick: tick !== undefined },
    seed,
    nextId: 10,
    usedThisQuarter: { gotong: false, fundraiser: false, rep: false },
    stats: { fixed: 0, councilFixed: 0, gotongDone: 0, escalatedFixed: 0 },
    recentKinds: [],
    happyStreak: 0,
    goalsDone: [],
    ledger: [],
    reports: [],
    unread: 0,
    showReport: false,
    openComplaint: null,
    levelUpOpen: false,
    menuOpen: false,
  };
}

/** The fixed quarter length from ?tick=N, if any. */
const fixedTick = (s: GameState) => (s.clock.fixedTick ? s.clock.tickSeconds : undefined);

/** The clock at a new level: the quarter length follows the level, keeping how far into the quarter we are. */
export function retime(clock: GameState['clock'], level: number): GameState['clock'] {
  if (clock.fixedTick) return clock;
  const tickSeconds = quarterSecondsFor(level);
  return { ...clock, tickSeconds, elapsed: (clock.elapsed / clock.tickSeconds) * tickSeconds };
}

/** Trim and shorten a typed name. React escapes it when shown. Party names can be longer, to fit "Parti X Y". */
export const cleanName = (name: string, max = 24) => name.replace(/\s+/g, ' ').trim().slice(0, max);

/** A new game: character creation, the opening story, then Level 1 as branch leader in the home town. */
/** tick fixes the seconds per quarter (tests and ?tick=N); without it the quarter length follows the level. */
export function newCampaign(c: NewCharacter, tick?: number, seed = 20260101): GameState {
  const rival = drawRival(seed, c.partyId, c.stateId);
  const s: GameState = {
    ...common(c.partyId, tick, 1, seed, c.name, c.lang, c.stateId),
    gender: c.gender,
    community: c.community,
    partyName: cleanName(c.partyName ?? '', 30) || PARTIES[c.partyId].name,
    ...rival,
    story: newStory('opening'),
    mode: 'campaign',
    hqLevel: 1,
    treasury: k(L1.startFunds),
    capital: 0,
    uncollected: 0,
    collectRate: 0,
    collectCap: 0,
    metrics: { ...BASE_METRICS },
    ppk: 0,
    built: [],
    inbox: [],
    raidActive: false,
    raidLeft: 0,
    builders: L1.contractors,
    constructions: [],
    quests: [],
    complaints: startingComplaints(),
    quarterStart: {},
    intro: null,
  };
  // The first quarter gets new complaints too, so there is more to do once the tutorial ends.
  return scheduleArrivals({ ...s, quarterStart: snapshot(s) });
}

// The old Level 3 screen. Kept playable from the menu until Milestone 3 replaces it.
const PROTO: Record<PartyId, { treasury: number; rate: number; metrics: Partial<Record<MetricId, number>>; ppk: number }> = {
  jambatan: { treasury: 186, rate: 27, ppk: 24, metrics: { happiness: 62 } },
  tunas: { treasury: 150, rate: 22, ppk: 27, metrics: { happiness: 57 } },
  akar: { treasury: 70, rate: 11, ppk: 31, metrics: { happiness: 66 } },
  pelita: { treasury: 240, rate: 31, ppk: 18, metrics: { happiness: 63 } },
  benteng: { treasury: 95, rate: 18, ppk: 26, metrics: { happiness: 51 } },
};

export function newPrototype(partyId: PartyId, tick?: number): GameState {
  const p = PROTO[partyId];
  const s: GameState = {
    ...common(partyId, tick, 3, 7),
    mode: 'prototype',
    hqLevel: 3,
    treasury: p.treasury,
    capital: 42,
    uncollected: 9,
    collectRate: p.rate,
    collectCap: 40,
    metrics: { ...BASE_METRICS, ...p.metrics },
    ppk: p.ppk,
    built: [],
    inbox: ['flash-flood', 'developer-gift'],
    raidActive: true,
    raidLeft: 0.6,
    builders: 2,
    constructions: [{ buildingId: 'flood', slot: 0, left: 0.8, total: 1 }],
    quests: QUESTS.map((q) => ({ ...q })),
    complaints: [],
    quarterStart: {},
    intro: null,
    story: newStory('done'),
    clock: { quarter: 0, elapsed: 0, speed: 1, paused: false, tickSeconds: tick ?? quarterSecondsFor(3), fixedTick: tick !== undefined },
  };
  return { ...s, quarterStart: snapshot(s) };
}

export type Action =
  | { type: 'time'; dt: number }
  | { type: 'togglePause' }
  | { type: 'setSpeed'; speed: Speed }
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
  | { type: 'claimQuest'; id: string }
  | { type: 'openComplaint'; id: number }
  | { type: 'closeComplaint' }
  | { type: 'fix'; id: number; method: FixMethod }
  | { type: 'fundraiser' }
  | { type: 'levelUp' }
  | { type: 'closeLevelUp' }
  | { type: 'dismissReport' }
  | { type: 'hideReport' }
  | { type: 'toggleMenu' }
  | { type: 'showPicker' }
  | { type: 'newGame'; character: NewCharacter; seed: number }
  | { type: 'storyChoose'; index: number }
  | { type: 'setLang'; lang: Lang }
  | { type: 'setRivalName'; name: string }
  | { type: 'storyNext' }
  | { type: 'storySkip' }
  | { type: 'playTape' }
  | { type: 'dismissCoach' }
  | { type: 'startPlaying' }
  | { type: 'loadPrototype'; partyId: PartyId }
  | { type: 'loadState'; state: GameState }
  | { type: 'escape' };

export const FAST_TRACK_COST = 5;

/** The opening and the tutorial happen before the clock starts. */
const storyHoldsClock = (s: GameState) => s.mode === 'campaign' && s.story.phase !== 'done';

/** Move timers forward by part of a quarter. */
function progress(s: GameState, frac: number): GameState {
  if (s.mode === 'campaign') return progressJobs(arriveComplaints(s), frac);
  let next: GameState = {
    ...s,
    uncollected: Math.min(s.collectCap, s.uncollected + s.collectRate * frac),
    constructions: s.constructions.map((c) => ({ ...c, left: c.left - frac })),
    raidLeft: s.raidActive ? Math.max(0, s.raidLeft - frac) : s.raidLeft,
  };
  for (const c of next.constructions.filter((x) => x.left <= 1e-9)) next = completeBuild(next, c);
  if (next.raidActive && next.raidLeft <= 0) {
    const ignore = EVENTS['ppk-fake-news'].choices.at(-1)!;
    next = withToast(
      { ...applyEffects(next, ignore.effects, 'PMB raid left unanswered'), raidActive: false },
      'You did not respond to the PMB raid. The rumour spread unchecked.',
      'bad',
    );
  }
  return next;
}

/** The end of a quarter: the world moves, then a report explains what changed. */
export function endQuarter(s0: GameState): GameState {
  let s = s0;
  let notes: string[] = [];
  if (s.mode === 'campaign') {
    ({ s, notes } = endQuarterL1(s));
    s = updateVision(s);
  }
  const report = buildReport(s, notes);
  const next: GameState = {
    ...s,
    clock: { ...s.clock, quarter: s.clock.quarter + 1 },
    ledger: [],
    reports: [report, ...s.reports].slice(0, 8),
    unread: s.unread + 1,
    showReport: true,
  };
  return { ...next, quarterStart: snapshot(next) };
}

/** Advance the clock by dt real seconds. Stops for pauses and open decisions. */
export function advanceTime(s: GameState, dt: number): GameState {
  if (s.clock.paused || decisionOpen(s) || dt <= 0) return s;
  let left = dt * s.clock.speed;
  let next = s;
  // Step quarter by quarter so a long dt can't skip an end-of-quarter.
  while (left > 0) {
    const room = next.clock.tickSeconds - next.clock.elapsed;
    const step = Math.min(left, room);
    next = progress({ ...next, clock: { ...next.clock, elapsed: next.clock.elapsed + step } }, step / next.clock.tickSeconds);
    left -= step;
    if (next.clock.elapsed >= next.clock.tickSeconds - 1e-9) {
      next = endQuarter({ ...next, clock: { ...next.clock, elapsed: 0 } });
    }
  }
  return next;
}

function inner(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'time':
      return advanceTime(s, a.dt);
    case 'togglePause':
      if (storyHoldsClock(s)) return withToast(s, 'The clock starts after the tutorial.');
      return { ...s, clock: { ...s.clock, paused: !s.clock.paused } };
    case 'setSpeed':
      if (storyHoldsClock(s)) return { ...s, clock: { ...s.clock, speed: a.speed } };
      return { ...s, clock: { ...s.clock, speed: a.speed, paused: false } };
    case 'collect': {
      const room = storageCap(s) - s.treasury;
      const amount = Math.min(room, s.uncollected);
      if (amount <= 0) return withToast(s, 'Treasury is full. Upgrade Party HQ for more storage.', 'bad');
      return { ...applyEffects(s, { treasury: amount }, 'State revenue collected'), uncollected: s.uncollected - amount };
    }
    case 'select':
      return { ...s, selected: a.id, panel: s.zoom === 'country' ? 'details' : s.panel };
    case 'setZoom':
      return {
        ...s, zoom: a.zoom, district: null,
        selected: a.zoom === 'state' ? s.stateId : s.selected,
        panel: a.zoom === 'country' ? 'details' : s.panel === 'details' ? null : s.panel,
      };
    case 'setOverlay':
      return { ...s, overlay: a.overlay };
    case 'selectDistrict':
      return { ...s, district: a.id === s.district ? null : a.id };
    case 'openEvent':
      return { ...s, activeEvent: { id: a.id, chosen: null } };
    case 'choose': {
      if (!s.activeEvent || s.activeEvent.chosen !== null) return s;
      const ev = EVENTS[s.activeEvent.id];
      const choice = ev.choices[a.index];
      if ((choice.cost?.treasury ?? 0) > s.treasury) return withToast(s, 'Not enough money in the treasury.', 'bad');
      if ((choice.cost?.capital ?? 0) > s.capital) return withToast(s, 'Not enough Political Capital.', 'bad');
      const applied = applyEffects(s, choice.effects, `${ev.title.replace(/\{.*?\}/g, '').trim()}: ${choice.label.toLowerCase()}`);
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
      if (freeContractors(s) <= 0) return withToast(s, 'All contractors are busy.', 'bad');
      if (b.cost > s.treasury) return withToast(s, `Need RM ${b.cost}m to build ${b.name}.`, 'bad');
      const slot = freeSlot(s, b.id);
      if (slot < 0) return withToast(s, `No free plots left for ${b.name} in this state.`, 'bad');
      const next = applyEffects(s, { treasury: -b.cost }, `Started building: ${b.name}`);
      return withToast(
        { ...next, constructions: [...next.constructions, { buildingId: b.id, slot, left: 1, total: 1 }] },
        `Construction started: ${b.name}`,
        'good',
      );
    }
    case 'fastTrack': {
      if (s.capital < FAST_TRACK_COST) return withToast(s, 'Not enough Political Capital to fast-track.', 'bad');
      const c = s.constructions[a.index];
      return completeBuild(applyEffects(s, { capital: -FAST_TRACK_COST }, `Fast-tracked: ${BUILDINGS.find((b) => b.id === c.buildingId)!.name}`), c);
    }
    case 'toast':
      return withToast(s, a.text, a.tone);
    case 'dismissToast':
      return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) };
    case 'toggleHq':
      return { ...s, hqOpen: !s.hqOpen, menuOpen: false };
    case 'closeHq':
      return { ...s, hqOpen: false };
    case 'togglePanel':
      return {
        ...s,
        panel: s.panel === a.panel ? null : a.panel,
        menuOpen: false,
        unread: a.panel === 'inbox' ? 0 : s.unread,
        showReport: a.panel === 'inbox' ? false : s.showReport,
      };
    case 'closePanel':
      return { ...s, panel: null };
    case 'claimQuest': {
      const q = s.quests.find((x) => x.id === a.id);
      if (!q || q.claimed || q.progress < q.goal) return s;
      const next = applyEffects({ ...s, quests: s.quests.map((x) => (x === q ? { ...x, claimed: true } : x)) }, q.effects, `Mission reward: ${q.title}`);
      return withToast(next, `Reward claimed: ${q.reward}`, 'good');
    }
    case 'openComplaint':
      return guardOpen(s, a.id) ?? { ...s, openComplaint: a.id, menuOpen: false };
    case 'closeComplaint':
      return { ...s, openComplaint: null };
    case 'fix':
      return fixComplaint(s, a.id, a.method);
    case 'fundraiser':
      return fundraiser(s);
    case 'levelUp':
      if (!levelReady(s)) return s;
      return { ...s, hqLevel: 2, levelUpOpen: true, panel: null, clock: retime(s.clock, 2) };
    case 'closeLevelUp':
      return { ...s, levelUpOpen: false };
    case 'dismissReport':
      return { ...s, showReport: false, unread: Math.max(0, s.unread - 1) };
    case 'hideReport':
      return { ...s, showReport: false };
    case 'toggleMenu':
      return { ...s, menuOpen: !s.menuOpen };
    case 'showPicker':
      return { ...s, intro: 'pick', menuOpen: false, panel: null, hqOpen: false };
    case 'newGame':
      return newCampaign(a.character, fixedTick(s), a.seed);
    case 'storyChoose':
      return storyChoose(s, a.index);
    case 'startPlaying':
      // Skips the whole story. Used by tests and old saves.
      return { ...s, intro: null, story: { ...s.story, phase: 'done', replay: false }, clock: { ...s.clock, paused: false } };
    case 'setLang':
      return { ...s, lang: a.lang };
    case 'setRivalName':
      // Kept as typed so spaces survive while typing; trimmed by rivalName() and on save load.
      return { ...s, rivalName: a.name.replace(/\s+/g, ' ').trimStart().slice(0, 24) };
    case 'storyNext':
      return storyNext(s);
    case 'storySkip':
      return storySkip(s);
    case 'playTape':
      return playTape(s);
    case 'dismissCoach':
      return { ...s, coach: null };
    case 'loadPrototype':
      return newPrototype(a.partyId, fixedTick(s));
    case 'loadState':
      return a.state;
    case 'escape':
      // Close the topmost layer only.
      if (s.menuOpen) return { ...s, menuOpen: false };
      if (s.openComplaint !== null) return { ...s, openComplaint: null };
      if (s.activeEvent) return inner(s, { type: 'closeEvent' });
      if (s.levelUpOpen) return { ...s, levelUpOpen: false };
      if (s.hqOpen) return { ...s, hqOpen: false };
      return { ...s, panel: null };
  }
}

export function reducer(s: GameState, a: Action): GameState {
  const next = inner(s, a);
  return next.mode === 'campaign' && next !== s ? afterAction(s, latchGoals(next)) : next;
}

/** First plot for this building type that is not built on or under construction. -1 if none. */
export function freeSlot(s: GameState, buildingId: string) {
  const slots = STATE_MAPS[s.stateId]?.slots[buildingId] ?? [];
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
    `${b.name} finished`,
  );
  return withToast(next, `${b.name} complete!`, 'good');
}
