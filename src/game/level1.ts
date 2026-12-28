// Level 1 rules: local complaints, branch money and the goal checklist. Pure functions only.
import {
  COMPLAINTS, k, L1, LEVEL1_GOALS, METHODS, PLACES, SPOT_COUNT,
  type ComplaintKind, type FixMethod, type GoalDef,
} from '../data/level1';
import { applyEffects, clamp, freeContractors, withToast, type Complaint, type GameState } from './core';
import { nextRandom } from './rng';

const KINDS: ComplaintKind[] = ['pothole', 'drain', 'rubbish'];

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

/** Why a method can't be used right now, or null if it can. */
export function methodBlocked(s: GameState, c: Complaint, m: FixMethod): string | null {
  if (c.job) return 'Already being fixed.';
  if (m === 'contractor') {
    if (freeContractors(s) <= 0) return 'All contractors are busy. One frees up when a job finishes.';
    if (s.treasury < k(COMPLAINTS[c.kind].cost) - 1e-9) return 'Not enough Funds. Dues arrive at the end of the quarter, or hold a fundraiser.';
  }
  if (m === 'council' && councilBusy(s) >= L1.councilSlots) return `The council is already handling ${L1.councilSlots} of your reports.`;
  if (m === 'gotong') {
    if (!COMPLAINTS[c.kind].gotong) return 'Potholes need a road crew and asphalt. Residents can\'t fix them safely.';
    if (s.usedThisQuarter.gotong) return 'Your volunteers already did a gotong-royong this quarter.';
  }
  return null;
}

export function fixComplaint(s: GameState, id: number, m: FixMethod): GameState {
  const c = s.complaints.find((x) => x.id === id);
  if (!c) return s;
  const blocked = methodBlocked(s, c, m);
  if (blocked) return withToast(s, blocked, 'bad');
  const def = METHODS[m];
  let next: GameState = {
    ...s,
    openComplaint: null,
    complaints: s.complaints.map((x) => (x.id === id ? { ...x, job: { method: m, left: def.quarters, total: def.quarters } } : x)),
    usedThisQuarter: m === 'gotong' ? { ...s.usedThisQuarter, gotong: true } : s.usedThisQuarter,
  };
  if (m === 'contractor') next = applyEffects(next, { treasury: -k(COMPLAINTS[c.kind].cost) }, `Contractor hired: ${complaintTitle(c)}`);
  const msg = m === 'contractor' ? 'A contractor is on the way to' : m === 'council' ? 'Report sent to the council about' : 'Residents are organising a gotong-royong at';
  return withToast(next, `${msg} ${c.place}.`, 'good');
}

function completeFix(s: GameState, c: Complaint): GameState {
  const m = c.job!.method;
  const next = applyEffects(
    { ...s, complaints: s.complaints.filter((x) => x.id !== c.id) },
    { metrics: { happiness: METHODS[m].happiness } },
    `${complaintTitle(c)} fixed ${METHODS[m].short}`,
  );
  const stats = {
    fixed: s.stats.fixed + 1,
    councilFixed: s.stats.councilFixed + (m === 'council' ? 1 : 0),
    gotongDone: s.stats.gotongDone + (m === 'gotong' ? 1 : 0),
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
    if (c.job && c.job.method !== 'council') { aged.push(c); continue; }
    const age = c.age + 1;
    if (c.job) {
      s = applyEffects(s, { metrics: { happiness: -L1.dragWaiting } }, `${complaintTitle(c)}: still waiting for the council`);
      aged.push({ ...c, age });
      continue;
    }
    const drag = age > L1.oldAge ? L1.dragOld : L1.dragUntouched;
    s = applyEffects(s, { metrics: { happiness: -drag } }, `${complaintTitle(c)}: still not fixed`);
    let escalated = c.escalated;
    if (!escalated && age >= L1.oldAge) {
      const esc = COMPLAINTS[c.kind].escalation;
      const text = fillPlace(esc.text, c.place);
      s = applyEffects(s, { metrics: { happiness: esc.happiness } }, text);
      notes.push(`${text}. Old problems get worse.`);
      escalated = true;
    }
    aged.push({ ...c, age, escalated });
  }
  s = { ...s, complaints: aged };

  // New complaints. The town never runs out of problems.
  let seed = s.seed;
  const roll = () => { const r = nextRandom(seed); seed = r.seed; return r.value; };
  let spawn = untouched(s).length < L1.maxOpen ? 1 : 0;
  if (spawn && untouched(s).length + 1 < L1.maxOpen && roll() < L1.secondSpawnChance) spawn = 2;
  const complaints = [...s.complaints];
  let nextId = s.nextId;
  for (let i = 0; i < spawn; i++) {
    const count = (kind: ComplaintKind) => complaints.filter((c) => c.kind === kind).length;
    const fewest = Math.min(...KINDS.map(count));
    const kinds = KINDS.filter((kd) => count(kd) === fewest);
    const kind = kinds[Math.floor(roll() * kinds.length)];
    const places = PLACES.filter((p) => !complaints.some((c) => c.place === p));
    const spots = Array.from({ length: SPOT_COUNT }, (_, j) => j).filter((j) => !complaints.some((c) => c.spot === j));
    if (!places.length || !spots.length) break;
    const c: Complaint = {
      id: nextId++, kind, age: 0, escalated: false, job: null,
      place: places[Math.floor(roll() * places.length)],
      spot: spots[Math.floor(roll() * spots.length)],
    };
    complaints.push(c);
    notes.push(`New complaint: ${complaintTitle(c)}.`);
  }

  const threshold = (LEVEL1_GOALS.required.find((g) => g.check.type === 'hold')!.check as { threshold: number }).threshold;
  return {
    s: {
      ...s, seed, complaints, nextId,
      happyStreak: s.metrics.happiness >= threshold ? s.happyStreak + 1 : 0,
      usedThisQuarter: { gotong: false, fundraiser: false },
    },
    notes,
  };
}

/** Progress towards one goal, 0 to 1. */
export function goalProgress(s: GameState, g: GoalDef): number {
  if (s.goalsDone.includes(g.id)) return 1;
  const c = g.check;
  if (c.type === 'count') return Math.min(1, s.stats[c.stat] / c.target);
  if (c.type === 'hold') return Math.min(1, s.happyStreak / c.quarters);
  return Math.min(1, (s.treasury * 1000) / c.target);
}

export function goalLabel(s: GameState, g: GoalDef): string {
  const c = g.check;
  if (s.goalsDone.includes(g.id)) return 'Done';
  if (c.type === 'count') return `${s.stats[c.stat]}/${c.target}`;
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
