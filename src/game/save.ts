// Saving to localStorage. Bump SAVE_VERSION whenever GameState changes shape.
import type { GameState } from './core';
import { newStory } from './story';

export const SAVE_VERSION = 1;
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
export function parseSave(json: string | null, tickSeconds: number): LoadResult {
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
      story: st.story ? { ...st.story, replay: false } : { ...newStory('done'), seen: ['start'] },
      visionStreak: st.visionStreak ?? {},
      visionDone: st.visionDone ?? [],
    };
    return { status: 'ok', state: { ...upgraded, ...TRANSIENT, clock: { ...st.clock, paused: true, tickSeconds } } };
  } catch {
    return { status: 'outdated' };
  }
}

export function loadGame(tickSeconds: number, store: Store = localStorage): LoadResult {
  try {
    return parseSave(store.getItem(SAVE_KEY), tickSeconds);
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
