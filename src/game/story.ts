// The story layer on top of Level 1: opening scenes, the tutorial, the tape and coach lines. Pure functions only.
import { isOutside, type ComplaintKind, type FixMethod } from '../data/level1';
import { PARTIES } from '../data/parties';
import {
  COACH, fillStory, OPENING, SPEECH, STRUGGLES, TUTORIAL, TUTORIAL_WAIT,
  type CoachId, type Speaker, type Text, type TutorialStep,
} from '../data/story';
import { withToast, type Complaint, type GameState, type Story } from './core';
import { TOWN_NAMES } from './selectors';

/** Happiness below this makes Mak Som tell a story; it has to climb back to `recover` before she does again. */
const STRUGGLE = { below: 40, recover: 45, cooldown: 2 };

export const newStory = (phase: Story['phase']): Story => ({
  phase, page: 0, step: 0, replay: false, seen: [], struggles: 0, lastStruggleQ: -99, low: false,
});

/** Pages of the tape: an introduction, one per speech paragraph, then the five hopes. */
export const TAPE_PAGES = SPEECH.length + 2;
export const isSpeechPage = (page: number) => page >= 1 && page <= SPEECH.length;

/** Replace {name}, {party}, {town} and {place} for this game. */
export function storyText(s: GameState, t: Text): string {
  const party = PARTIES[s.partyId];
  const drain = s.complaints.find((c) => c.kind === 'drain');
  return fillStory(t[s.lang], {
    name: s.playerName || (s.lang === 'ms' ? 'Kamu' : 'You'),
    party: party.name,
    town: TOWN_NAMES[party.homeTown],
    place: drain?.place ?? 'Taman Bunga Raya',
  });
}

export const tutorialStep = (s: GameState): TutorialStep | null =>
  s.mode === 'campaign' && s.story.phase === 'tutorial' ? TUTORIAL[s.story.step] ?? null : null;

/** The complaint the current tutorial step is about. Step "open Aduan" is about the rubbish too. */
function stepKind(step: TutorialStep): ComplaintKind {
  return 'complaint' in step.target ? step.target.complaint : 'rubbish';
}

/** The complaint and dock button to point at right now. */
export function tutorialTarget(s: GameState): { complaint?: number; dock?: 'aduan'; method?: FixMethod } {
  const step = tutorialStep(s);
  if (!step) return {};
  if ('dock' in step.target) return { dock: step.target.dock };
  const c = s.complaints.find((x) => x.kind === stepKind(step) && !x.job);
  return { complaint: c?.id, method: step.target.method };
}

/** Why the tutorial doesn't allow this yet, or null. */
export function tutorialBlock(s: GameState, c: Complaint, m?: FixMethod): string | null {
  const step = tutorialStep(s);
  if (!step) return null;
  if (c.kind !== stepKind(step)) return TUTORIAL_WAIT[s.lang];
  if (m && 'complaint' in step.target && step.target.method && m !== step.target.method) {
    return s.lang === 'ms' ? 'Mak Som mahu kamu cuba cara ini dulu.' : 'Mak Som wants you to try the other way first.';
  }
  return null;
}

const coach = (s: GameState, id: CoachId, who: Speaker, lines: Text[], complaint?: number): GameState => ({
  ...s,
  coach: { key: (s.coach?.key ?? 0) + 1, id, who, lines, complaint },
  story: { ...s.story, seen: id === 'struggle' || s.story.seen.includes(id) ? s.story.seen : [...s.story.seen, id] },
});

const say = (s: GameState, id: Exclude<CoachId, 'struggle'>, complaint?: number) => coach(s, id, COACH[id].who, COACH[id].lines, complaint);

/** End the tape and start the clock. Mak Som says what to do next. */
function finishTape(s: GameState): GameState {
  if (s.story.replay) return { ...s, story: { ...s.story, replay: false, page: 0 } };
  const started: GameState = { ...s, story: { ...s.story, phase: 'done', page: 0 }, clock: { ...s.clock, paused: false } };
  return say(started, 'start');
}

export function storyNext(s: GameState): GameState {
  const { phase, page, replay } = s.story;
  if (phase === 'opening') {
    if (page + 1 < OPENING.length) return { ...s, story: { ...s.story, page: page + 1 } };
    return { ...s, story: { ...s.story, phase: 'tutorial', page: 0, step: 0 } };
  }
  if (phase === 'tape' || replay) {
    if (page + 1 < TAPE_PAGES) return { ...s, story: { ...s.story, page: page + 1 } };
    return finishTape(s);
  }
  return s;
}

/** Skip the opening (to the tutorial), the tutorial (to the tape) or the tape (to play). */
export function storySkip(s: GameState): GameState {
  const { phase, replay } = s.story;
  if (replay || phase === 'tape') return finishTape(s);
  if (phase === 'opening') return { ...s, story: { ...s.story, phase: 'tutorial', page: 0, step: 0 } };
  if (phase === 'tutorial') return { ...s, panel: null, openComplaint: null, story: { ...s.story, phase: 'tape', page: 0 } };
  return s;
}

/** Replay the speech from Vision 2050. Starts at the speech itself. */
export const playTape = (s: GameState): GameState => ({ ...s, panel: null, story: { ...s.story, replay: true, page: 1 } });

/** Move the tutorial on when the player does what it asked. */
function advanceTutorial(s: GameState): GameState {
  const step = tutorialStep(s);
  if (!step) return s;
  const kind = stepKind(step);
  const handled = !s.complaints.some((c) => c.kind === kind && !c.job);
  const opened = 'dock' in step.target && s.panel === step.target.dock;
  if (handled && kind === 'rubbish') return { ...s, panel: null, story: { ...s.story, phase: 'tape', page: 0 } };
  if (!handled && !opened) return s;
  return { ...s, story: { ...s.story, step: s.story.step + 1 } };
}

/** Coach lines during play: struggles first, then one-off tips. Never interrupts a line already showing. */
function checkCoach(prev: GameState, s: GameState): GameState {
  if (s.coach || s.story.phase !== 'done' || s.story.replay || s.intro) return s;
  const q = s.clock.quarter;
  const h = s.metrics.happiness;
  let st = s;
  if (st.story.low && h >= STRUGGLE.recover) st = { ...st, story: { ...st.story, low: false } };

  const cooled = q - st.story.lastStruggleQ >= STRUGGLE.cooldown;
  const streakLost = q > prev.clock.quarter && prev.happyStreak > 0 && st.happyStreak === 0 && !st.goalsDone.includes('happy4');
  const dropped = h < STRUGGLE.below && !st.story.low;
  if (cooled && (streakLost || dropped)) {
    const lines = STRUGGLES[st.story.struggles % STRUGGLES.length];
    const told = coach(st, 'struggle', 'maksom', lines);
    return { ...told, story: { ...told.story, struggles: st.story.struggles + 1, lastStruggleQ: q, low: st.story.low || dropped } };
  }

  const seen = (id: CoachId) => st.story.seen.includes(id);
  const worse = st.complaints.find((c) => c.escalated && !c.job);
  if (worse && !seen('firstWorse')) return say(st, 'firstWorse', worse.id);
  const outside = st.complaints.find((c) => isOutside(c.kind) && !c.job);
  if (outside && !seen('firstOutside')) return say(st, 'firstOutside', outside.id);
  if (st.showReport && st.reports.length && !seen('firstReport')) return say(st, 'firstReport');
  if (st.panel === 'vision' && !seen('firstVision')) return say(st, 'firstVision');
  return st;
}

/** Runs after every action in the real game. */
export function afterAction(prev: GameState, next: GameState): GameState {
  if (next.mode !== 'campaign') return next;
  return checkCoach(prev, advanceTutorial(next));
}

/** During the tutorial, tapping a different complaint says "one thing at a time" instead of opening it. */
export function guardOpen(s: GameState, id: number): GameState | null {
  const c = s.complaints.find((x) => x.id === id);
  const blocked = c ? tutorialBlock(s, c) : null;
  return blocked ? withToast(s, blocked, 'info') : null;
}
