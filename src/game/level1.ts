// Level 1 rules: local complaints, branch money and the goal checklist. Pure functions only.
import {
  agencyFor, COMPLAINTS, isOutside, k, KINDS, L1, LEVEL1_GOALS, METHODS, methodQuarters, methodsFor, PLACES, SPOT_COUNT,
  type ComplaintKind, type FixMethod, type GoalDef, type Stat,
} from '../data/level1';
import { applyEffects, clamp, freeContractors, withToast, type Complaint, type GameState } from './core';
import { nextRandom } from './rng';
import { tutorialBlock } from './story';

export const homeState = (s: Pick<GameState, 'stateId'>) => s.stateId;
export const agencyOf = (s: GameState, kind: ComplaintKind) => agencyFor(kind, homeState(s));
const repOf = (kind: ComplaintKind) => { const d = COMPLAINTS[kind]; return d.scope === 'outside' ? d.rep : 'ADUN'; };

/** "by a contractor", "by Air Selangor after your report" */
export function fixedBy(s: GameState, kind: ComplaintKind, m: FixMethod): string {
  if (m === 'agency') return `by ${agencyOf(s, kind)} after your report`;
  if (m === 'rep') return `by ${agencyOf(s, kind)} after your ${repOf(kind)} stepped in`;
  return METHODS[m].short;
}

/** What the job under way looks like in the Aduan list. */
export function jobText(s: GameState, c: Complaint): string {
  const m = c.job!.method;
  if (m === 'agency') return `Waiting for ${agencyOf(s, c.kind)}`;
  if (m === 'rep') return `Your ${repOf(c.kind)} is pushing ${agencyOf(s, c.kind)}`;
  return `Being fixed ${METHODS[m].short}`;
}

/** "Pothole at Jalan Sekolah" */
export const complaintTitle = (c: Pick<Complaint, 'kind' | 'place'>) => `${COMPLAINTS[c.kind].name} at ${c.place}`;
export const fillPlace = (text: string, place: string) => text.replaceAll('{place}', place);

export function startingComplaints(): Complaint[] {
  return [
    { id: 1, kind: 'pothole', place: PLACES[0], spot: 0, age: 0, escalated: false, job: null },
    { id: 2, kind: 'drain', place: PLACES[1], spot: 3, age: 0, escalated: false, job: null },
    { id: 3, kind: 'rubbish', place: PLACES[2], spot: 5, age: 0, escalated: false, job: null },
  ];
}

export const councilBusy = (s: GameState) => s.complaints.filter((c) => c.job?.method === 'council').length;
export const untouched = (s: GameState) => s.complaints.filter((c) => !c.job);
/** Jobs that keep residents waiting: Happiness drops each quarter they are still open. */
const slowChannel = (m: FixMethod) => m === 'council' || m === 'agency';

/** Why a method can't be used right now, or null if it can. */
export function methodBlocked(s: GameState, c: Complaint, m: FixMethod): string | null {
  if (c.job) return 'Already being fixed.';
  const tutorial = tutorialBlock(s, c, m);
  if (tutorial) return tutorial;
  const def = COMPLAINTS[c.kind];
  if (!methodsFor(c.kind).includes(m)) {
    return def.scope === 'outside' ? def.notYours : 'This one is within your power. Fix it yourself.';
  }
  if (m === 'contractor') {
    if (freeContractors(s) <= 0) return 'All contractors are busy. One frees up when a job finishes.';
    if (def.scope === 'branch' && s.treasury < k(def.cost) - 1e-9) return 'Not enough Funds. Dues arrive at the end of the quarter, or hold a fundraiser.';
  }
  if (m === 'council' && councilBusy(s) >= L1.councilSlots) return `The council is already handling ${L1.councilSlots} of your reports.`;
  if (m === 'gotong') {
    if (def.scope === 'branch' && def.noGotong) return def.noGotong;
    if (s.usedThisQuarter.gotong) return 'Your volunteers already did a gotong-royong this quarter.';
  }
  if (m === 'rep' && s.usedThisQuarter.rep) return 'Your ADUN and MP already took up a case from you this quarter.';
  return null;
}

export function fixComplaint(s: GameState, id: number, m: FixMethod): GameState {
  const c = s.complaints.find((x) => x.id === id);
  if (!c) return s;
  const blocked = methodBlocked(s, c, m);
  if (blocked) return withToast(s, blocked, 'bad');
  const def = COMPLAINTS[c.kind];
  const q = methodQuarters(c.kind, m);
  let next: GameState = {
    ...s,
    openComplaint: null,
    complaints: s.complaints.map((x) => (x.id === id ? { ...x, job: { method: m, left: q, total: q } } : x)),
    usedThisQuarter: { ...s.usedThisQuarter, gotong: s.usedThisQuarter.gotong || m === 'gotong', rep: s.usedThisQuarter.rep || m === 'rep' },
  };
  if (m === 'contractor' && def.scope === 'branch') next = applyEffects(next, { treasury: -k(def.cost) }, `Contractor hired: ${complaintTitle(c)}`);
  const msg = {
    contractor: `A contractor is on the way to ${c.place}.`,
    council: `Report sent to the council about ${c.place}.`,
    gotong: `Residents are organising a gotong-royong at ${c.place}.`,
    agency: `Report sent to ${agencyOf(s, c.kind)} about ${c.place}.`,
    rep: `Your ${repOf(c.kind)} is taking up ${c.place} with ${agencyOf(s, c.kind)}.`,
  }[m];
  return withToast(next, msg, 'good');
}

function completeFix(s: GameState, c: Complaint): GameState {
  const m = c.job!.method;
  const next = applyEffects(
    { ...s, complaints: s.complaints.filter((x) => x.id !== c.id) },
    { metrics: { happiness: METHODS[m].happiness } },
    `${complaintTitle(c)} fixed ${fixedBy(s, c.kind, m)}`,
  );
  const stats = {
    fixed: s.stats.fixed + 1,
    councilFixed: s.stats.councilFixed + (m === 'council' ? 1 : 0),
    gotongDone: s.stats.gotongDone + (m === 'gotong' ? 1 : 0),
    escalatedFixed: s.stats.escalatedFixed + (m === 'agency' || m === 'rep' ? 1 : 0),
  };
  return withToast({ ...next, stats }, `${complaintTitle(c)} is fixed. Happiness +${METHODS[m].happiness}.`, 'good');
}

/** Move every job forward by a fraction of a quarter; finish the ones that are done. */
export function progressJobs(s: GameState, frac: number): GameState {
  let next: GameState = {
    ...s,
    complaints: s.complaints.map((c) => (c.job ? { ...c, job: { ...c.job, left: c.job.left - frac } } : c)),
  };
  for (const c of next.complaints.filter((x) => x.job && x.job.left <= 1e-9)) next = completeFix(next, c);
  return next;
}

export function fundraiser(s: GameState): GameState {
  if (s.usedThisQuarter.fundraiser) return withToast(s, 'You already held a fundraiser this quarter.', 'bad');
  const next = applyEffects(
    { ...s, usedThisQuarter: { ...s.usedThisQuarter, fundraiser: true } },
    { treasury: k(L1.fundraiser), metrics: { happiness: L1.fundraiserHappiness } },
    'Fundraiser dinner (some residents are tired of being asked for money)',
  );
  return withToast(next, `Fundraiser raised RM ${L1.fundraiser}k.`, 'good');
}

export const donations = (happiness: number) =>
  clamp(Math.floor((happiness - 50) / 5) * L1.donationPer5, 0, L1.donationMax);

/**
 * The kind of the next complaint: one that is not open now and not among the last few,
 * so the town keeps throwing up different problems. Outside complaints wait until the
 * player has seen a report, and only a couple are open at once.
 */
function pickKind(open: Complaint[], recent: ComplaintKind[], quarter: number, roll: () => number): ComplaintKind | undefined {
  const outsideOpen = open.filter((c) => isOutside(c.kind)).length;
  const allowed = KINDS.filter((kd) => !open.some((c) => c.kind === kd)
    && (!isOutside(kd) || (quarter >= L1.outsideFrom && outsideOpen < L1.maxOutside)));
  const fresh = allowed.filter((kd) => !recent.includes(kd));
  const pool = fresh.length ? fresh : allowed;
  return pool.length ? pool[Math.floor(roll() * pool.length)] : undefined;
}

/**
 * Pick when the coming quarter's new complaints arrive: one, sometimes two, at random times
 * in the quarter. Spreading them out means the player isn't left waiting for the report.
 */
export function scheduleArrivals(s: GameState): GameState {
  let seed = s.seed;
  const roll = () => { const r = nextRandom(seed); seed = r.seed; return r.value; };
  const count = roll() < L1.secondSpawnChance ? 2 : 1;
  const at = Array.from({ length: count }, () => L1.arriveFrom + roll() * (L1.arriveTo - L1.arriveFrom)).sort((x, y) => x - y);
  return { ...s, seed, arrivals: at };
}

/** New complaints whose time has come. The town never runs out of problems, but never has more than L1.maxOpen waiting. */
export function arriveComplaints(s0: GameState): GameState {
  let s = s0;
  const now = s.clock.elapsed / s.clock.tickSeconds;
  while (s.arrivals.length && s.arrivals[0] <= now + 1e-9) {
    s = { ...s, arrivals: s.arrivals.slice(1) };
    if (untouched(s).length >= L1.maxOpen) continue;
    let seed = s.seed;
    const roll = () => { const r = nextRandom(seed); seed = r.seed; return r.value; };
    const kind = pickKind(s.complaints, s.recentKinds ?? [], s.clock.quarter, roll);
    const places = PLACES.filter((p) => !s.complaints.some((c) => c.place === p));
    const spots = Array.from({ length: SPOT_COUNT }, (_, j) => j).filter((j) => !s.complaints.some((c) => c.spot === j));
    if (!kind || !places.length || !spots.length) { s = { ...s, seed }; continue; }
    const c: Complaint = {
      id: s.nextId, kind, age: 0, escalated: false, job: null, fresh: true,
      place: places[Math.floor(roll() * places.length)],
      spot: spots[Math.floor(roll() * spots.length)],
    };
    const note = `New complaint: ${complaintTitle(c)}${isOutside(kind) ? '. This one is outside your power: escalate it.' : '.'}`;
    s = withToast({
      ...s, seed, nextId: s.nextId + 1,
      complaints: [...s.complaints, c],
      recentKinds: [...(s.recentKinds ?? []), kind].slice(-L1.recentMemory),
      arrivalNotes: [...s.arrivalNotes, note],
    }, note);
  }
  return s;
}

/** End-of-quarter rules for Level 1. Returns the new state and notes for the report. */
export function endQuarterL1(s0: GameState): { s: GameState; notes: string[] } {
  let s = s0;
  const notes: string[] = [];

  s = applyEffects(s, { treasury: k(L1.dues) }, 'Member dues');
  const don = donations(s.metrics.happiness);
  if (don > 0) s = applyEffects(s, { treasury: k(don) }, `Donations from happy residents (Happiness ${Math.round(s.metrics.happiness)})`);
  s = applyEffects(s, { treasury: -k(L1.rent) }, 'Branch office rent and bills');

  // Open complaints age. People notice what is still broken.
  const aged: Complaint[] = [];
  for (const c of s.complaints) {
    if (c.fresh) { aged.push({ ...c, fresh: false }); continue; }
    if (c.job && !slowChannel(c.job.method)) { aged.push(c); continue; }
    const age = c.age + 1;
    if (c.job) {
      const who = c.job.method === 'council' ? 'the council' : agencyOf(s, c.kind);
      s = applyEffects(s, { metrics: { happiness: -L1.dragWaiting } }, `${complaintTitle(c)}: still waiting for ${who}`);
      aged.push({ ...c, age });
      continue;
    }
    const drag = age > L1.oldAge ? L1.dragOld : L1.dragUntouched;
    s = applyEffects(s, { metrics: { happiness: -drag } }, `${complaintTitle(c)}: still not fixed`);
    let escalated = c.escalated;
    if (!escalated && age >= L1.oldAge) {
      const esc = COMPLAINTS[c.kind].worsens;
      const text = fillPlace(esc.text, c.place);
      s = applyEffects(s, { metrics: { happiness: esc.happiness } }, text);
      notes.push(`${text}. Old problems get worse.`);
      escalated = true;
    }
    aged.push({ ...c, age, escalated });
  }
  s = { ...s, complaints: aged };

  const threshold = (LEVEL1_GOALS.required.find((g) => g.check.type === 'hold')!.check as { threshold: number }).threshold;
  const next = scheduleArrivals({
    ...s,
    arrivalNotes: [],
    happyStreak: s.metrics.happiness >= threshold ? s.happyStreak + 1 : 0,
    usedThisQuarter: { gotong: false, fundraiser: false, rep: false },
  });
  return { s: next, notes: [...s.arrivalNotes, ...notes] };
}

const countOf = (s: GameState, stats: Stat[]) => stats.reduce((a, st) => a + (s.stats[st] ?? 0), 0);

/** Progress towards one goal, 0 to 1. */
export function goalProgress(s: GameState, g: GoalDef): number {
  if (s.goalsDone.includes(g.id)) return 1;
  const c = g.check;
  if (c.type === 'count') return Math.min(1, countOf(s, c.stats) / c.target);
  if (c.type === 'hold') return Math.min(1, s.happyStreak / c.quarters);
  return Math.min(1, (s.treasury * 1000) / c.target);
}

export function goalLabel(s: GameState, g: GoalDef): string {
  const c = g.check;
  if (s.goalsDone.includes(g.id)) return 'Done';
  if (c.type === 'count') return `${countOf(s, c.stats)}/${c.target}`;
  if (c.type === 'hold') return `${Math.min(s.happyStreak, c.quarters)}/${c.quarters} quarters`;
  return `RM ${Math.floor(s.treasury * 1000)}k/${c.target}k`;
}

export const levelReady = (s: GameState) =>
  s.hqLevel === 1
  && LEVEL1_GOALS.required.every((g) => s.goalsDone.includes(g.id))
  && LEVEL1_GOALS.optional.some((g) => s.goalsDone.includes(g.id));

/** Tick off goals as they are met. Ticked goals stay ticked. */
export function latchGoals(s: GameState): GameState {
  if (s.hqLevel !== 1) return s;
  const all = [...LEVEL1_GOALS.required, ...LEVEL1_GOALS.optional];
  const newly = all.filter((g) => !s.goalsDone.includes(g.id) && goalProgress(s, g) >= 1);
  if (!newly.length) return s;
  let next: GameState = { ...s, goalsDone: [...s.goalsDone, ...newly.map((g) => g.id)] };
  for (const g of newly) next = withToast(next, `Goal done: ${g.title}`, 'good');
  if (levelReady(next)) next = withToast(next, 'All goals done. Tap Level up!', 'good');
  return next;
}
