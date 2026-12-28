import { useState, type Dispatch, type ReactNode } from 'react';
import { BUILDINGS } from '../data/buildings';
import { quarterName } from '../data/clock';
import { EVENTS } from '../data/events';
import { COMPLAINTS, L1, LEVEL1_GOALS, type GoalDef } from '../data/level1';
import { METRICS, type MetricId } from '../data/metrics';
import { PARTIES } from '../data/parties';
import { HQ_LEVELS } from '../data/progression';
import { STATE_MAPS } from '../data/stateMaps';
import { STATES } from '../data/states';
import { fill, formatMonths, formatRM, seatSplit, stateStatus, TOWN_NAMES } from '../game/selectors';
import { tutorialTarget } from '../game/story';
import { VisionPanel } from './Story';
import { complaintTitle, councilBusy, goalLabel, goalProgress, jobText, levelReady } from '../game/level1';
import { FAST_TRACK_COST, freeContractors, freeSlot, type Action, type GameState, type LedgerKey, type Report } from '../game/state';
import { Glyph } from '../render/Glyph';
import { formatMetric, metricTone } from './TopBar';

type Props = { g: GameState; dispatch: Dispatch<Action> };

/** A bar with a marker line, e.g. a danger level or the majority mark. */
export function Bar({ pct, mark, color, className = '' }: { pct: number; mark?: number; color?: string; className?: string }) {
  return (
    <i className={`bar ${className}`}>
      <b style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%`, background: color }} />
      {mark !== undefined && <em style={{ left: `${mark * 100}%` }} />}
    </i>
  );
}

/** An everyday word. Tap it to see the official term. */
export function Term({ label, official, explain }: { label: string; official: string; explain?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="term">
      <button className="term-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} title="Tap for the official term">{label}</button>
      {open && <span className="term-pop" role="note">Official term: <b>{official}</b>{explain && <><br />{explain}</>}</span>}
    </span>
  );
}

function GoalRow({ g, goal }: { g: GameState; goal: GoalDef }) {
  const done = g.goalsDone.includes(goal.id);
  return (
    <li className={`goal ${done ? 'done' : ''}`} title={goal.hint}>
      <span className="tick">{done ? <Glyph name="check" size={12} stroke={3} /> : null}</span>
      <div>
        <div className="goal-head"><span>{goal.title}</span><em>{goalLabel(g, goal)}</em></div>
        {!done && <Bar pct={goalProgress(g, goal)} className="goal-bar" />}
      </div>
    </li>
  );
}

/** Always visible: what to do next. Level goals in the real game; missions in the prototype. */
export function GoalsCard({ g, dispatch }: Props) {
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth > 700);
  const lvl = HQ_LEVELS.find((l) => l.level === g.hqLevel)!;

  if (g.mode === 'prototype') {
    return (
      <aside className={`goals glass ${open ? '' : 'closed'}`} aria-label="Missions">
        <button className="goals-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span><small>Level 3 prototype</small><b>Missions</b></span><Glyph name="chevron" size={14} stroke={2.2} />
        </button>
        {open && g.quests.map((q) => {
          const done = q.progress >= q.goal;
          return (
            <div key={q.id} className={`quest q-${q.type} ${done ? 'done' : ''}`}>
              <small>{q.type === 'main' ? 'Main story' : q.type === 'side' ? 'Side quest' : 'Season'}</small>
              <div className="q-title"><b>{q.title}</b><em>{q.progress}/{q.goal}</em></div>
              <Bar pct={q.progress / q.goal} className="q-bar" />
              {done && !q.claimed && <button className="btn green q-claim" onClick={() => dispatch({ type: 'claimQuest', id: q.id })}>Claim {q.reward}</button>}
            </div>
          );
        })}
      </aside>
    );
  }

  const ready = levelReady(g);
  const done = LEVEL1_GOALS.required.filter((x) => g.goalsDone.includes(x.id)).length
    + (LEVEL1_GOALS.optional.some((x) => g.goalsDone.includes(x.id)) ? 1 : 0);
  return (
    <aside className={`goals glass ${open ? '' : 'closed'} ${ready ? 'ready' : ''}`} aria-label="Goals">
      <button className="goals-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span><small>Level {g.hqLevel} · {lvl.title}</small><b>{g.hqLevel === 1 ? 'Goals to become ADUN' : 'Level 2: ADUN'}</b></span>
        <span className="goals-count">{g.hqLevel === 1 && `${done}/3`}<Glyph name="chevron" size={14} stroke={2.2} /></span>
      </button>
      {open && g.hqLevel === 1 && (
        <>
          <ul className="goal-list">{LEVEL1_GOALS.required.map((x) => <GoalRow key={x.id} g={g} goal={x} />)}</ul>
          <div className="goal-or">Plus any one of these</div>
          <ul className="goal-list">{LEVEL1_GOALS.optional.map((x) => <GoalRow key={x.id} g={g} goal={x} />)}</ul>
        </>
      )}
      {open && g.hqLevel === 2 && (
        <p className="goal-next">Level 2 goals arrive in the next update. Complaints keep coming, so keep {TOWN_NAMES[PARTIES[g.partyId].homeTown]} happy. Your progress is saved.</p>
      )}
      {ready && <button className="btn green wide level-btn" onClick={() => dispatch({ type: 'levelUp' })}><Glyph name="star" size={14} stroke={2.4} /> Level up</button>}
    </aside>
  );
}

const PANEL_TITLE = { aduan: 'Aduan', build: 'Bina', inbox: 'Peti Masuk', vision: 'Wawasan 2050' } as const;
const PANEL_SUB = { aduan: 'Complaints from residents', build: 'Build projects', inbox: 'Reports and decisions', vision: 'Vision 2050: Tok Harun\'s five hopes' } as const;

/** The single side menu. Opened from the dock, the numbers, or by clicking a state. */
export function Drawer({ g, dispatch }: Props) {
  if (!g.panel) return null;
  const close = (
    <button className="dr-close" onClick={() => dispatch({ type: 'closePanel' })} aria-label="Close menu">
      <Glyph name="close" size={16} stroke={2.2} />
    </button>
  );
  if (g.panel === 'details') return <DetailsPanel g={g} dispatch={dispatch} close={close} />;
  return (
    <aside className="drawer glass" aria-label={PANEL_SUB[g.panel]}>
      <div className="dr-head">
        <div><b>{PANEL_TITLE[g.panel]}</b><small>{PANEL_SUB[g.panel]}</small></div>
        {close}
      </div>
      <div className="dr-body">
        {g.panel === 'aduan' && <Aduan g={g} dispatch={dispatch} />}
        {g.panel === 'build' && <Build g={g} dispatch={dispatch} />}
        {g.panel === 'inbox' && <Inbox g={g} dispatch={dispatch} />}
        {g.panel === 'vision' && <VisionPanel g={g} dispatch={dispatch} />}
      </div>
    </aside>
  );
}

function ageText(age: number, escalated: boolean) {
  if (escalated) return 'Getting worse';
  if (age === 0) return 'New';
  return `${age} quarter${age > 1 ? 's' : ''} old`;
}

function Aduan({ g, dispatch }: Props) {
  const free = freeContractors(g);
  const target = tutorialTarget(g).complaint;
  return (
    <>
      <div className="capacity">
        <span><Glyph name="hardhat" size={13} /> Contractors <b>{free}/{g.builders} free</b></span>
        <span><Glyph name="council" size={13} /> Council <b>{L1.councilSlots - councilBusy(g)}/{L1.councilSlots} free</b></span>
        <span><Glyph name="people" size={13} /> Gotong-royong <b>{g.usedThisQuarter.gotong ? 'used' : 'ready'}</b></span>
        <span><Glyph name="megaphone" size={13} /> ADUN/MP <b>{g.usedThisQuarter.rep ? 'used' : 'ready'}</b></span>
      </div>
      {g.complaints.length === 0 && <p className="muted small">No complaints right now. New ones come in every quarter.</p>}
      <ul className="complaints">
        {[...g.complaints].sort((a, b) => Number(!!a.job) - Number(!!b.job) || b.age - a.age).map((c) => {
          const def = COMPLAINTS[c.kind];
          const outside = def.scope === 'outside';
          return (
            <li key={c.id} className={`${c.job ? 'working' : ''} ${c.escalated ? 'worse' : ''} ${c.id === target ? 'tut' : ''}`}>
              <span className={`c-ic ${outside ? 'outside' : ''}`}><Glyph name={def.glyph} size={18} /></span>
              <div className="c-main">
                <b>{complaintTitle(c)}</b>
                {c.job ? (
                  <>
                    <small>{jobText(g, c)} · {formatMonths(c.job.left)} left</small>
                    <Bar pct={1 - c.job.left / c.job.total} className="c-bar" />
                  </>
                ) : <small>{ageText(c.age, c.escalated)} · {outside ? 'Outside your power' : def.malay}</small>}
              </div>
              {!c.job && (
                <button className={`btn ${outside ? 'blue' : 'green'}`} onClick={() => dispatch({ type: 'openComplaint', id: c.id })}>
                  {outside ? 'Escalate' : 'Fix'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="fundraise">
        <div>
          <b>Short of money?</b>
          <small>Hold a fundraiser: +RM {L1.fundraiser}k now, Happiness {L1.fundraiserHappiness}. Once a quarter.</small>
        </div>
        <button className="btn blue" disabled={g.usedThisQuarter.fundraiser} onClick={() => dispatch({ type: 'fundraiser' })}>
          {g.usedThisQuarter.fundraiser ? 'Done' : 'Fundraiser'}
        </button>
      </div>
    </>
  );
}

const JURIS_LABEL = { state: 'State List', concurrent: 'Concurrent List', federal: 'Federal List' };

function Build({ g, dispatch }: Props) {
  const party = PARTIES[g.partyId];
  const idle = freeContractors(g);
  return (
    <>
      <h4>Under construction <span className="muted">{idle} of {g.builders} contractors free</span></h4>
      {g.constructions.length === 0 && <p className="muted small">Nothing yet. Your contractors are idle.</p>}
      {g.constructions.map((c, i) => {
        const b = BUILDINGS.find((x) => x.id === c.buildingId)!;
        return (
          <div key={i} className="construction">
            <div className="c-row"><b>{b.name}</b><span>{formatMonths(c.left)} left</span></div>
            <Bar pct={1 - c.left / c.total} className="c-bar" />
            <button className="btn blue" onClick={() => dispatch({ type: 'fastTrack', index: i })} title="Spend Political Capital to finish now">
              <Glyph name="star" size={12} stroke={2.2} /> Fast-track · {FAST_TRACK_COST} PC
            </button>
          </div>
        );
      })}

      <h4>Build</h4>
      <ul className="build-list">
        {BUILDINGS.map((b) => {
          const locked = b.unlockLevel > g.hqLevel;
          const plots = STATE_MAPS[party.homeState]?.slots[b.id]?.length ?? 0;
          const free = locked ? 0 : plots - [...g.built, ...g.constructions].filter((p) => p.buildingId === b.id).length;
          const full = !locked && freeSlot(g, b.id) < 0;
          return (
            <li key={b.id} className={locked ? 'locked' : ''}>
              <div>
                <b>{b.name}</b>
                <small>{b.effect}</small>
                <span className={`juris ${b.jurisdiction}`}>{JURIS_LABEL[b.jurisdiction]}</span>
                {!locked && <span className="plots">{free} of {plots} plots free</span>}
              </div>
              {locked ? (
                <span className="b-lock" title={b.jurisdiction === 'federal' ? 'States cannot build this. Reach the federal tier.' : ''}>
                  <Glyph name="lock" size={11} /> Lv {b.unlockLevel}
                </span>
              ) : (
                <button className="btn green" disabled={full} onClick={() => dispatch({ type: 'build', buildingId: b.id })}>{formatRM(b.cost)}</button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

const KEY_LABEL: Partial<Record<LedgerKey, string>> = { treasury: 'Funds', capital: 'Political Capital', ppk: 'PPK influence' };
const keyLabel = (k: LedgerKey) => KEY_LABEL[k] ?? METRICS.find((m) => m.id === k)!.label;
function formatValue(k: LedgerKey, v: number) {
  if (k === 'treasury') return formatRM(v);
  if (k === 'capital') return `${Math.round(v)}`;
  if (k === 'ppk') return `${Math.round(v)}%`;
  return formatMetric(METRICS.find((m) => m.id === k)!, v);
}
function formatDelta(k: LedgerKey, d: number) {
  const sign = d > 0 ? '+' : '−';
  if (k === 'treasury') return `${sign}${formatRM(Math.abs(d))}`;
  const n = Math.abs(d);
  return `${sign}${Number.isInteger(n) ? n : n.toFixed(1)}${k === 'ppk' ? '%' : ''}`;
}
const goodDelta = (k: LedgerKey, d: number) => {
  if (k === 'ppk') return d < 0;
  const m = METRICS.find((x) => x.id === k);
  return m ? (m.higherIsBetter ? d > 0 : d < 0) : d > 0;
};

/** Why each number moved this quarter, in plain words. */
export function ReportView({ report }: { report: Report }) {
  return (
    <div className="report">
      {report.lines.length === 0 && <p className="muted small">Nothing changed this quarter.</p>}
      {report.lines.map((l) => {
        const d = l.to - l.from;
        return (
          <div key={l.key} className="r-line">
            <div className="r-head">
              <b>{keyLabel(l.key)}</b>
              <span>{formatValue(l.key, l.from)} <Glyph name="chevron" size={10} stroke={2.4} /> <b>{formatValue(l.key, l.to)}</b></span>
              {Math.abs(d) > 1e-9 && <em className={goodDelta(l.key, d) ? 'good' : 'bad'}>{formatDelta(l.key, d)}</em>}
            </div>
            <ul>
              {l.reasons.map((r) => (
                <li key={r.text}><span>{r.text}</span><em className={goodDelta(l.key, r.delta) ? 'good' : 'bad'}>{formatDelta(l.key, r.delta)}</em></li>
              ))}
            </ul>
          </div>
        );
      })}
      {report.notes.length > 0 && <ul className="r-notes">{report.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>
  );
}

function Inbox({ g, dispatch }: Props) {
  const party = PARTIES[g.partyId];
  const [openQ, setOpenQ] = useState<number | null>(g.reports[0]?.quarter ?? null);
  const decisions = g.inbox.length + (g.raidActive ? 1 : 0);
  return (
    <>
      {decisions > 0 && (
        <>
          <h4>Waiting for your decision</h4>
          <div className="inbox-list">
            {g.raidActive && (
              <button className="inbox-item raid" onClick={() => dispatch({ type: 'openEvent', id: 'ppk-fake-news' })}>
                <b>PPK raid: fake news in {TOWN_NAMES[party.secondTown]}</b>
                <small>Enemy raid · respond within {formatMonths(g.raidLeft)}</small>
              </button>
            )}
            {g.inbox.map((id) => (
              <button key={id} className="inbox-item" onClick={() => dispatch({ type: 'openEvent', id })}>
                <b>{fill(EVENTS[id].title, g, TOWN_NAMES)}</b>
                <small>{EVENTS[id].kind}</small>
              </button>
            ))}
          </div>
        </>
      )}
      <h4>Quarter reports</h4>
      {g.reports.length === 0 && <p className="muted small">Your first report arrives at the end of this quarter. It explains why each number moved.</p>}
      {g.reports.map((r) => (
        <div key={r.quarter} className={`report-item ${openQ === r.quarter ? 'open' : ''}`}>
          <button onClick={() => setOpenQ(openQ === r.quarter ? null : r.quarter)} aria-expanded={openQ === r.quarter}>
            <Glyph name="report" size={14} /> <b>{quarterName(r.quarter).long}</b>
            <Glyph name="chevron" size={12} stroke={2.2} />
          </button>
          {openQ === r.quarter && <ReportView report={r} />}
        </div>
      ))}
    </>
  );
}

function SeatBar({ yours, total, color }: { yours: number; total: number; color: string }) {
  const majority = Math.floor(total / 2) + 1;
  return (
    <div className="seatbar" title={`Majority: ${majority} of ${total}`}>
      <Bar pct={yours / total} mark={majority / total} color={color} />
      <span>{yours}/{total}</span>
    </div>
  );
}

function RealStats({ id }: { id: keyof typeof STATES }) {
  const info = STATES[id];
  return (
    <div className="real">
      <h4>About {info.name}</h4>
      {info.realStats?.length ? (
        <dl className="facts">
          {info.realStats.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value} <small>{r.source}</small></dd></div>)}
        </dl>
      ) : null}
      <p className="note">{info.revenueNote}</p>
      <p className="muted small">Figures with a source are real. Every other number in the game is a game score.</p>
    </div>
  );
}

/** Details: every number you have unlocked, plus facts about the state. */
function DetailsPanel({ g, dispatch, close }: Props & { close: ReactNode }) {
  const party = PARTIES[g.partyId];
  const home = g.selected === party.homeState;
  if (g.zoom === 'country' || !home) return <StatePanel g={g} dispatch={dispatch} close={close} />;
  const metrics = METRICS.filter((m) => m.unlockLevel <= g.hqLevel);
  const next = METRICS.find((m) => m.unlockLevel > g.hqLevel);
  return (
    <aside className="drawer glass" aria-label="Details">
      <div className="dr-head">
        <div><b>Butiran</b><small>Details for {STATES[party.homeState].name}</small></div>
        {close}
      </div>
      <div className="dr-body">
        <h4>Your numbers</h4>
        <ul className="detail-metrics">
          {metrics.map((m) => {
            const v = g.metrics[m.id as MetricId];
            const span = m.max - m.min;
            return (
              <li key={m.id} className={metricTone(m, v)}>
                <div className="dm-head"><Term label={m.label} official={m.official} explain={m.explainer} /><b>{formatMetric(m, v)}</b></div>
                <Bar pct={(v - m.min) / span} mark={(m.danger - m.min) / span} />
                <small>Danger at {m.danger}: {m.dangerEvent.toLowerCase()}.</small>
              </li>
            );
          })}
        </ul>
        {g.mode === 'campaign' && (
          <p className="note">Happiness goes up when complaints get fixed. Every quarter, anything still broken pulls it down, and old problems get worse.</p>
        )}
        {next && <p className="muted small">More numbers appear as you level up. Next: {next.label} at Level {next.unlockLevel}.</p>}
        {g.mode === 'prototype' && (
          <dl className="facts">
            {(() => { const seats = seatSplit(g, g.selected); return (
              <>
                <div><dt>State seats (DUN)</dt><dd><SeatBar yours={seats.dunYours} total={seats.dunTotal} color={party.color} /></dd></div>
                <div><dt>Parliament seats</dt><dd><SeatBar yours={seats.parlYours} total={seats.parlTotal} color={party.color} /></dd></div>
              </>
            ); })()}
          </dl>
        )}
        <RealStats id={party.homeState} />
      </div>
    </aside>
  );
}

/** A state picked on the country map: who runs it, its seats, and how you can get in. */
function StatePanel({ g, dispatch, close }: Props & { close: ReactNode }) {
  const info = STATES[g.selected];
  const st = stateStatus(g, g.selected);
  const seats = seatSplit(g, g.selected);
  const party = PARTIES[g.partyId];
  const isHome = g.selected === party.homeState;
  const header =
    st.kind === 'governing' ? { tag: g.mode === 'campaign' && g.hqLevel < 3 ? 'Your home state' : 'You govern', color: party.color }
      : st.kind === 'linked' ? { tag: `Your base · unlocks at Level ${st.unlockLevel}`, color: party.colorDark }
        : st.kind === 'rival' ? { tag: `Governed by ${PARTIES[st.holder].name}`, color: PARTIES[st.holder].colorDark }
          : { tag: 'Federal Territory', color: '#7a6d52' };

  return (
    <aside className="drawer glass" aria-label={info.name}>
      <div className="dr-head colored" style={{ background: header.color }}>
        <div><b>{info.name}</b><small>{header.tag}</small></div>
        {isHome && g.zoom === 'country' && STATE_MAPS[g.selected] && (
          <button className="enter" onClick={() => dispatch({ type: 'setZoom', zoom: 'state' })}>Enter state</button>
        )}
        {close}
      </div>
      <div className="dr-body">
        <dl className="facts">
          <div><dt>Capital</dt><dd>{info.capital}</dd></div>
          {info.dunSeats !== null
            ? <div><dt>State seats (DUN)</dt><dd><SeatBar yours={seats.dunYours} total={seats.dunTotal} color={party.color} /></dd></div>
            : <div><dt>State seats</dt><dd className="muted">None. No state assembly.</dd></div>}
          <div><dt>Parliament seats</dt><dd><SeatBar yours={seats.parlYours} total={seats.parlTotal} color={party.color} /></dd></div>
        </dl>
        {info.realStats?.length ? (
          <dl className="facts real-inline">
            {info.realStats.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value} <small>{r.source}</small></dd></div>)}
          </dl>
        ) : null}
        <p className="note">{info.revenueNote}</p>

        {st.kind === 'governing' && !isHome && (
          <div className="callout">You govern {info.name}. A detailed 3D map for this state comes in a later prototype.</div>
        )}
        {st.kind === 'linked' && (
          <div className="callout"><b>Party stronghold.</b> You hold many seats here but don't run the state yet. Reach Level {st.unlockLevel} to take over the state government.</div>
        )}
        {st.kind === 'rival' && (
          <div className="callout">
            <b>Rival state.</b> Two ways in:
            <ul>
              <li><Glyph name="lock" size={10} /> <b>Coalition talks</b> (Level 4): share power with {PARTIES[st.holder].short}.</li>
              <li><Glyph name="lock" size={10} /> <b>Contest seats</b> (Level 6): win the state on your own.</li>
            </ul>
          </div>
        )}
        {st.kind === 'federal-territory' && (
          <div className="callout">
            {g.selected === 'putrajaya'
              ? <><b>Seat of the Federal Government.</b> Reach Level 9 and win 112 of 222 Parliament seats to govern from here.</>
              : <><b>No state government.</b> Federal Territories are run directly by the Federal Government. You can still win their Parliament seats.</>}
          </div>
        )}
        <p className="muted small">Seat numbers are placeholders until the seat model arrives in Milestone 3.</p>
      </div>
    </aside>
  );
}
