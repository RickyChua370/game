import { describe, expect, it } from 'vitest';
import { agencyFor, COMPLAINTS, costOf, isOutside, k, KINDS, L1, METHODS, type ComplaintKind, type FixMethod } from '../data/level1';
import { HOME_STATE_LIST } from '../data/states';
import type { NewCharacter } from './state';
import { freeContractors, type Complaint, type GameState } from './core';
import { complaintTitle, levelReady, methodBlocked } from './level1';
import { parseSave, serialize, SAVE_VERSION } from './save';
import { OPENING, RIVAL_LEVEL_UP, SPEECH, STRUGGLES, TAPE, TUTORIAL } from '../data/story';
import { VISION, VISION_GOALS, type VisionGoal } from '../data/vision';
import { characters, storyText, TAPE_PAGES } from './story';
import { goalStatus, regionsFair, updateVision } from './vision';
import { advanceTime, newCampaign, newPrototype, reducer, retime, type Action } from './state';

const T = 45;
const CHAR: NewCharacter = { name: '', gender: 'm', community: 'malay', partyId: 'jambatan', stateId: 'selangor', lang: 'en' };
const start = () => reducer(newCampaign(CHAR, T), { type: 'startPlaying' });
const run = (s: GameState, ...actions: Action[]) => actions.reduce(reducer, s);
const quarters = (s: GameState, n: number) => advanceTime(s, n * T);

describe('clock', () => {
  it('starts paused on the welcome card, then runs', () => {
    const s = newCampaign(CHAR, T);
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
    const sar = { ...CHAR, stateId: 'sarawak', partyId: 'pelita' } as const;
    const b = quarters(start(), 6);
    const c = quarters(start(), 6);
    expect(b.complaints).toEqual(c.complaints);
    expect(newCampaign(sar, T, 99).arrivals).toEqual(newCampaign(sar, T, 99).arrivals);
    expect(newCampaign(sar, T, 99).seed).not.toBe(newCampaign(sar, T, 100).seed);
  });
});

describe('pacing', () => {
  it('Level 1 quarters last 30 s and later levels 45 s, unless ?tick fixes it', () => {
    const s = newCampaign(CHAR);
    expect(s.clock.tickSeconds).toBe(30);
    expect(s.clock.fixedTick).toBe(false);
    const half = { ...s, clock: { ...s.clock, elapsed: 15 } };
    expect(retime(half.clock, 2)).toMatchObject({ tickSeconds: 45, elapsed: 22.5 });
    expect(newCampaign(CHAR, 4).clock).toMatchObject({ tickSeconds: 4, fixedTick: true });
    expect(retime(newCampaign(CHAR, 4).clock, 2).tickSeconds).toBe(4);
    const saved = parseSave(serialize({ ...s, hqLevel: 2 }));
    expect(saved.status === 'ok' && saved.state.clock.tickSeconds).toBe(45);
  });

  it('new complaints arrive during the quarter, not all at the report', () => {
    let s = start();
    const open = s.complaints.length;
    expect(s.arrivals.length).toBeGreaterThanOrEqual(1);
    expect(s.arrivals.every((t) => t >= L1.arriveFrom && t <= L1.arriveTo)).toBe(true);
    // Just before the last arrival time, the first one is already on the map.
    s = advanceTime(s, T * s.arrivals[0] + 0.01);
    expect(s.clock.quarter).toBe(0);
    expect(s.complaints.length).toBe(open + 1);
    const arrived = s.complaints[s.complaints.length - 1];
    expect(arrived.fresh).toBe(true);
    expect(s.toasts.some((t) => t.text.startsWith('New complaint:'))).toBe(true);
    // At the report it is listed, and it does not drag Happiness until the next quarter.
    s = advanceTime(s, T);
    expect(s.reports[0].notes.some((n) => n.startsWith('New complaint:'))).toBe(true);
    expect(s.reports[0].lines.flatMap((l) => l.reasons).some((r) => r.text.startsWith(complaintTitle(arrived)))).toBe(false);
    expect(s.complaints.find((c) => c.id === arrived.id)?.fresh).toBe(false);
    expect(s.arrivals.length).toBeGreaterThanOrEqual(1);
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
    for (const id of HOME_STATE_LIST) for (const kind of KINDS.filter(isOutside)) expect(agencyFor(kind, id)).not.toBe('');
  });
});

describe('complaint variety', () => {
  it('new complaints differ, outside ones wait a quarter and stay few', () => {
    for (const seed of [1, 7, 42]) {
      let s = reducer(newCampaign(CHAR, T, seed), { type: 'startPlaying' });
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
  it('an active player reaches Level 2 within 7 quarters (about 3.5 minutes at 30 s a quarter)', () => {
    for (const seed of [1, 2, 3, 42, 2026]) {
      const s = play(reducer(newCampaign(CHAR, T, seed), { type: 'startPlaying' }), 12);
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
    delete old.state.lang;
    delete old.state.playerName;
    delete old.state.visionDone;
    delete old.state.gender;
    delete old.state.community;
    delete old.state.partyName;
    delete old.state.stateId;
    old.state.rivalGender = 'f';
    delete old.state.rivalPartyId;
    delete old.state.stateHolders;
    delete old.state.story;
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
    expect(r.state.community).toBe('malay');
    expect(r.state.partyName).toBe('Parti Sepadu');
    expect(r.state.stateId).toBe('selangor');
    expect(r.state.rivalName).toBe('');
    expect(characters(r.state).rival.name).toBe('Danial');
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
  const fresh = (c: Partial<NewCharacter> = {}) => newCampaign({ ...CHAR, name: '  Siti   Aminah  ', gender: 'f', ...c }, T, 1);
  const next = (s: GameState) => reducer(s, { type: 'storyNext' });
  /** Click through the opening, always picking the second choice where there is one. */
  const playOpening = (s0: GameState) => {
    let s = s0;
    for (let i = 0; i < 12 && s.story.phase === 'opening'; i++) {
      const sc = OPENING[s.story.page];
      s = sc?.choices && s.story.choices[sc.id] === undefined
        ? reducer(s, { type: 'storyChoose', index: sc.choices.options.length - 1 })
        : next(s);
    }
    return s;
  };
  const byKind = (s: GameState, kind: string) => s.complaints.find((c) => c.kind === kind)!.id;

  it('a new game opens on the story with the clock held', () => {
    const s = fresh();
    expect(s.playerName).toBe('Siti Aminah');
    expect(s.story.phase).toBe('opening');
    expect(advanceTime(s, T * 3).clock.quarter).toBe(0);
    expect(run(s, { type: 'togglePause' }).clock.paused).toBe(true);
  });

  it('the opening asks two questions, remembers the answers, then leads to the tutorial', () => {
    let s = fresh();
    expect(next(s)).toBe(s); // blocked until the player answers
    s = reducer(s, { type: 'storyChoose', index: 1 });
    expect(s.story.choices.convo).toBe(1);
    s = next(s);
    expect(next(s)).toBe(s);
    s = reducer(s, { type: 'storyChoose', index: 0 });
    expect(s.story.choices.office).toBe(0);
    s = next(s);
    expect(s.story.page).toBe(2);
    expect(next(s).story.phase).toBe('tape');
    expect(run(fresh(), { type: 'storySkip' }).story.phase).toBe('tape');
    expect(run(fresh(), { type: 'storySkip' }, { type: 'storySkip' }).story.phase).toBe('tutorial');
  });

  it('the rival gets a party that is never the player\'s', () => {
    for (const seed of [1, 2, 3, 42]) {
      const s = newCampaign(CHAR, T, seed);
      expect(s.rivalPartyId).not.toBe(s.partyId);
      expect(Object.keys(s.stateHolders).sort()).toEqual(HOME_STATE_LIST.filter((x) => x !== s.stateId).sort());
      expect(Object.values(s.stateHolders)).not.toContain(s.partyId);
    }
  });

  it('a renamed party keeps its new name, and multi-word names up to 30 chars survive', () => {
    expect(fresh({ partyName: 'Parti Kita' }).partyName).toBe('Parti Kita');
    expect(fresh().partyName).toBe('Parti Sepadu');
    expect(fresh({ partyName: 'Parti Keadilan Rakyat Bersatu' }).partyName).toBe('Parti Keadilan Rakyat Bersatu');
    expect(fresh({ partyName: '  Parti   Suara   Rakyat  ' }).partyName).toBe('Parti Suara Rakyat');
    expect(fresh({ partyName: 'P'.repeat(40) }).partyName.length).toBe(30);
  });

  it('Political Capital and the enemy (PMB) stay out of the Level 1 report', () => {
    const s = quarters(start(), 3);
    expect(s.hqLevel).toBe(1);
    const keys = s.reports.flatMap((r) => r.lines.map((l) => l.key));
    expect(keys).not.toContain('capital');
    expect(keys).not.toContain('ppk');
  });

  it('the tutorial asks for gotong-royong, then a contractor, then listening', () => {
    let s = run(fresh(), { type: 'storySkip' }, { type: 'storySkip' });
    const drain = s.complaints.find((c) => c.kind === 'drain')!;
    expect(methodBlocked(s, drain, 'contractor')).toMatch(/^Father wants you/);
    expect(methodBlocked({ ...s, lang: 'ms' }, drain, 'contractor')).toMatch(/^Ayah mahu kamu/);
    expect(run(s, { type: 'openComplaint', id: byKind(s, 'pothole') }).openComplaint).toBeNull();
    s = run(s, { type: 'openComplaint', id: drain.id }, { type: 'fix', id: drain.id, method: 'gotong' });
    expect(s.story.step).toBe(1);
    s = run(s, { type: 'fix', id: byKind(s, 'pothole'), method: 'contractor' });
    expect(s.story.step).toBe(2);
    s = run(s, { type: 'togglePanel', panel: 'aduan' });
    expect(s.story.step).toBe(3);
    s = run(s, { type: 'fix', id: byKind(s, 'rubbish'), method: 'council' });
    expect(s.story.phase).toBe('done');
    expect(s.clock.paused).toBe(false);
    expect(s.coach?.id).toBe('start');
    expect(s.coach?.who).toBe('dad');
    expect(TUTORIAL.map((t) => t.n)).toEqual([1, 2, 3, 3]);
  });

  it('the tape plays after the opening and leads into the tutorial', () => {
    let s = run(fresh(), { type: 'storySkip' });
    expect(s.story.phase).toBe('tape');
    expect(TAPE_PAGES).toBe(SPEECH.length + 1);
    expect(advanceTime(s, T * 3).clock.quarter).toBe(0);
    s = Array.from({ length: TAPE_PAGES }).reduce<GameState>((x) => next(x), s);
    expect(s.story.phase).toBe('tutorial');
    expect(s.clock.paused).toBe(true);
  });

  it('replaying the tape pauses the game and returns to it', () => {
    let s = run(start(), { type: 'playTape' });
    expect(s.story.replay).toBe(true);
    expect(advanceTime(s, T).clock.quarter).toBe(0);
    s = run(s, { type: 'storySkip' });
    expect(s.story.replay).toBe(false);
    expect(s.story.phase).toBe('done');
  });

  it('coach lines come once each, and struggles bring a story about the great-grandfather', () => {
    let s = run(start(), { type: 'togglePanel', panel: 'vision' });
    expect(s.coach?.id).toBe('firstVision');
    s = run(s, { type: 'dismissCoach' }, { type: 'togglePanel', panel: 'vision' }, { type: 'togglePanel', panel: 'vision' });
    expect(s.coach).toBeNull();
    const sad = run({ ...s, metrics: { ...s.metrics, happiness: 30 } }, { type: 'toast', text: 'x' });
    expect(sad.coach?.id).toBe('struggle');
    expect(sad.coach?.lines.length).toBe(3);
    expect(storyText(sad, sad.coach!.lines[0])).toBe('I see you are struggling to keep the people satisfied. It\'s fine. It\'s not an easy job.');
    const again = run({ ...sad, coach: null }, { type: 'toast', text: 'y' });
    expect(again.coach).toBeNull();
  });

  it('the father is Father in English and Ayah in BM, for every community', () => {
    for (const community of ['malay', 'chinese', 'indian', 'iban', 'kadazan'] as const) {
      const s = fresh({ community });
      expect(characters(s).dad.name).toBe('Father');
      expect(characters({ ...s, lang: 'ms' }).dad.name).toBe('Ayah');
    }
    expect(characters(fresh({ community: 'chinese' })).gg.name).toBe('Soon Huat');
    expect(characters(fresh({ community: 'indian' })).gg.name).toBe('Siva');
    expect(characters(fresh({ community: 'iban' })).gg.name).toBe('Renggi');
  });

  it('scene 1: Father congratulates his son or daughter and names the branch town and state', () => {
    const convo = OPENING[0];
    const son = fresh({ name: 'Amir', gender: 'm', stateId: 'selangor' });
    const daughter = fresh({ name: 'Mei Ling', gender: 'f', stateId: 'sarawak' });
    expect(storyText(son, convo.say!.text)).toMatch(/^Congrats, my son! .* local branch leader in Klang, Selangor\. .*Are you ready for your first job\?$/);
    expect(storyText(daughter, convo.say!.text)).toMatch(/^Congrats, my daughter! .* in Kuching, Sarawak\./);
    expect(storyText({ ...daughter, lang: 'ms' }, convo.say!.text)).toMatch(/^Tahniah, anakku! .* di Kuching, Sarawak\./);
    const [ready, unsure] = convo.choices!.options;
    expect(storyText(son, ready.reply!)).toBe('Good! That\'s the spirit!');
    expect(storyText(daughter, unsure.reply!)).toMatch(/^Don't worry, Mei Ling\. /);
  });

  it('scene 2: the rival accuses you of nepotism and answers each choice differently', () => {
    const office = OPENING[1];
    const s = run(fresh(), { type: 'setRivalName', name: 'Iskandar' });
    expect(storyText(s, office.text)).toMatch(/2026 student council election/);
    expect(storyText(s, office.say!.text)).toMatch(/nepotism/);
    const [unite, dismiss] = office.choices!.options.map((o) => storyText(s, o.reply!));
    expect(unite).toMatch(/fair and square in the future\. Just you wait!$/);
    expect(dismiss).toMatch(/I was right all along!$/);
    expect(storyText(s, office.news!)).toMatch(/^Iskandar has joined Parti \w+, and says he will take Klang from you the proper way\.$/);
  });

  it('scene 3 and the tape: Father, the five visions and passing the baton', () => {
    const s = run(fresh({ name: 'Nurul' }), { type: 'setRivalName', name: 'Iskandar' });
    const home = OPENING.find((sc) => sc.id === 'home')!;
    expect(storyText(s, home.say!.text)).toMatch(/^You must have been discouraged by Iskandar's words just now\. Don't be\./);
    expect(SPEECH.length).toBe(4);
    expect(SPEECH[2].map((l) => l.goal)).toEqual(['family', 'home', 'future', 'trust', 'union']);
    expect(storyText(s, SPEECH[2][4].text)).toMatch(/united across all ethnicities and religions/);
    expect(storyText(s, TAPE.hopes.text)).toMatch(/His five visions are now your goals/);
    const [baton, start] = TAPE.hopes.say.map((l) => storyText(s, l.text));
    expect(baton).toMatch(/pass it to you too, Nurul\.$/);
    expect(start).toMatch(/prove to Iskandar that you can do your job well\.$/);
    for (const v of VISION_GOALS) expect(SPEECH[2].find((l) => l.goal === v.id)).toBeDefined();
  });

  it('the tutorial: Father\'s four lines, and goal 5 is One Malaysia, United', () => {
    const s = fresh();
    expect(TUTORIAL.map((t) => storyText(s, t.line).split(/[.!]/)[0])).toEqual([
      'That drain is blocked', 'But some things can\'t be fixed even if the people volunteer, so you have to know who to contact',
      'The people see and experience these problems first-hand', 'There you go',
    ]);
    expect(TUTORIAL[0].line.en).toMatch(/flood the street/);
    expect(VISION_GOALS.find((v) => v.id === 'union')!.title.en).toBe('One Malaysia, United');
  });

  it('the rival\'s typed name is used in every later line, not a fixed name', () => {
    for (const name of ['Iskandar', 'Ah Beng', 'Kumar']) {
      const s = run(fresh({ community: 'kadazan' }), { type: 'setRivalName', name });
      const home = OPENING.find((sc) => sc.id === 'home')!;
      for (const t of [OPENING[1].news!, home.say!.text, TAPE.hopes.say[1].text]) expect(storyText(s, t)).toContain(name);
      expect(characters(s).rival.name).toBe(name);
      const saved = parseSave(serialize(s), T);
      expect(saved.status === 'ok' && characters(saved.state).rival.name).toBe(name);
    }
  });

  it('struggle stories name the great-grandfather, and the election is after 1963', () => {
    const s = fresh({ community: 'kadazan' });
    for (const story of STRUGGLES) expect(storyText(s, story[0])).toMatch(/your great-grandfather/i);
    expect(storyText(s, STRUGGLES[0][0])).toBe('In 1974, your great-grandfather, Jaimin, lost an election by 212 votes.');
    for (const story of STRUGGLES) for (const line of story) {
      for (const y of line.en.match(/\b(19\d\d)\b/g) ?? []) expect(Number(y)).toBeGreaterThan(1963);
    }
  });

  it('at level-up the rival is still dismissive', () => {
    const s = run(fresh(), { type: 'setRivalName', name: 'Iskandar' });
    expect(storyText(s, RIVAL_LEVEL_UP)).toBe('Hmph, I was already an ADUN while you were still cleaning up the drain. You are nowhere near qualified to be an ADUN.');
  });

  it('the player names the rival when he first appears', () => {
    let s = fresh({ community: 'chinese' });
    expect(s.rivalName).toBe('');
    expect(characters(s).rival.name).toBe('Jun Wei');
    expect(OPENING.findIndex((sc) => sc.nameRival)).toBe(1);
    s = run(s, { type: 'setRivalName', name: '  Kenny   Lim' });
    expect(characters(s).rival.name).toBe('Kenny Lim');
    expect(storyText(s, OPENING[1].news!)).toMatch(/^Kenny Lim has joined .* says he will/);
    expect(characters(run(s, { type: 'setRivalName', name: '   ' })).rival.name).toBe('Jun Wei');
    expect(run(s, { type: 'setRivalName', name: 'x'.repeat(40) }).rivalName.length).toBe(24);
  });

  it('every great-grandfather took part in the Malaysia talks', () => {
    const home = OPENING.find((sc) => sc.id === 'home')!;
    for (const community of ['malay', 'indian', 'kadazan'] as const) {
      expect(storyText(fresh({ community }), home.historyText!)).toMatch(/talks that formed Malaysia in 1962 and 1963/);
      expect(storyText(fresh({ community }), home.dyk!)).toMatch(/Cobbold Commission/);
    }
  });

  it('BM text exists for every opening scene and choice', () => {
    for (const sc of OPENING) {
      expect(sc.text.ms.length).toBeGreaterThan(10);
      for (const o of sc.choices?.options ?? []) expect(o.text.ms.length).toBeGreaterThan(1);
    }
    expect(run(fresh(), { type: 'setLang', lang: 'ms' }).lang).toBe('ms');
    expect(playOpening(fresh()).story.phase).toBe('tape');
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
    const ids = ['jambatan', 'tunas', 'akar', 'pelita', 'benteng'] as const;
    const scores = ids.map((p) => newPrototype(p).metrics.corruption);
    expect(new Set(scores).size).toBe(1);
    expect(new Set(ids.map((p) => newCampaign({ ...CHAR, partyId: p }).metrics.happiness)).size).toBe(1);
  });

  it('construction finishes on the game clock', () => {
    const s = advanceTime(newPrototype('jambatan', T), T);
    expect(s.built).toHaveLength(1);
  });
});
