import { describe, expect, it } from 'vitest';
import { agencyFor, COMPLAINTS, costOf, isOutside, k, KINDS, L1, METHODS, type ComplaintKind, type FixMethod } from '../data/level1';
import { PARTY_LIST } from '../data/parties';
import { freeContractors, type Complaint, type GameState } from './core';
import { levelReady, methodBlocked } from './level1';
import { parseSave, serialize, SAVE_VERSION } from './save';
import { OPENING, SPEECH, TUTORIAL } from '../data/story';
import { VISION, VISION_GOALS, type VisionGoal } from '../data/vision';
import { TAPE_PAGES } from './story';
import { goalStatus, regionsFair, updateVision } from './vision';
import { advanceTime, newCampaign, newPrototype, reducer, type Action } from './state';

const T = 45;
const start = () => reducer(newCampaign('pakat', T), { type: 'startPlaying' });
const run = (s: GameState, ...actions: Action[]) => actions.reduce(reducer, s);
const quarters = (s: GameState, n: number) => advanceTime(s, n * T);

describe('clock', () => {
  it('starts paused on the welcome card, then runs', () => {
    const s = newCampaign('pakat', T);
    expect(s.clock.paused).toBe(true);
    expect(advanceTime(s, 10)).toBe(s);
    expect(start().clock.paused).toBe(false);
  });

  it('ends a quarter after tickSeconds and writes a report', () => {
    const s = advanceTime(start(), T - 1);
    expect(s.clock.quarter).toBe(0);
    const q1 = advanceTime(s, 1);
    expect(q1.clock.quarter).toBe(1);
    expect(q1.reports).toHaveLength(1);
    expect(q1.unread).toBe(1);
  });

  it('speed multiplies time; pause and open decisions stop it', () => {
    const s = run(start(), { type: 'setSpeed', speed: 4 });
    expect(advanceTime(s, T / 4).clock.quarter).toBe(1);
    const paused = run(start(), { type: 'togglePause' });
    expect(advanceTime(paused, T * 3).clock.quarter).toBe(0);
    const deciding = run(start(), { type: 'openComplaint', id: 1 });
    expect(advanceTime(deciding, T * 3).clock.quarter).toBe(0);
  });

  it('a long step does not skip any end of quarter', () => {
    expect(advanceTime(start(), T * 3).reports).toHaveLength(3);
  });

  it('is deterministic for the same seed', () => {
    const a = quarters(newCampaign('gps', T, 99), 0);
    const b = quarters(start(), 6);
    const c = quarters(start(), 6);
    expect(b.complaints).toEqual(c.complaints);
    expect(a.seed).toBe(99);
  });
});

describe('quarter report', () => {
  it('explains every change: reasons add up to the difference', () => {
    let s = run(start(), { type: 'fix', id: 1, method: 'contractor' });
    s = quarters(s, 3);
    for (const r of s.reports) {
      for (const line of r.lines) {
        const sum = line.reasons.reduce((a, x) => a + x.delta, 0);
        expect(sum).toBeCloseTo(line.to - line.from, 6);
        expect(line.reasons.length).toBeGreaterThan(0);
      }
    }
    const first = s.reports.at(-1)!;
    const funds = first.lines.find((l) => l.key === 'treasury')!;
    expect(funds.reasons.map((r) => r.text)).toEqual(expect.arrayContaining(['Member dues', 'Branch office rent and bills']));
  });
});

describe('complaints', () => {
  it('contractor costs money and a contractor, then raises Happiness', () => {
    const s0 = start();
    const s = run(s0, { type: 'fix', id: 1, method: 'contractor' });
    expect(s.treasury).toBeCloseTo(s0.treasury - k(costOf('pothole')));
    expect(freeContractors(s)).toBe(L1.contractors - 1);
    const done = advanceTime(s, METHODS.contractor.quarters * T);
    expect(done.complaints.find((c) => c.id === 1)).toBeUndefined();
    expect(done.metrics.happiness).toBe(L1.startHappiness + METHODS.contractor.happiness);
    expect(done.stats.fixed).toBe(1);
  });

  it('council is free and slow, with at most 2 reports at a time', () => {
    let s = run(start(), { type: 'fix', id: 1, method: 'council' }, { type: 'fix', id: 2, method: 'council' });
    expect(s.treasury).toBeCloseTo(k(L1.startFunds));
    expect(methodBlocked(s, s.complaints[2], 'council')).toMatch(/already handling/);
    s = quarters(s, 1);
    expect(s.stats.councilFixed).toBe(0);
    s = quarters(s, 1);
    expect(s.stats.councilFixed).toBe(2);
  });

  it('gotong-royong: not for potholes, once per quarter', () => {
    const s = start();
    expect(methodBlocked(s, s.complaints[0], 'gotong')).toMatch(/Potholes/);
    const used = run(s, { type: 'fix', id: 2, method: 'gotong' });
    expect(methodBlocked(used, used.complaints[2], 'gotong')).toMatch(/already/);
    expect(methodBlocked(quarters(used, 1), quarters(used, 1).complaints.find((c) => c.kind === 'rubbish')!, 'gotong')).toBeNull();
  });

  it('untouched complaints drag Happiness and escalate once', () => {
    const s = quarters(start(), 2);
    const esc = s.reports[0].notes.filter((n) => n.includes('Old problems'));
    expect(esc.length).toBe(3);
    expect(s.metrics.happiness).toBeLessThan(L1.startHappiness - 6);
  });

  it('fundraiser works once per quarter', () => {
    const s = run(start(), { type: 'fundraiser' }, { type: 'fundraiser' });
    expect(s.treasury).toBeCloseTo(k(L1.startFunds + L1.fundraiser));
  });
});

/** Swap the opening complaints for chosen kinds. */
const withKinds = (s: GameState, ...kinds: ComplaintKind[]): GameState => ({
  ...s,
  complaints: kinds.map((kind, i): Complaint => ({ id: i + 1, kind, place: `Jalan ${i + 1}`, spot: i, age: 0, escalated: false, job: null })),
});

describe('outside complaints', () => {
  it('can only be escalated, and say who is responsible', () => {
    const s = withKinds(start(), 'water');
    const c = s.complaints[0];
    for (const m of ['contractor', 'council', 'gotong'] as FixMethod[]) expect(methodBlocked(s, c, m)).toMatch(/water operator/);
    expect(methodBlocked(s, c, 'agency')).toBeNull();
    expect(agencyFor('water', 'selangor')).toBe('Air Selangor');
    expect(agencyFor('water', 'johor')).toBe('Ranhill SAJ');
    expect(agencyFor('streetlight', 'sarawak')).toBe('Sarawak Energy');
  });

  it('a report is free, waits its turn, and residents feel the wait', () => {
    let s = run(withKinds(start(), 'school'), { type: 'fix', id: 1, method: 'agency' });
    expect(s.treasury).toBeCloseTo(k(L1.startFunds));
    s = quarters(s, 1);
    const waiting = s.reports[0].lines.find((l) => l.key === 'happiness')!.reasons.map((r) => r.text);
    expect(waiting).toContain('Leaking school roof at Jalan 1: still waiting for the District Education Office (PPD)');
    s = quarters(s, COMPLAINTS.school.scope === 'outside' ? COMPLAINTS.school.quarters - 1 : 0);
    expect(s.complaints.find((c) => c.id === 1)).toBeUndefined();
    expect(s.stats.escalatedFixed).toBe(1);
  });

  it('the ADUN or MP takes one case a quarter and is faster', () => {
    const s = run(withKinds(start(), 'burning', 'water'), { type: 'fix', id: 1, method: 'rep' });
    expect(methodBlocked(s, s.complaints[1], 'rep')).toMatch(/this quarter/);
    const done = advanceTime(s, T / 2);
    expect(done.complaints.find((c) => c.id === 1)).toBeUndefined();
    expect(done.metrics.happiness).toBe(L1.startHappiness + METHODS.rep.happiness);
    expect(methodBlocked(quarters(s, 1), quarters(s, 1).complaints.find((c) => c.id === 2)!, 'rep')).toBeNull();
  });

  it('escalations count towards "Work the system"', () => {
    let s = withKinds(start(), 'water', 'streetlight', 'burning');
    s = run(s, { type: 'fix', id: 1, method: 'agency' }, { type: 'fix', id: 2, method: 'agency' }, { type: 'fix', id: 3, method: 'agency' });
    s = reducer(s, { type: 'time', dt: T });
    expect(s.goalsDone).toContain('council3');
  });

  it('every home state has a named authority for every outside complaint', () => {
    for (const p of PARTY_LIST) for (const kind of KINDS.filter(isOutside)) expect(agencyFor(kind, p.homeState)).not.toBe('');
  });
});

describe('complaint variety', () => {
  it('new complaints differ, outside ones wait a quarter and stay few', () => {
    for (const seed of [1, 7, 42]) {
      let s = reducer(newCampaign('pakat', T, seed), { type: 'startPlaying' });
      const kinds = new Set<ComplaintKind>();
      for (let i = 0; i < 10 * 8; i++) {
        for (const c of s.complaints) kinds.add(c.kind);
        if (s.clock.quarter < 1) expect(s.complaints.some((c) => isOutside(c.kind))).toBe(false);
        expect(s.complaints.filter((c) => isOutside(c.kind)).length).toBeLessThanOrEqual(L1.maxOutside);
        for (const c of s.complaints.filter((x) => !x.job)) {
          const m = (['gotong', 'rep', 'contractor', 'agency', 'council'] as FixMethod[]).find((mm) => !methodBlocked(s, c, mm));
          if (m) s = reducer(s, { type: 'fix', id: c.id, method: m });
        }
        s = reducer(s, { type: 'time', dt: T / 8 });
      }
      expect(kinds.size, `seed ${seed}`).toBeGreaterThanOrEqual(8);
      expect([...kinds].some(isOutside), `seed ${seed}`).toBe(true);
    }
  });
});

/** A simple player: fix what you can, cheapest sensible method first. */
function play(s0: GameState, maxQuarters: number) {
  let s = s0;
  const steps = maxQuarters * 8;
  for (let i = 0; i < steps && !levelReady(s); i++) {
    for (const c of s.complaints.filter((x) => !x.job)) {
      const order: FixMethod[] = ['gotong', 'rep', 'contractor', 'agency', 'council'];
      const m = order.find((mm) => !methodBlocked(s, c, mm));
      if (m) s = reducer(s, { type: 'fix', id: c.id, method: m });
    }
    s = reducer(s, { type: 'time', dt: T / 8 });
  }
  return s;
}

describe('Level 1 balance', () => {
  it('an active player reaches Level 2 within 7 quarters (about 5 minutes)', () => {
    for (const seed of [1, 2, 3, 42, 2026]) {
      const s = play(reducer(newCampaign('pakat', T, seed), { type: 'startPlaying' }), 12);
      expect(levelReady(s), `seed ${seed}`).toBe(true);
      expect(s.clock.quarter, `seed ${seed}`).toBeLessThanOrEqual(7);
    }
  });

  it('an idle player is never broke and never levels up', () => {
    const s = quarters(start(), 20);
    expect(s.treasury).toBeGreaterThan(0);
    expect(levelReady(s)).toBe(false);
    expect(s.metrics.happiness).toBeGreaterThanOrEqual(0);
  });

  it('ticked goals stay ticked', () => {
    const s = play(start(), 12);
    const spent = { ...s, treasury: 0 };
    expect(reducer(spent, { type: 'time', dt: 1 }).goalsDone).toEqual(expect.arrayContaining(s.goalsDone));
  });

  it('level up moves to Level 2', () => {
    const s = play(start(), 12);
    const up = reducer(s, { type: 'levelUp' });
    expect(up.hqLevel).toBe(2);
    expect(up.levelUpOpen).toBe(true);
  });
});

describe('save', () => {
  it('round-trips and resumes paused without transient UI', () => {
    const s = run(quarters(start(), 2), { type: 'togglePanel', panel: 'aduan' });
    const r = parseSave(serialize(s), 10);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect(r.state.clock.paused).toBe(true);
    expect(r.state.clock.tickSeconds).toBe(10);
    expect(r.state.panel).toBeNull();
    expect(r.state.complaints).toEqual(s.complaints);
    expect(r.state.clock.quarter).toBe(2);
  });

  it('loads a save from before escalation existed', () => {
    const s = quarters(start(), 1);
    const old = JSON.parse(serialize(s));
    delete old.state.recentKinds;
    delete old.state.stats.escalatedFixed;
    delete old.state.usedThisQuarter.rep;
    delete old.state.story;
    delete old.state.lang;
    delete old.state.playerName;
    delete old.state.visionDone;
    old.state.intro = 'welcome';
    const r = parseSave(JSON.stringify(old), T);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect(r.state.stats.escalatedFixed).toBe(0);
    expect(r.state.usedThisQuarter.rep).toBe(false);
    expect(r.state.recentKinds).toEqual([]);
    expect(r.state.story.phase).toBe('done');
    expect(r.state.intro).toBeNull();
    expect(r.state.lang).toBe('en');
    expect(r.state.visionDone).toEqual([]);
    const later = quarters(reducer(r.state, { type: 'togglePause' }), 3);
    expect(later.clock.quarter).toBe(4);
    expect(Number.isFinite(later.metrics.happiness)).toBe(true);
  });

  it('rejects other versions and broken data', () => {
    expect(parseSave(JSON.stringify({ version: SAVE_VERSION + 1, state: {} }), T).status).toBe('outdated');
    expect(parseSave('{oops', T).status).toBe('outdated');
    expect(parseSave(null, T).status).toBe('none');
  });
});

describe('story', () => {
  const fresh = () => newCampaign('pakat', T, 1, '  Siti   Aminah  ');
  const through = (s: GameState, n: number) => Array.from({ length: n }).reduce<GameState>((x) => reducer(x, { type: 'storyNext' }), s);
  const byKind = (s: GameState, kind: string) => s.complaints.find((c) => c.kind === kind)!.id;

  it('a new game opens on the story with the clock held', () => {
    const s = fresh();
    expect(s.playerName).toBe('Siti Aminah');
    expect(s.story.phase).toBe('opening');
    expect(advanceTime(s, T * 3).clock.quarter).toBe(0);
    expect(run(s, { type: 'togglePause' }).clock.paused).toBe(true);
  });

  it('the opening leads to the tutorial; skipping goes straight there', () => {
    expect(through(fresh(), OPENING.length).story.phase).toBe('tutorial');
    expect(run(fresh(), { type: 'storySkip' }).story.phase).toBe('tutorial');
  });

  it('the tutorial asks for gotong-royong, then a contractor, then listening', () => {
    let s = run(fresh(), { type: 'storySkip' });
    const drain = s.complaints.find((c) => c.kind === 'drain')!;
    expect(methodBlocked(s, drain, 'contractor')).toMatch(/Mak Som/);
    expect(run(s, { type: 'openComplaint', id: byKind(s, 'pothole') }).openComplaint).toBeNull();
    s = run(s, { type: 'openComplaint', id: drain.id }, { type: 'fix', id: drain.id, method: 'gotong' });
    expect(s.story.step).toBe(1);
    s = run(s, { type: 'fix', id: byKind(s, 'pothole'), method: 'contractor' });
    expect(s.story.step).toBe(2);
    s = run(s, { type: 'togglePanel', panel: 'aduan' });
    expect(s.story.step).toBe(3);
    s = run(s, { type: 'fix', id: byKind(s, 'rubbish'), method: 'council' });
    expect(s.story.phase).toBe('tape');
    expect(s.clock.paused).toBe(true);
    expect(TUTORIAL.map((t) => t.n)).toEqual([1, 2, 3, 3]);
  });

  it('the tape ends with the clock running and Mak Som pointing at the goals', () => {
    let s = run(fresh(), { type: 'storySkip' }, { type: 'storySkip' });
    expect(s.story.phase).toBe('tape');
    s = through(s, TAPE_PAGES);
    expect(s.story.phase).toBe('done');
    expect(s.clock.paused).toBe(false);
    expect(s.coach?.id).toBe('start');
    expect(TAPE_PAGES).toBe(SPEECH.length + 2);
  });

  it('replaying the tape pauses the game and returns to it', () => {
    let s = run(start(), { type: 'playTape' });
    expect(s.story.replay).toBe(true);
    expect(advanceTime(s, T).clock.quarter).toBe(0);
    s = run(s, { type: 'storySkip' });
    expect(s.story.replay).toBe(false);
    expect(s.story.phase).toBe('done');
  });

  it('coach lines come once each, and struggles bring a Tok Harun story', () => {
    let s = run(start(), { type: 'togglePanel', panel: 'vision' });
    expect(s.coach?.id).toBe('firstVision');
    s = run(s, { type: 'dismissCoach' }, { type: 'togglePanel', panel: 'vision' }, { type: 'togglePanel', panel: 'vision' });
    expect(s.coach).toBeNull();
    const sad = run({ ...s, metrics: { ...s.metrics, happiness: 30 } }, { type: 'toast', text: 'x' });
    expect(sad.coach?.id).toBe('struggle');
    expect(sad.coach?.lines.length).toBeLessThanOrEqual(2);
    const again = run({ ...sad, coach: null }, { type: 'toast', text: 'y' });
    expect(again.coach).toBeNull();
  });

  it('BM text exists for every opening scene', () => {
    for (const sc of OPENING) expect(sc.text.ms.length).toBeGreaterThan(10);
    expect(run(fresh(), { type: 'setLang', lang: 'ms' }).lang).toBe('ms');
  });
});

describe('Vision 2050', () => {
  it('all five goals are locked at Level 1', () => {
    for (const v of VISION_GOALS) expect(goalStatus(start(), v).score).toBeNull();
  });

  it('corruption partly measures goal 4 from Level 2', () => {
    const s = { ...start(), hqLevel: 2 };
    const st = goalStatus(s, VISION_GOALS.find((v) => v.id === 'trust')!);
    expect(st.score).toBe(100 - s.metrics.corruption);
    expect(st.complete).toBe(false);
  });

  it('a complete goal is fulfilled after holding 80+ for 4 quarters', () => {
    const goal: VisionGoal = { ...VISION_GOALS[3], measures: [{ label: 'Corruption', unlockLevel: 1, metric: { id: 'corruption', best: 0, worst: 100 } }] };
    let s: GameState = { ...start(), metrics: { ...start().metrics, corruption: 10 } };
    for (let q = 0; q < VISION.holdQuarters - 1; q++) s = updateVision(s, [goal]);
    expect(s.visionDone).toEqual([]);
    s = updateVision({ ...s, metrics: { ...s.metrics, corruption: 30 } }, [goal]);
    expect(s.visionStreak.trust).toBe(0);
    for (let q = 0; q < VISION.holdQuarters; q++) s = updateVision({ ...s, metrics: { ...s.metrics, corruption: 10 } }, [goal]);
    expect(s.visionDone).toEqual(['trust']);
  });

  it('goal 5 also needs fair regions', () => {
    expect(regionsFair([70, 80, 75])).toBe(true);
    expect(regionsFair([59, 70])).toBe(false);
    expect(regionsFair([62, 80])).toBe(false);
    expect(regionsFair(null)).toBe(false);
  });
});

describe('prototype', () => {
  it('every party opens with the same corruption score', () => {
    const scores = (['pakat', 'baris', 'perikanan', 'gps', 'grs'] as const).map((p) => newPrototype(p).metrics.corruption);
    expect(new Set(scores).size).toBe(1);
    expect(new Set((['pakat', 'baris', 'perikanan', 'gps', 'grs'] as const).map((p) => newCampaign(p).metrics.happiness)).size).toBe(1);
  });

  it('construction finishes on the game clock', () => {
    const s = advanceTime(newPrototype('pakat', T), T);
    expect(s.built).toHaveLength(1);
  });
});
