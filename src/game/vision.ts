// Vision 2050 scoring. Pure functions only.
import { COMMUNITIES } from '../data/communities';
import { VISION, VISION_GOALS, type Measure, type VisionGoal } from '../data/vision';
import { clamp, withToast, type GameState } from './core';

/** A measure counts once the game simulates it and the player has reached its level. */
export const measureLive = (s: Pick<GameState, 'hqLevel'>, m: Measure) => !!m.metric && s.hqLevel >= m.unlockLevel;

export function measureScore(s: Pick<GameState, 'metrics'>, m: Measure): number | null {
  if (!m.metric) return null;
  const { id, best, worst } = m.metric;
  const v = s.metrics[id];
  return clamp(Math.round(((v - worst) / (best - worst)) * 100), 0, 100);
}

export interface GoalStatus {
  /** Average of the live measures, or null if none is live yet. */
  score: number | null;
  live: number;
  total: number;
  /** Every measure is live, so the goal can be fulfilled. */
  complete: boolean;
  /** Lowest level at which a measure that isn't live yet unlocks. */
  nextUnlock: number | null;
}

/** Region scores for goal 5. The game has no regional model yet, so this is always null for now. */
export type Regions = number[] | null;

export function goalStatus(s: Pick<GameState, 'hqLevel' | 'metrics'>, g: VisionGoal): GoalStatus {
  const live = g.measures.filter((m) => measureLive(s, m));
  const scores = live.map((m) => measureScore(s, m)!);
  const waiting = g.measures.filter((m) => !measureLive(s, m)).map((m) => m.unlockLevel);
  return {
    score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    live: live.length,
    total: g.measures.length,
    complete: live.length === g.measures.length,
    nextUnlock: waiting.length ? Math.min(...waiting) : null,
  };
}

/** Goal 5's extra rule: every region at 60+, and the best and worst no more than 15 apart. */
export function regionsFair(regions: Regions): boolean {
  if (!regions || !regions.length) return false;
  return Math.min(...regions) >= VISION.regionMin && Math.max(...regions) - Math.min(...regions) <= VISION.maxGap;
}

/** At the end of each quarter: count how long each goal has held, and light up the ones that are fulfilled. */
export function updateVision(s: GameState, goals: VisionGoal[] = VISION_GOALS, regions: Regions = null): GameState {
  const streak = { ...s.visionStreak };
  const done = [...s.visionDone];
  let next = s;
  for (const g of goals) {
    if (done.includes(g.id)) continue;
    const st = goalStatus(s, g);
    const holds = st.complete && st.score !== null && st.score >= VISION.threshold && (!g.regional || regionsFair(regions));
    streak[g.id] = holds ? (streak[g.id] ?? 0) + 1 : 0;
    if ((streak[g.id] ?? 0) >= VISION.holdQuarters) {
      done.push(g.id);
      next = withToast(next, `Vision 2050 goal fulfilled: ${g.title.en}. Its line on ${COMMUNITIES[s.community].gg}'s tape lights up.`, 'good');
    }
  }
  return { ...next, visionStreak: streak, visionDone: done };
}
