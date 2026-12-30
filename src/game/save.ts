// Saving to localStorage. Bump SAVE_VERSION whenever GameState changes shape.
import { quarterSecondsFor } from '../data/clock';
import type { GameState } from './core';
import { scheduleArrivals } from './level1';
import { PARTIES, type PartyId } from '../data/parties';
import type { HomeStateId } from '../data/states';
import { newStory } from './story';

export const SAVE_VERSION = 1;

// Parties before story v2: map old saves onto the new fictional parties and their old home states.
const OLD_PARTIES: Record<string, PartyId> = { pakat: 'jambatan', baris: 'benteng', perikanan: 'akar', gps: 'pelita', grs: 'tunas' };
const OLD_HOME: Record<string, HomeStateId> = { pakat: 'selangor', baris: 'johor', perikanan: 'kelantan', gps: 'sarawak', grs: 'sabah' };
export const SAVE_KEY = 'malaysia-2050/save';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** UI that should not survive a reload. */
const TRANSIENT = {
  toasts: [], panel: null, hqOpen: false, openComplaint: null, activeEvent: null,
  levelUpOpen: false, showReport: false, menuOpen: false, coach: null,
} satisfies Partial<GameState>;

export function serialize(g: GameState): string {
  return JSON.stringify({ version: SAVE_VERSION, savedAt: Date.now(), state: { ...g, ...TRANSIENT } });
}

export type LoadResult =
  | { status: 'ok'; state: GameState }
  | { status: 'none' }
  | { status: 'outdated' };

/** Parse a save. Loaded games start paused, with the current tick length. */
/** tick fixes the quarter length (?tick=N); without it, the length follows the saved level. */
export function parseSave(json: string | null, tick?: number): LoadResult {
  if (!json) return { status: 'none' };
  try {
    const data = JSON.parse(json);
    if (data?.version !== SAVE_VERSION || !data.state) return { status: 'outdated' };
    const st = data.state as GameState;
    // Fields added after version 1 shipped. Old saves get defaults instead of a reset.
    const used: Partial<GameState['usedThisQuarter']> = st.usedThisQuarter ?? {};
    const stats: Partial<GameState['stats']> = st.stats ?? {};
    const upgraded: GameState = {
      ...st,
      usedThisQuarter: { gotong: !!used.gotong, fundraiser: !!used.fundraiser, rep: !!used.rep },
      stats: {
        fixed: stats.fixed ?? 0, councilFixed: stats.councilFixed ?? 0,
        gotongDone: stats.gotongDone ?? 0, escalatedFixed: stats.escalatedFixed ?? 0,
      },
      recentKinds: st.recentKinds ?? [],
      // Saves from before the story skip it; the tape can be replayed from Vision 2050.
      intro: st.intro === 'pick' ? 'pick' : null,
      playerName: st.playerName ?? '',
      lang: st.lang === 'ms' ? 'ms' : 'en',
      story: st.story ? { ...st.story, replay: false, choices: st.story.choices ?? {} } : { ...newStory('done'), seen: ['start'] },
      visionStreak: st.visionStreak ?? {},
      visionDone: st.visionDone ?? [],
      // Fields added by the character-creation story (v2). Old saves get defaults.
      gender: st.gender === 'f' ? 'f' : 'm',
      community: st.community ?? 'malay',
      partyId: st.partyId in PARTIES ? st.partyId : OLD_PARTIES[st.partyId as string] ?? 'jambatan',
      partyName: st.partyName ?? (PARTIES[(st.partyId in PARTIES ? st.partyId : OLD_PARTIES[st.partyId as string] ?? 'jambatan') as PartyId].name),
      stateId: st.stateId ?? OLD_HOME[st.partyId as string] ?? 'selangor',
      rivalName: typeof st.rivalName === 'string' ? st.rivalName.replace(/\s+/g, ' ').trim().slice(0, 24) : '',
      rivalPartyId: st.rivalPartyId ?? 'tunas',
      stateHolders: st.stateHolders ?? {},
      // Saves from before complaints arrived mid-quarter: schedule this quarter's arrivals below.
      arrivals: Array.isArray(st.arrivals) ? st.arrivals : [],
      arrivalNotes: Array.isArray(st.arrivalNotes) ? st.arrivalNotes : [],
    };
    const state = upgraded.mode === 'campaign' && !Array.isArray(st.arrivals) ? scheduleArrivals(upgraded) : upgraded;
    const tickSeconds = tick ?? quarterSecondsFor(state.hqLevel ?? 1);
    // Keep how far into the quarter the save was, even if the quarter length changed.
    const elapsed = st.clock.tickSeconds > 0 ? (st.clock.elapsed / st.clock.tickSeconds) * tickSeconds : 0;
    return { status: 'ok', state: { ...state, ...TRANSIENT, clock: { ...st.clock, elapsed, paused: true, tickSeconds, fixedTick: tick !== undefined } } };
  } catch {
    return { status: 'outdated' };
  }
}

export function loadGame(tick?: number, store: Store = localStorage): LoadResult {
  try {
    return parseSave(store.getItem(SAVE_KEY), tick);
  } catch {
    return { status: 'none' };
  }
}

/** Only the real game is saved; the prototype and the party picker are not. */
export function saveGame(g: GameState, store: Store = localStorage) {
  if (g.mode !== 'campaign' || g.intro === 'pick') return;
  try {
    store.setItem(SAVE_KEY, serialize(g));
  } catch {
    // Storage full or blocked (private mode). The game keeps running without saving.
  }
}
