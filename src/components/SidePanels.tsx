import type { Dispatch } from 'react';
import { BUILDINGS } from '../data/buildings';
import { METRICS, type MetricDef } from '../data/metrics';
import { PARTIES, PPK } from '../data/parties';
import { STATES } from '../data/states';
import { fill, formatClock, formatRM, seatSplit, stateStatus, TOWN_NAMES } from '../game/selectors';
import { FAST_TRACK_COST, type Action, type GameState } from '../game/state';
import { LockIcon, MegaphoneIcon } from './Icons';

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

export function MetricsPanel({ g }: { g: GameState }) {
  return (
    <section className="panel">
      <h2>Key Metrics</h2>
      <ul className="metrics">
        {METRICS.map((m) => {
          const locked = m.unlockLevel > g.hqLevel;
          const v = g.metrics[m.id];
          const pct = ((v - m.min) / (m.max - m.min)) * 100;
          const dangerPct = ((m.danger - m.min) / (m.max - m.min)) * 100;
          const tone = metricTone(m, v);
          return (
            <li key={m.id} className={`metric ${locked ? 'locked' : tone}`}
              title={locked ? `Unlocks at Party HQ Level ${m.unlockLevel}` : `${m.explainer}\nDanger at ${m.danger}: ${m.dangerEvent}`}>
              <div className="metric-head">
                <span>{m.label}</span>
                {locked ? (
                  <span className="metric-lock"><LockIcon size={10} color="#9aa7c7" /> Lv {m.unlockLevel}</span>
                ) : (
                  <b>{formatMetric(m, v)}</b>
                )}
              </div>
              {!locked && (
                <div className="metric-bar">
                  <div className="metric-fill" style={{ width: `${pct}%` }} />
                  <div className="metric-danger" style={{ left: `${dangerPct}%` }} />
                </div>
              )}
              {!locked && tone !== 'good' && <div className="metric-warn">Near danger: {m.dangerEvent}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PpkPanel({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const party = PARTIES[g.partyId];
  return (
    <section className="panel ppk">
      <div className="ppk-head">
        <MegaphoneIcon size={26} />
        <div>
          <h2>{PPK.short}</h2>
          <small>{PPK.name}</small>
        </div>
        <b className="ppk-val">{Math.round(g.ppk)}%</b>
      </div>
      <div className="ppk-bar"><div style={{ width: `${g.ppk}%` }} /></div>
      <small className="muted">Influence across {STATES[party.homeState].name}. Above 50% they can stage riots.</small>
      {g.raidActive && (
        <button className="raid-alert" onClick={() => dispatch({ type: 'openEvent', id: 'ppk-fake-news' })}>
          <span className="raid-title">Raid incoming!</span>
          <span>Fake news in {TOWN_NAMES[party.secondTown]}</span>
          <span className="raid-timer">Respond in {formatClock(g.raidSecondsLeft)}</span>
        </button>
      )}
    </section>
  );
}

export function QuestPanel({ g }: { g: GameState }) {
  return (
    <section className="panel quests">
      <h2>Missions</h2>
      {g.quests.map((q) => (
        <div key={q.id} className={`quest q-${q.type}`}>
          <div className="quest-type">{q.type === 'main' ? 'Main story' : q.type === 'side' ? 'Side quest' : 'Season'}</div>
          <div className="quest-title">{q.title}</div>
          <div className="quest-desc">{fill(q.description, g, TOWN_NAMES)}</div>
          <div className="quest-bar">
            <div style={{ width: `${(q.progress / q.goal) * 100}%` }} />
            <span>{q.progress} / {q.goal}</span>
          </div>
          <div className="quest-reward">Reward: {q.reward}</div>
        </div>
      ))}
    </section>
  );
}

const JURIS_LABEL = { state: 'State List', concurrent: 'Concurrent List', federal: 'Federal List' };

export function StatePanel({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const info = STATES[g.selected];
  const st = stateStatus(g, g.selected);
  const seats = seatSplit(g, g.selected);
  const party = PARTIES[g.partyId];

  const header =
    st.kind === 'governing' ? { tag: 'You govern', color: party.color }
      : st.kind === 'linked' ? { tag: `Your base · unlocks at HQ Lv ${st.unlockLevel}`, color: party.colorDark }
        : st.kind === 'rival' ? { tag: `Governed by ${PARTIES[st.holder].name}`, color: PARTIES[st.holder].colorDark }
          : { tag: 'Federal Territory', color: '#6b5f45' };

  return (
    <section className="panel state-panel">
      <div className="state-head" style={{ background: header.color }}>
        <div className="state-name">{info.name}</div>
        <div className="state-tag">{header.tag}</div>
      </div>

      <dl className="facts">
        <div><dt>Capital</dt><dd>{info.capital}</dd></div>
        {info.dunSeats !== null ? (
          <div>
            <dt>State seats (DUN)</dt>
            <dd><SeatBar yours={seats.dunYours} total={seats.dunTotal} color={party.color} /></dd>
          </div>
        ) : (
          <div><dt>State seats</dt><dd className="muted">None. No state assembly.</dd></div>
        )}
        <div>
          <dt>Parliament seats</dt>
          <dd><SeatBar yours={seats.parlYours} total={seats.parlTotal} color={party.color} /></dd>
        </div>
      </dl>
      <p className="note">{info.revenueNote}</p>

      {st.kind === 'governing' && (
        <>
          <h3>Under construction</h3>
          {g.constructions.length === 0 && <p className="muted small">Nothing yet. Contractors are idle.</p>}
          {g.constructions.map((c, i) => {
            const b = BUILDINGS.find((x) => x.id === c.buildingId)!;
            return (
              <div key={i} className="construction">
                <div className="construction-name">{b.name}</div>
                <div className="quest-bar build"><div style={{ width: `${(1 - c.secondsLeft / c.total) * 100}%` }} /><span>{formatClock(c.secondsLeft)}</span></div>
                <button className="btn small blue" onClick={() => dispatch({ type: 'fastTrack', index: i })}
                  title="Spend Political Capital to push the project through">
                  Fast-track · {FAST_TRACK_COST} PC
                </button>
              </div>
            );
          })}

          <h3>Build</h3>
          <ul className="build-list">
            {BUILDINGS.map((b) => {
              const locked = b.unlockLevel > g.hqLevel;
              return (
                <li key={b.id} className={locked ? 'locked' : ''}>
                  <div>
                    <div className="b-name">{b.name}</div>
                    <div className="b-effect">{b.effect}</div>
                    <div className={`juris ${b.jurisdiction}`}>{JURIS_LABEL[b.jurisdiction]}</div>
                  </div>
                  {locked ? (
                    <span className="b-lock" title={b.jurisdiction === 'federal' ? 'States cannot build this. Reach the federal tier.' : ''}>
                      <LockIcon size={11} color="#9aa7c7" /> Lv {b.unlockLevel}
                    </span>
                  ) : (
                    <button className="btn small green" onClick={() => dispatch({ type: 'build', buildingId: b.id })}>
                      {formatRM(b.cost)}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {st.kind === 'linked' && (
        <div className="callout">
          <b>Party stronghold.</b> You hold many seats here but don't run the state yet. Upgrade Party HQ to
          Level {st.unlockLevel} to take over the state government.
        </div>
      )}
      {st.kind === 'rival' && (
        <div className="callout">
          <b>AI rival state.</b> Two ways in:
          <ul>
            <li><LockIcon size={10} color="#6b7799" /> <b>Coalition talks</b> (HQ Lv 4): share power with {PARTIES[st.holder].short}.</li>
            <li><LockIcon size={10} color="#6b7799" /> <b>Contest seats</b> (HQ Lv 6): win the state on your own.</li>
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
    </section>
  );
}

function SeatBar({ yours, total, color }: { yours: number; total: number; color: string }) {
  const majority = Math.floor(total / 2) + 1;
  return (
    <div className="seatbar" title={`Majority: ${majority} of ${total}`}>
      <div className="seatbar-track">
        <div style={{ width: `${(yours / total) * 100}%`, background: color }} />
        <i style={{ left: `${(majority / total) * 100}%` }} />
      </div>
      <span>{yours} / {total}</span>
    </div>
  );
}
