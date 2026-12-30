// Core game types and the helpers every mode shares: effects, the reason log, and quarter reports.
import type { Effects } from '../data/events';
import type { ComplaintKind, FixMethod } from '../data/level1';
import { METRICS, type MetricId } from '../data/metrics';
import type { PartyId } from '../data/parties';
import { HQ_LEVELS } from '../data/progression';
import type { Quest } from '../data/quests';
import type { StateId } from '../data/states';
import type { Speed } from '../data/clock';
import type { CoachId, Lang, Speaker, Text, VisionId } from '../data/story';
import type { Community, Gender } from '../data/communities';

export type Zoom = 'country' | 'state';
export type Overlay = 'normal' | 'support' | 'ppk' | 'flood';
/** The one side menu that can be open at a time. */
export type Panel = 'aduan' | 'build' | 'inbox' | 'details' | 'vision';
/** campaign: the real game from Level 1. prototype: the old Level 3 screen, kept until Milestone 3. */
export type Mode = 'campaign' | 'prototype';

/** A building on the map: which type, and which plot it sits on. */
export interface Placed {
  buildingId: string;
  slot: number;
}

/** Times are in quarters. */
export interface Construction extends Placed {
  left: number;
  total: number;
}

export interface Story {
  /** opening scenes, then the tutorial, then the tape, then normal play. */
  phase: 'opening' | 'tutorial' | 'tape' | 'done';
  /** Page of the opening or the tape. */
  page: number;
  /** Tutorial step (index into TUTORIAL). */
  step: number;
  /** Replaying the tape from Vision 2050 during play. */
  replay: boolean;
  /** One-off coach lines already shown. */
  seen: CoachId[];
  struggles: number;
  lastStruggleQ: number;
  /** Happiness is below the struggle line; resets once it recovers. */
  low: boolean;
  /** Story choices the player made, by scene id. */
  choices: Record<string, number>;
}

export interface Coach {
  key: number;
  id: CoachId;
  who: Speaker;
  lines: Text[];
  /** Complaint to point at on the map. */
  complaint?: number;
}

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'bad';
}

export interface Clock {
  /** Quarters since Q1 of the start year. */
  quarter: number;
  /** Game seconds into the current quarter. */
  elapsed: number;
  speed: Speed;
  paused: boolean;
  /** Real seconds per quarter at 1×. Set by level, unless fixedTick. */
  tickSeconds: number;
  /** True when ?tick=N set the quarter length for testing: levels don't change it. */
  fixedTick: boolean;
}

export interface Job {
  method: FixMethod;
  left: number;
  total: number;
}

export interface Complaint {
  id: number;
  kind: ComplaintKind;
  place: string;
  /** Index into the map spots around the home town. */
  spot: number;
  /** Quarters it has been open. */
  age: number;
  /** The problem got worse once from being left too long (see ComplaintDef.worsens). */
  escalated: boolean;
  job: Job | null;
  /** Arrived during this quarter: it starts ageing at the next quarter end, not this one. */
  fresh?: boolean;
}

/** Numbers that the report explains. */
export type LedgerKey = 'treasury' | 'capital' | 'ppk' | MetricId;

export interface LedgerEntry {
  key: LedgerKey;
  delta: number;
  text: string;
}

export interface ReportLine {
  key: LedgerKey;
  from: number;
  to: number;
  reasons: { text: string; delta: number }[];
}

export interface Report {
  quarter: number;
  lines: ReportLine[];
  notes: string[];
}

export interface GameState {
  mode: Mode;
  partyId: PartyId;
  hqLevel: number;
  treasury: number; // RM million
  capital: number; // Political Capital
  capitalCap: number;
  uncollected: number; // RM million waiting at the home state (prototype)
  collectRate: number; // RM million per quarter (prototype)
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
  /** Quarters left to answer the raid. */
  raidLeft: number;
  builders: number;
  constructions: Construction[];
  quests: Quest[];
  toasts: Toast[];
  hqOpen: boolean;
  panel: Panel | null;

  clock: Clock;
  /** When this quarter's new complaints arrive, as fractions of the quarter (0 to 1), soonest first. */
  arrivals: number[];
  /** Complaints that arrived this quarter, for the quarterly report. */
  arrivalNotes: string[];
  seed: number;
  complaints: Complaint[];
  nextId: number;
  usedThisQuarter: { gotong: boolean; fundraiser: boolean; rep: boolean };
  stats: { fixed: number; councilFixed: number; gotongDone: number; escalatedFixed: number };
  /** Kinds of the last few new complaints, so the next ones differ. */
  recentKinds: ComplaintKind[];
  /** Quarters in a row that ended with Happiness at the goal threshold or more. */
  happyStreak: number;
  goalsDone: string[];
  ledger: LedgerEntry[];
  quarterStart: Partial<Record<LedgerKey, number>>;
  reports: Report[];
  unread: number;
  showReport: boolean;
  openComplaint: number | null;
  /** Character creation, shown before a new game starts. */
  intro: 'pick' | null;
  playerName: string;
  gender: Gender;
  community: Community;
  /** Dad's party, possibly renamed by the player. */
  partyName: string;
  /** The state the branch is in. */
  stateId: StateId;
  /** The name the player gave the rival, or '' for the suggested name. The rival is always a man. */
  rivalName: string;
  /** The party the rival joined: one of the other four, and the main opposition in the home state. */
  rivalPartyId: PartyId;
  /** The four computer-run parties, one in each of the other playable states. */
  stateHolders: Partial<Record<StateId, PartyId>>;
  /** Language of the story text. The rest of the interface is in English. */
  lang: Lang;
  story: Story;
  /** Mak Som or Aina speaking during play. Not saved. */
  coach: Coach | null;
  /** Quarters in a row each Vision 2050 goal has held at the threshold. */
  visionStreak: Partial<Record<VisionId, number>>;
  visionDone: VisionId[];
  levelUpOpen: boolean;
  menuOpen: boolean;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Money is RM million; round away float dust below RM 1. */
const money = (v: number) => Math.round(v * 1e6) / 1e6;

let toastId = 0;
export const withToast = (s: GameState, text: string, tone: Toast['tone'] = 'info'): GameState => ({
  ...s,
  toasts: [...s.toasts.slice(-2), { id: ++toastId, text, tone }],
});

export const storageCap = (s: GameState) => HQ_LEVELS.find((l) => l.level === s.hqLevel)!.storageCap;

export function ledgerValue(s: GameState, key: LedgerKey) {
  if (key === 'treasury') return s.treasury;
  if (key === 'capital') return s.capital;
  if (key === 'ppk') return s.ppk;
  return s.metrics[key];
}

/** Apply effects and log each change with a plain-language reason for the quarter report. */
export function applyEffects(s: GameState, e: Effects, reason: string): GameState {
  const metrics = { ...s.metrics };
  const ledger = [...s.ledger];
  for (const [id, delta] of Object.entries(e.metrics ?? {})) {
    if (!delta) continue;
    const def = METRICS.find((m) => m.id === id)!;
    metrics[id as MetricId] = clamp(+(metrics[id as MetricId] + delta).toFixed(1), def.min, def.max);
    ledger.push({ key: id as MetricId, delta, text: reason });
  }
  if (e.treasury) ledger.push({ key: 'treasury', delta: e.treasury, text: reason });
  if (e.capital) ledger.push({ key: 'capital', delta: e.capital, text: reason });
  if (e.ppk) ledger.push({ key: 'ppk', delta: e.ppk, text: reason });
  return {
    ...s,
    metrics,
    ledger,
    treasury: money(clamp(s.treasury + (e.treasury ?? 0), 0, storageCap(s))),
    capital: clamp(s.capital + (e.capital ?? 0), 0, s.capitalCap),
    ppk: clamp(s.ppk + (e.ppk ?? 0), 0, 100),
  };
}

const REPORT_KEYS: LedgerKey[] = ['treasury', 'capital', 'happiness', 'corruption', 'ppk', 'unemployment', 'gdpGrowth', 'inflation', 'cohesion', 'debt', 'ringgit'];

/** Political Capital and the enemy (PMB) both arrive at Level 2, so they stay hidden before then. */
const KEY_UNLOCK: Partial<Record<LedgerKey, number>> = { capital: 2, ppk: 2 };
const keyShown = (s: GameState, key: LedgerKey) => s.mode === 'prototype' || s.hqLevel >= (KEY_UNLOCK[key] ?? 1);

/** Turn the quarter's log into a report. Reasons always add up to the change shown. */
export function buildReport(s: GameState, notes: string[]): Report {
  const lines: ReportLine[] = [];
  for (const key of REPORT_KEYS) {
    if (!keyShown(s, key)) continue;
    const entries = s.ledger.filter((l) => l.key === key);
    const from = s.quarterStart[key] ?? ledgerValue(s, key);
    const to = ledgerValue(s, key);
    if (entries.length === 0 && Math.abs(to - from) < 1e-9) continue;
    const merged: { text: string; delta: number }[] = [];
    for (const e of entries) {
      const same = merged.find((m) => m.text === e.text);
      if (same) same.delta += e.delta;
      else merged.push({ text: e.text, delta: e.delta });
    }
    const rest = to - from - merged.reduce((a, m) => a + m.delta, 0);
    if (Math.abs(rest) > 1e-6) merged.push({ text: 'Hit the limit', delta: rest });
    lines.push({ key, from, to, reasons: merged.filter((m) => Math.abs(m.delta) > 1e-9) });
  }
  return { quarter: s.clock.quarter, lines, notes };
}

export function snapshot(s: GameState): Partial<Record<LedgerKey, number>> {
  return Object.fromEntries(REPORT_KEYS.map((k) => [k, ledgerValue(s, k)]));
}

/** Contractors not busy on a job. */
export function freeContractors(s: GameState) {
  const busy = s.mode === 'campaign'
    ? s.complaints.filter((c) => c.job?.method === 'contractor').length
    : s.constructions.length;
  return Math.max(0, s.builders - busy);
}

/** The clock stops while the player is deciding something. */
export const decisionOpen = (s: GameState) =>
  s.activeEvent !== null || s.openComplaint !== null || s.intro !== null || s.levelUpOpen
  || (s.mode === 'campaign' && (s.story.phase !== 'done' || s.story.replay));
