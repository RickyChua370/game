import type { Dispatch, ReactNode } from 'react';
import { BUILDINGS } from '../data/buildings';
import { EVENTS } from '../data/events';
import { METRICS, type MetricDef } from '../data/metrics';
import { PARTIES, PPK } from '../data/parties';
import { STATE_MAPS } from '../data/stateMaps';
import { STATES } from '../data/states';
import { fill, formatClock, formatRM, seatSplit, stateStatus, TOWN_NAMES } from '../game/selectors';
import { FAST_TRACK_COST, freeSlot, type Action, type GameState } from '../game/state';
import { Glyph } from '../render/Glyph';

type Props = { g: GameState; dispatch: Dispatch<Action> };

function metricTone(def: MetricDef, v: number) {
  const span = def.max - def.min;
  const dist = def.higherIsBetter ? v - def.danger : def.danger - v;
  if (dist <= 0) return 'bad';
  return dist < span * 0.15 ? 'warn' : 'good';
}

function formatMetric(def: MetricDef, v: number) {
  if (def.unit === '%') return `${v.toFixed(1)}%`;
  if (def.unit === 'RM/USD') return v.toFixed(2);
  return Math.round(v).toString();
}

/** A bar with a marker line, e.g. a danger level or the majority mark. */
function Bar({ pct, mark, color, className = '' }: { pct: number; mark?: number; color?: string; className?: string }) {
  return (
    <i className={`bar ${className}`}>
      <b style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%`, background: color }} />
      {mark !== undefined && <em style={{ left: `${mark * 100}%` }} />}
    </i>
  );
}

/** Always-visible card: the metrics that decide the next election, plus the enemy. */
export function Vitals({ g, dispatch }: Props) {
  const party = PARTIES[g.partyId];
  const home = STATES[party.homeState];
  const seats = seatSplit(g, party.homeState);
  const majority = Math.floor(seats.dunTotal / 2) + 1;
  return (
    <aside className="vitals glass" aria-label="Key metrics">
      <button className="v-head" onClick={() => dispatch({ type: 'togglePanel', panel: 'state' })} title={`More about ${home.name}`}>
        <b>{home.name} today</b>
        <span>Details <Glyph name="chevron" size={12} stroke={2.2} /></span>
      </button>
      <ul>
        {METRICS.filter((m) => m.unlockLevel <= g.hqLevel).map((m) => {
          const v = g.metrics[m.id];
          const tone = metricTone(m, v);
          const span = m.max - m.min;
          return (
            <li key={m.id} className={`v-row ${tone}`}
              title={`${m.explainer}\nDanger at ${m.danger}: ${m.dangerEvent}`}>
              <span>{m.label}</span>
              <b>{tone !== 'good' && <Glyph name="alert" size={11} stroke={2.4} />}{formatMetric(m, v)}</b>
              <Bar pct={(v - m.min) / span} mark={(m.danger - m.min) / span} />
            </li>
          );
        })}
        {home.dunSeats !== null && (
          <li className="v-row seats" title={`Majority: ${majority} of ${seats.dunTotal} state seats. Lose it and you lose the state.`}>
            <span>State seats</span>
            <b>{seats.dunYours}/{seats.dunTotal}</b>
            <Bar pct={seats.dunYours / seats.dunTotal} mark={majority / seats.dunTotal} color={party.color} />
          </li>
        )}
        <li className="v-row ppk" title={`${PPK.name}. Above 50%, PPK can stage riots.`}>
          <span><Glyph name="megaphone" size={12} /> {PPK.short} influence</span>
          <b>{Math.round(g.ppk)}%</b>
          <Bar pct={g.ppk / 100} mark={0.5} />
        </li>
      </ul>
      {g.raidActive && (
        <button className="v-raid" onClick={() => dispatch({ type: 'openEvent', id: 'ppk-fake-news' })}>
          <span>Raid in {TOWN_NAMES[party.secondTown]}</span><em>{formatClock(g.raidSecondsLeft)}</em>
        </button>
      )}
    </aside>
  );
}

const PANEL_TITLE = { missions: 'Misi', build: 'Bina', inbox: 'Peti Masuk' } as const;
const PANEL_SUB = { missions: 'Missions', build: 'Build projects', inbox: 'Decisions waiting for you' } as const;

/** The single side menu. Opened from the dock, the vitals card, or by clicking a state. */
export function Drawer({ g, dispatch }: Props) {
  if (!g.panel) return null;
  const close = (
    <button className="dr-close" onClick={() => dispatch({ type: 'closePanel' })} aria-label="Close menu">
      <Glyph name="close" size={16} stroke={2.2} />
    </button>
  );
  if (g.panel === 'state') return <StatePanel g={g} dispatch={dispatch} close={close} />;
  return (
    <aside className="drawer glass" aria-label={PANEL_SUB[g.panel]}>
      <div className="dr-head">
        <div><b>{PANEL_TITLE[g.panel]}</b><small>{PANEL_SUB[g.panel]}</small></div>
        {close}
      </div>
      <div className="dr-body">
        {g.panel === 'missions' && <Missions g={g} dispatch={dispatch} />}
        {g.panel === 'build' && <Build g={g} dispatch={dispatch} />}
        {g.panel === 'inbox' && <Inbox g={g} dispatch={dispatch} />}
      </div>
    </aside>
  );
}

function Missions({ g, dispatch }: Props) {
  return (
    <>
      {g.quests.map((q) => {
        const done = q.progress >= q.goal;
        return (
          <div key={q.id} className={`quest q-${q.type} ${done ? 'done' : ''}`}>
            <small>{q.type === 'main' ? 'Main story' : q.type === 'side' ? 'Side quest' : 'Season'}</small>
            <div className="q-title"><b>{q.title}</b><em>{q.progress}/{q.goal}</em></div>
            <div className="q-desc">{fill(q.description, g, TOWN_NAMES)}</div>
            <Bar pct={q.progress / q.goal} className="q-bar" />
            <div className="q-reward">
              <span>Reward: {q.reward}</span>
              {done && !q.claimed && <button className="btn green" onClick={() => dispatch({ type: 'claimQuest', id: q.id })}>Claim</button>}
              {q.claimed && <span className="claimed">Claimed</span>}
            </div>
          </div>
        );
      })}
    </>
  );
}

const JURIS_LABEL = { state: 'State List', concurrent: 'Concurrent List', federal: 'Federal List' };

function Build({ g, dispatch }: Props) {
  const party = PARTIES[g.partyId];
  const idle = g.builders - g.constructions.length;
  return (
    <>
      <h4>Under construction <span className="muted">{idle} of {g.builders} contractors free</span></h4>
      {g.constructions.length === 0 && <p className="muted small">Nothing yet. Your contractors are idle.</p>}
      {g.constructions.map((c, i) => {
        const b = BUILDINGS.find((x) => x.id === c.buildingId)!;
        return (
          <div key={i} className="construction">
            <div className="c-row"><b>{b.name}</b><span>{formatClock(c.secondsLeft)}</span></div>
            <Bar pct={1 - c.secondsLeft / c.total} className="c-bar" />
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

function Inbox({ g, dispatch }: Props) {
  const party = PARTIES[g.partyId];
  if (!g.raidActive && g.inbox.length === 0) return <p className="muted small">No decisions waiting. Check back later.</p>;
  return (
    <div className="inbox-list">
      {g.raidActive && (
        <button className="inbox-item raid" onClick={() => dispatch({ type: 'openEvent', id: 'ppk-fake-news' })}>
          <b>PPK raid: fake news in {TOWN_NAMES[party.secondTown]}</b>
          <small>Enemy raid · respond within {formatClock(g.raidSecondsLeft)}</small>
        </button>
      )}
      {g.inbox.map((id) => (
        <button key={id} className="inbox-item" onClick={() => dispatch({ type: 'openEvent', id })}>
          <b>{fill(EVENTS[id].title, g, TOWN_NAMES)}</b>
          <small>{EVENTS[id].kind}</small>
        </button>
      ))}
    </div>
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

/** The selected state: who runs it, its seats, and how you can get in. */
function StatePanel({ g, dispatch, close }: Props & { close: ReactNode }) {
  const info = STATES[g.selected];
  const st = stateStatus(g, g.selected);
  const seats = seatSplit(g, g.selected);
  const party = PARTIES[g.partyId];
  const isHome = g.selected === party.homeState;
  const header =
    st.kind === 'governing' ? { tag: 'You govern', color: party.color }
      : st.kind === 'linked' ? { tag: `Your base · unlocks at HQ Lv ${st.unlockLevel}`, color: party.colorDark }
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
        <p className="note">{info.revenueNote}</p>

        {st.kind === 'governing' && !isHome && (
          <div className="callout">You govern {info.name}. A detailed 3D map for this state comes in a later prototype.</div>
        )}
        {st.kind === 'linked' && (
          <div className="callout"><b>Party stronghold.</b> You hold many seats here but don't run the state yet. Upgrade Party HQ to Level {st.unlockLevel} to take over the state government.</div>
        )}
        {st.kind === 'rival' && (
          <div className="callout">
            <b>AI rival state.</b> Two ways in:
            <ul>
              <li><Glyph name="lock" size={10} /> <b>Coalition talks</b> (HQ Lv 4): share power with {PARTIES[st.holder].short}.</li>
              <li><Glyph name="lock" size={10} /> <b>Contest seats</b> (HQ Lv 6): win the state on your own.</li>
            </ul>
          </div>
        )}
        {st.kind === 'federal-territory' && (
          <div className="callout">
            {g.selected === 'putrajaya'
              ? <><b>Seat of the Federal Government.</b> Your final Townhall. Unlocks at HQ Lv 9 when you control 112 of 222 Parliament seats.</>
              : <><b>No state government.</b> Federal Territories are run directly by the Federal Government. You can still win their Parliament seats.</>}
          </div>
        )}
      </div>
    </aside>
  );
}
