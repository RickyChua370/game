// The story layer on top of Level 1: opening scenes, the tutorial, the tape and coach lines. Pure functions only.
import { COMMUNITIES } from '../data/communities';
import { isOutside, type ComplaintKind, type FixMethod } from '../data/level1';
import { PARTIES } from '../data/parties';
import { HOME_STATES, STATES, type HomeStateId } from '../data/states';
import {
  COACH, fillStory, OPENING, SPEECH, STRUGGLE_INTRO, STRUGGLES, TUTORIAL, TUTORIAL_WAIT,
  type CoachId, type Speaker, type Text, type TutorialStep,
} from '../data/story';
import { withToast, type Complaint, type GameState, type Story } from './core';
import { TOWN_NAMES } from './selectors';

/** Happiness below this makes Dad tell a story; it has to climb back to `recover` before he does again. */
const STRUGGLE = { below: 40, recover: 45, cooldown: 2 };

export const newStory = (phase: Story['phase']): Story => ({
  phase, page: 0, step: 0, replay: false, seen: [], struggles: 0, lastStruggleQ: -99, low: false, choices: {},
});

/** Pages of the tape: one per speech paragraph, then the five visions. */
export const TAPE_PAGES = SPEECH.length + 1;
export const isSpeechPage = (page: number) => page < SPEECH.length;

/** The father is "Father" in English and "Ayah" in Bahasa Malaysia, whatever the community. */
export const DAD: Text = { en: 'Father', ms: 'Ayah' };

/** The rival's suggested name, before the player names him. */
export const defaultRivalName = (s: Pick<GameState, 'community'>) => COMMUNITIES[s.community].rival;

/** The rival's display name: the name the player gave him, or the suggestion. */
export const rivalName = (s: GameState) => s.rivalName.trim() || defaultRivalName(s);

/** Display names and roles, by community. */
export function characters(s: GameState): Record<Speaker | 'gg', { name: string; role: Text }> {
  const c = COMMUNITIES[s.community];
  return {
    gg: { name: c.gg, role: { en: 'Your great-grandfather', ms: 'Moyang kamu' } },
    dad: { name: DAD[s.lang], role: { en: 'Your father', ms: 'Bapa kamu' } },
    rival: { name: rivalName(s), role: { en: 'Your rival', ms: 'Lawan kamu' } },
  };
}

export const homeTownName = (s: GameState) => TOWN_NAMES[HOME_STATES[s.stateId as HomeStateId].homeTown];

/** What Father calls the player. BM "anakku" (my child) is natural for a son or a daughter. */
const CHILD: Record<'m' | 'f', Text> = { m: { en: 'son', ms: 'anakku' }, f: { en: 'daughter', ms: 'anakku' } };

/** Replace {name}, {party}, {town}, {place}, {dad}, {gg}, {rival}, {rparty}, {child} and {state} for this game. */
export function storyText(s: GameState, t: Text): string {
  const c = COMMUNITIES[s.community];
  const drain = s.complaints.find((x) => x.kind === 'drain');
  return fillStory(t[s.lang], {
    name: s.playerName || (s.lang === 'ms' ? 'Kamu' : 'You'),
    party: s.partyName,
    town: homeTownName(s),
    place: drain?.place ?? 'Taman Bunga Raya',
    dad: DAD[s.lang],
    gg: c.gg,
    rival: rivalName(s),
    rparty: PARTIES[s.rivalPartyId].name,
    child: CHILD[s.gender][s.lang],
    state: STATES[s.stateId].name,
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
  if (c.kind !== stepKind(step)) return storyText(s, TUTORIAL_WAIT);
  if (m && 'complaint' in step.target && step.target.method && m !== step.target.method) {
    return storyText(s, { en: '{dad} wants you to try the other way first.', ms: '{dad} mahu kamu cuba cara ini dulu.' });
  }
  return null;
}

const coach = (s: GameState, id: CoachId, who: Speaker, lines: Text[], complaint?: number): GameState => ({
  ...s,
  coach: { key: (s.coach?.key ?? 0) + 1, id, who, lines, complaint },
  story: { ...s.story, seen: id === 'struggle' || s.story.seen.includes(id) ? s.story.seen : [...s.story.seen, id] },
});

const say = (s: GameState, id: Exclude<CoachId, 'struggle'>, complaint?: number) => coach(s, id, COACH[id].who, COACH[id].lines, complaint);

/** End the tape: a replay returns to the game; the first play leads into the tutorial. */
function finishTape(s: GameState): GameState {
  if (s.story.replay) return { ...s, story: { ...s.story, replay: false, page: 0 } };
  return { ...s, story: { ...s.story, phase: 'tutorial', page: 0, step: 0 } };
}

/** The current opening scene blocks Next until the player has answered. */
function needsChoice(s: GameState): boolean {
  const sc = OPENING[s.story.page];
  return !!sc?.choices && s.story.choices[sc.id] === undefined;
}

/** Remember a story choice. */
export function storyChoose(s: GameState, index: number): GameState {
  const sc = OPENING[s.story.page];
  if (!sc?.choices || index < 0 || index >= sc.choices.options.length) return s;
  return { ...s, story: { ...s.story, choices: { ...s.story.choices, [sc.id]: index } } };
}

export function storyNext(s: GameState): GameState {
  const { phase, page, replay } = s.story;
  if (phase === 'opening') {
    if (needsChoice(s)) return s;
    if (page + 1 < OPENING.length) return { ...s, story: { ...s.story, page: page + 1 } };
    return { ...s, story: { ...s.story, phase: 'tape', page: 0 } };
  }
  if (phase === 'tape' || replay) {
    if (page + 1 < TAPE_PAGES) return { ...s, story: { ...s.story, page: page + 1 } };
    return finishTape(s);
  }
  return s;
}

/** Skip the opening (to the tape), the tape (to the tutorial) or the tutorial (to play). */
export function storySkip(s: GameState): GameState {
  const { phase, replay } = s.story;
  if (replay) return finishTape(s);
  if (phase === 'opening') return { ...s, story: { ...s.story, phase: 'tape', page: 0 } };
  if (phase === 'tape') return { ...s, story: { ...s.story, phase: 'tutorial', page: 0, step: 0 } };
  if (phase === 'tutorial') return finishTutorial({ ...s, panel: null, openComplaint: null });
  return s;
}

/** Replay the speech from Vision 2050. */
export const playTape = (s: GameState): GameState => ({ ...s, panel: null, story: { ...s.story, replay: true, page: 0 } });

/** The tutorial is done: the clock starts and Dad says what to do next. */
function finishTutorial(s: GameState): GameState {
  const started: GameState = { ...s, story: { ...s.story, phase: 'done', page: 0 }, clock: { ...s.clock, paused: false } };
  return say(started, 'start');
}

/** Move the tutorial on when the player does what it asked. */
function advanceTutorial(s: GameState): GameState {
  const step = tutorialStep(s);
  if (!step) return s;
  const kind = stepKind(step);
  const handled = !s.complaints.some((c) => c.kind === kind && !c.job);
  const opened = 'dock' in step.target && s.panel === step.target.dock;
  if (handled && kind === 'rubbish') return finishTutorial({ ...s, panel: null });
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
    const lines = [STRUGGLE_INTRO, ...STRUGGLES[st.story.struggles % STRUGGLES.length]];
    const told = coach(st, 'struggle', 'dad', lines);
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
