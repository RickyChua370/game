import { useState, type Dispatch } from 'react';
import { CLOCK, quarterName } from '../data/clock';
import { METRICS, type MetricDef, type MetricId } from '../data/metrics';
import { PARTIES, PARTY_LIST, PPK, type PartyId } from '../data/parties';
import { STATES } from '../data/states';
import { formatRM, roleTitle, seatSplit } from '../game/selectors';
import { freeContractors, storageCap, type Action, type GameState } from '../game/state';
import { loadGame } from '../game/save';
import { Glyph } from '../render/Glyph';
import type { Lang } from '../data/story';
import { CreditsModal } from './Story';

export function metricTone(def: MetricDef, v: number) {
  const span = def.max - def.min;
  const dist = def.higherIsBetter ? v - def.danger : def.danger - v;
  if (dist <= 0) return 'bad';
  return dist < span * 0.15 ? 'warn' : 'good';
}

export function formatMetric(def: MetricDef, v: number) {
  if (def.unit === '%') return `${v.toFixed(1)}%`;
  if (def.unit === 'RM/USD') return v.toFixed(2);
  return Math.round(v).toString();
}

interface NumberPill {
  id: string;
  label: string;
  icon: string;
  color: string;
  value: string;
  sub?: string;
  pct: number;
  title: string;
  tone?: string;
}

/** The numbers on the main screen. At most 5; everything else is under Details. */
export function mainNumbers(g: GameState): NumberPill[] {
  const party = PARTIES[g.partyId];
  const happy = METRICS[0];
  const h = g.metrics.happiness;
  const happiness: NumberPill = {
    id: 'happiness', label: 'Happiness', icon: 'heart', color: '#e2574c', value: `${Math.round(h)}`, sub: '/ 100', pct: h / 100,
    tone: metricTone(happy, h), title: `${happy.official}. ${happy.explainer}`,
  };
  const free = freeContractors(g);
  if (g.mode === 'campaign') {
    return [
      { id: 'treasury', label: 'Funds', icon: 'coin', color: '#e9a23b', value: formatRM(g.treasury), pct: Math.min(1, g.treasury / 0.03), title: 'Branch funds: member dues and donations. Pays for contractors.' },
      { id: 'contractors', label: 'Contractors', icon: 'hardhat', color: '#5fae6b', value: `${free} free`, sub: `/ ${g.builders}`, pct: free / g.builders, title: 'Each contractor works on one job at a time.' },
      happiness,
    ];
  }
  const cap = storageCap(g);
  const seats = seatSplit(g, g.stateId);
  const majority = Math.floor(seats.dunTotal / 2) + 1;
  return [
    { id: 'treasury', label: 'Funds', icon: 'coin', color: '#e9a23b', value: formatRM(g.treasury), sub: `/ ${formatRM(cap).replace('RM ', '')}`, pct: g.treasury / cap, title: 'State Treasury: land premiums, quit rent and forestry, plus federal grants.' },
    { id: 'capital', label: 'Political Capital', icon: 'star', color: '#4aa3df', value: `${Math.round(g.capital)}`, sub: `/ ${g.capitalCap}`, pct: g.capital / g.capitalCap, title: 'Earned from public trust, spent on policies, deals and fast-tracking.' },
    happiness,
    { id: 'seats', label: 'State seats', icon: 'hq', color: party.color, value: `${seats.dunYours}`, sub: `/ ${seats.dunTotal}`, pct: seats.dunYours / seats.dunTotal, title: `You need ${majority} of ${seats.dunTotal} state seats to govern.` },
    { id: 'ppk', label: `${PPK.short} influence`, icon: 'megaphone', color: '#5b2a7a', value: `${Math.round(g.ppk)}%`, pct: g.ppk / 100, title: `${PPK.name}. Above 50% it can stage riots.`, tone: g.ppk >= 40 ? 'warn' : undefined },
  ];
}

function Pill({ p, onClick }: { p: NumberPill; onClick: () => void }) {
  return (
    <button className={`pill glass ${p.tone ?? ''}`} title={p.title} onClick={onClick}>
      <span className="pill-ic" style={{ background: p.color }}><Glyph name={p.icon} size={15} stroke={2} /></span>
      <span className="pill-text">
        <small className="pill-label">{p.label}</small>
        <span className="pill-value"><b>{p.value}</b>{p.sub && <small>{p.sub}</small>}</span>
        <i><b style={{ width: `${Math.min(100, p.pct * 100)}%`, background: p.color }} /></i>
      </span>
    </button>
  );
}

function ClockControl({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const q = quarterName(g.clock.quarter);
  const pct = g.clock.elapsed / g.clock.tickSeconds;
  const paused = g.clock.paused;
  return (
    <div className={`clock glass ${paused ? 'paused' : ''}`}>
      <button className="play" onClick={() => dispatch({ type: 'togglePause' })} aria-label={paused ? 'Play' : 'Pause'} title={paused ? 'Play' : 'Pause'}>
        <Glyph name={paused ? 'play' : 'pause'} size={16} stroke={2.4} />
      </button>
      <div className="when" title={`Quarter ${q.n} of ${q.year}. One quarter = 3 months.`}>
        <b>{q.months} {q.year}</b>
        <i><b style={{ width: `${pct * 100}%` }} /></i>
        <small>{paused ? 'Paused' : `Q${q.n} · next report in ${Math.ceil((g.clock.tickSeconds - g.clock.elapsed) / g.clock.speed)}s`}</small>
      </div>
      <div className="speeds" role="group" aria-label="Game speed">
        {CLOCK.speeds.map((sp) => (
          <button key={sp} className={!paused && g.clock.speed === sp ? 'on' : ''} onClick={() => dispatch({ type: 'setSpeed', speed: sp })}>{sp}×</button>
        ))}
      </div>
    </div>
  );
}

function Menu({ g, dispatch, onCredits }: { g: GameState; dispatch: Dispatch<Action>; onCredits: () => void }) {
  const [confirm, setConfirm] = useState(false);
  if (!g.menuOpen) return null;
  const back = () => {
    const r = loadGame(g.clock.fixedTick ? g.clock.tickSeconds : undefined);
    if (r.status === 'ok') dispatch({ type: 'loadState', state: r.state });
    else dispatch({ type: 'showPicker' });
  };
  return (
    <div className="menu glass" role="menu">
      {g.mode === 'campaign' && (confirm ? (
        <div className="confirm">
          <span>Start over? Your saved game will be replaced.</span>
          <div>
            <button className="btn green" onClick={() => { setConfirm(false); dispatch({ type: 'showPicker' }); }}>Yes, new game</button>
            <button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button role="menuitem" onClick={() => setConfirm(true)}>New game</button>
      ))}
      {g.mode === 'campaign'
        ? <button role="menuitem" onClick={() => dispatch({ type: 'loadPrototype', partyId: g.partyId })}>Try the Level 3 prototype <small>Not saved</small></button>
        : (
          <>
            <button role="menuitem" onClick={back}>Back to my game</button>
            <label className="menu-row">
              <span>Prototype party</span>
              <select value={g.partyId} onChange={(e) => dispatch({ type: 'loadPrototype', partyId: e.target.value as PartyId })}>
                {PARTY_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          </>
        )}
      {g.mode === 'campaign' && (
        <label className="menu-row">
          <span>Story language</span>
          <select value={g.lang} onChange={(e) => dispatch({ type: 'setLang', lang: e.target.value as Lang })}>
            <option value="en">English</option>
            <option value="ms">Bahasa Malaysia</option>
          </select>
        </label>
      )}
      <button role="menuitem" onClick={() => { dispatch({ type: 'toggleMenu' }); onCredits(); }}>Credits</button>
      <p className="menu-note">
        {g.mode === 'campaign' ? 'Your game saves automatically in this browser.' : 'The Level 3 prototype is a preview and is not saved.'}
        {' '}1 quarter = {g.clock.tickSeconds} s at 1×.
      </p>
    </div>
  );
}

export function TopBar({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const [credits, setCredits] = useState(false);
  const party = PARTIES[g.partyId];
  const numbers = mainNumbers(g);
  const shown = new Set(numbers.map((n) => n.id));
  // Hidden metrics come to the main screen only when they are in trouble.
  const alerts = METRICS.filter((m) => m.unlockLevel <= g.hqLevel && !shown.has(m.id) && metricTone(m, g.metrics[m.id as MetricId]) !== 'good');

  return (
    <header className="topbar">
      <button className="party glass" onClick={() => dispatch({ type: 'toggleHq' })} title="Open Party HQ">
        <span className="party-logo" style={{ background: party.color }}>{party.short}<i>{g.hqLevel}</i></span>
        <span className="party-text"><b>{g.partyName}</b><small>{roleTitle(g)}</small></span>
      </button>

      <div className="resources">
        {numbers.map((p) => <Pill key={p.id} p={p} onClick={() => dispatch({ type: 'togglePanel', panel: 'details' })} />)}
      </div>

      <div className="top-right">
        <ClockControl g={g} dispatch={dispatch} />
        <button className="menu-btn glass" onClick={() => dispatch({ type: 'toggleMenu' })} aria-label="Menu" aria-expanded={g.menuOpen}>
          <Glyph name="menu" size={18} stroke={2.2} />
        </button>
        <Menu g={g} dispatch={dispatch} onCredits={() => setCredits(true)} />
      </div>

      {alerts.length > 0 && (
        <div className="alerts">
          {alerts.map((m) => (
            <button key={m.id} className="alert-chip" onClick={() => dispatch({ type: 'togglePanel', panel: 'details' })}>
              <Glyph name="alert" size={12} stroke={2.4} /> {m.label} {formatMetric(m, g.metrics[m.id])}: near danger
            </button>
          ))}
        </div>
      )}
      {g.mode === 'prototype' && <div className="proto-tag">Level 3 prototype · {STATES[g.stateId].name} · not saved</div>}
      {credits && <CreditsModal onClose={() => setCredits(false)} />}
    </header>
  );
}
