import type { Dispatch } from 'react';
import { BUILDINGS } from '../data/buildings';
import { METRICS, type MetricDef } from '../data/metrics';
import { PARTIES, PPK } from '../data/parties';
import { STATE_MAPS } from '../data/stateMaps';
import { STATES } from '../data/states';
import { fill, formatClock, formatRM, seatSplit, stateStatus, TOWN_NAMES } from '../game/selectors';
import { FAST_TRACK_COST, freeSlot, type Action, type GameState } from '../game/state';
import { Glyph } from '../render/Glyph';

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

/** Left card: metrics, the enemy, and missions. */
export function StatusCard({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const party = PARTIES[g.partyId];
  const home = STATES[party.homeState].name;
  return (
    <aside className="status glass">
      <h3>{home} today</h3>
      <ul className="metrics">
        {METRICS.map((m) => {
          const locked = m.unlockLevel > g.hqLevel;
          const v = g.metrics[m.id];
          const tone = metricTone(m, v);
          return (
            <li key={m.id} className={`metric ${locked ? 'locked' : tone}`}
              title={locked ? `Unlocks at Party HQ Level ${m.unlockLevel}` : `${m.explainer}\nDanger at ${m.danger}: ${m.dangerEvent}`}>
              <div className="m-head">
                <span>{m.label}</span>
                {locked ? <span className="m-lock"><Glyph name="lock" size={10} /> Lv {m.unlockLevel}</span> : <b>{formatMetric(m, v)}</b>}
              </div>
              {!locked && (
                <>
                  <i className="m-bar">
                    <b style={{ width: `${((v - m.min) / (m.max - m.min)) * 100}%` }} />
                    <em style={{ left: `${((m.danger - m.min) / (m.max - m.min)) * 100}%` }} />
                  </i>
                  {tone !== 'good' && <small className="m-warn"><Glyph name="alert" size={10} stroke={2.4} /> Near danger: {m.dangerEvent}</small>}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="ppk-box">
        <div className="ppk-head" title={PPK.name}>
          <Glyph name="megaphone" size={15} /> <b>{PPK.short}</b> <span>influence</span> <em>{Math.round(g.ppk)}%</em>
        </div>
        <i className="ppk-bar"><b style={{ width: `${g.ppk}%` }} /><em style={{ left: '50%' }} title="Above 50% PPK can stage riots" /></i>
        {g.raidActive ? (
          <button onClick={() => dispatch({ type: 'openEvent', id: 'ppk-fake-news' })}>
            <span>Raid: fake news in {TOWN_NAMES[party.secondTown]}</span><em>{formatClock(g.raidSecondsLeft)}</em>
          </button>
        ) : <small>No active raids. Above 50%, PPK can stage riots.</small>}
      </div>

      <h3 className="quests-h">Missions</h3>
      {g.quests.map((q) => (
        <div key={q.id} className={`quest q-${q.type}`} title={`Reward: ${q.reward}`}>
          <small>{q.type === 'main' ? 'Main story' : q.type === 'side' ? 'Side quest' : 'Season'}</small>
          <div className="q-title"><b>{q.title}</b><em>{q.progress}/{q.goal}</em></div>
          <div className="q-desc">{fill(q.description, g, TOWN_NAMES)}</div>
          <i className="q-bar"><b style={{ width: `${(q.progress / q.goal) * 100}%` }} /></i>
        </div>
      ))}
    </aside>
  );
}

const JURIS_LABEL = { state: 'State List', concurrent: 'Concurrent List', federal: 'Federal List' };

function SeatBar({ yours, total, color }: { yours: number; total: number; color: string }) {
  const majority = Math.floor(total / 2) + 1;
  return (
    <div className="seatbar" title={`Majority: ${majority} of ${total}`}>
      <i><b style={{ width: `${(yours / total) * 100}%`, background: color }} /><em style={{ left: `${(majority / total) * 100}%` }} /></i>
      <span>{yours}/{total}</span>
    </div>
  );
}

/** Right card: the selected state, its projects and what you can build. */
export function StateCard({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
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
    <aside className="statecard glass">
      <div className="sc-head" style={{ background: header.color }}>
        <div><b>{info.name}</b><small>{header.tag}</small></div>
        {isHome && g.zoom === 'country' && STATE_MAPS[g.selected] && (
          <button onClick={() => dispatch({ type: 'setZoom', zoom: 'state' })}>Enter state</button>
        )}
      </div>
      <div className="sc-body">
        <dl className="facts">
          <div><dt>Capital</dt><dd>{info.capital}</dd></div>
          {info.dunSeats !== null
            ? <div><dt>State seats (DUN)</dt><dd><SeatBar yours={seats.dunYours} total={seats.dunTotal} color={party.color} /></dd></div>
            : <div><dt>State seats</dt><dd className="muted">None. No state assembly.</dd></div>}
          <div><dt>Parliament seats</dt><dd><SeatBar yours={seats.parlYours} total={seats.parlTotal} color={party.color} /></dd></div>
        </dl>
        <p className="note">{info.revenueNote}</p>

        {isHome && (
          <>
            <h4>Under construction</h4>
            {g.constructions.length === 0 && <p className="muted small">Nothing yet. Your contractors are idle.</p>}
            {g.constructions.map((c, i) => {
              const b = BUILDINGS.find((x) => x.id === c.buildingId)!;
              return (
                <div key={i} className="construction">
                  <div className="c-row"><b>{b.name}</b><span>{formatClock(c.secondsLeft)}</span></div>
                  <i className="c-bar"><b style={{ width: `${(1 - c.secondsLeft / c.total) * 100}%` }} /></i>
                  <button className="btn blue" onClick={() => dispatch({ type: 'fastTrack', index: i })} title="Spend Political Capital to finish now">
                    <Glyph name="star" size={12} stroke={2.2} /> Fast-track · {FAST_TRACK_COST} PC
                  </button>
                </div>
              );
            })}

            <h4 id="build-list">Build</h4>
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
        )}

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
