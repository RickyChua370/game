import { useEffect, useState, type Dispatch } from 'react';
import { PARTIES } from '../data/parties';
import { HEADLINES } from '../data/quests';
import { STATES } from '../data/states';
import { pending } from '../game/selectors';
import { tutorialTarget } from '../game/story';
import type { Action, GameState, Overlay } from '../game/state';
import { Glyph } from '../render/Glyph';

type DockId = 'aduan' | 'build' | 'policy' | 'details' | 'vision' | 'hq' | 'coalition' | 'campaign' | 'inbox';
interface DockItem { id: DockId; glyph: string; label: string; en: string; color: string; unlock: number }

// Only unlocked actions are shown. New ones arrive with the problem they solve.
const DOCK: DockItem[] = [
  { id: 'aduan', glyph: 'alert', label: 'Aduan', en: 'Complaints', color: '#d9883a', unlock: 1 },
  { id: 'build', glyph: 'build', label: 'Bina', en: 'Build', color: '#5fae6b', unlock: 3 },
  { id: 'policy', glyph: 'policy', label: 'Dasar', en: 'Policy', color: '#e9a23b', unlock: 3 },
  { id: 'details', glyph: 'info', label: 'Butiran', en: 'Details', color: '#4f8a9a', unlock: 1 },
  { id: 'vision', glyph: 'star', label: 'Wawasan', en: 'Vision 2050', color: '#c9962b', unlock: 1 },
  { id: 'hq', glyph: 'hq', label: 'Party HQ', en: 'Levels', color: '#e2574c', unlock: 1 },
  { id: 'coalition', glyph: 'coalition', label: 'Gabungan', en: 'Coalition', color: '#8e9aa0', unlock: 4 },
  { id: 'campaign', glyph: 'campaign', label: 'Kempen', en: 'Campaign', color: '#8e9aa0', unlock: 6 },
  { id: 'inbox', glyph: 'inbox', label: 'Peti Masuk', en: 'Inbox', color: '#4aa3df', unlock: 1 },
];

export function Dock({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const badge = pending(g);
  const count: Partial<Record<DockId, number>> = { aduan: badge.aduan, build: badge.build, inbox: badge.inbox };
  const items = DOCK.filter((d) => (g.mode === 'campaign' ? d.id !== 'build' && d.id !== 'policy' : d.id !== 'aduan' && d.id !== 'vision') && d.unlock <= g.hqLevel);
  const target = tutorialTarget(g).dock;
  const click = (id: DockId) => {
    if (id === 'build') {
      if (g.zoom !== 'state') dispatch({ type: 'setZoom', zoom: 'state' });
      dispatch({ type: 'togglePanel', panel: 'build' });
    } else if (id === 'aduan' || id === 'inbox' || id === 'details' || id === 'vision') {
      if (id === 'aduan' && g.zoom !== 'state') dispatch({ type: 'setZoom', zoom: 'state' });
      dispatch({ type: 'togglePanel', panel: id });
    } else if (id === 'hq') dispatch({ type: 'toggleHq' });
    else if (id === 'policy') dispatch({ type: 'toast', text: 'Policy cards arrive with Level 3 in Milestone 3.' });
  };
  return (
    <nav className="dock" aria-label="Actions">
      {items.map((a) => {
        const n = count[a.id] ?? 0;
        const on = g.panel === a.id || (a.id === 'hq' && g.hqOpen);
        return (
          <button key={a.id} className={`glass ${on ? 'on' : ''} ${target === a.id ? 'tut' : ''}`} onClick={() => click(a.id)}
            title={n ? `${a.en}: ${n} waiting` : a.en} aria-pressed={on}>
            <span className="ic" style={{ background: a.color }}><Glyph name={a.glyph} size={22} stroke={1.8} /></span>
            <b>{a.label}</b>
            {n > 0 && <em aria-label={`${n} waiting`}>{n}</em>}
          </button>
        );
      })}
    </nav>
  );
}

const OVERLAYS: { id: Overlay; label: string }[] = [
  { id: 'normal', label: 'Normal' }, { id: 'support', label: 'Support' },
  { id: 'ppk', label: 'PPK influence' }, { id: 'flood', label: 'Flood risk' },
];

export function OverlayBar({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  if (g.zoom !== 'state' || g.mode !== 'prototype') return null;
  const party = PARTIES[g.partyId];
  return (
    <div className="overlay-wrap">
      {g.overlay !== 'normal' && (
        <div className="legend glass">
          {g.overlay === 'support' && <><span>Your support by district</span><i style={{ background: `linear-gradient(90deg, ${party.color}22, ${party.color})` }} /><small>Low · High</small></>}
          {g.overlay === 'ppk' && <><span>PPK influence by district</span><i style={{ background: 'linear-gradient(90deg, #6b2f8f22, #6b2f8f)' }} /><small>Low · High</small></>}
          {g.overlay === 'flood' && <><span>Land less than 10 m above sea level</span><i style={{ background: '#2a7cc0aa' }} /><small>Flood risk</small></>}
        </div>
      )}
      <div className="overlays glass">
        <Glyph name="layers" size={15} />
        {OVERLAYS.map((o) => (
          <button key={o.id} className={g.overlay === o.id ? 'on' : ''} onClick={() => dispatch({ type: 'setOverlay', overlay: o.id })}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Breadcrumb({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const home = STATES[PARTIES[g.partyId].homeState].name;
  return (
    <nav className="crumb glass" aria-label="Map zoom level">
      <button className={g.zoom === 'country' ? 'on' : ''} onClick={() => dispatch({ type: 'setZoom', zoom: 'country' })}>Malaysia</button>
      <span>›</span>
      <button className={g.zoom === 'state' ? 'on' : ''} onClick={() => dispatch({ type: 'setZoom', zoom: 'state' })}>{home}</button>
    </nav>
  );
}

export function Ticker({ g }: { g: GameState }) {
  const [i, setI] = useState(0);
  // PPK is introduced at Level 2, through a problem; keep it out of the news until then.
  const lines = g.mode === 'prototype' || g.hqLevel >= 2 ? HEADLINES : HEADLINES.filter((h) => !h.includes('PPK'));
  useEffect(() => {
    const t = setInterval(() => setI((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="ticker glass">
      <span className="tag">Berita</span>
      <span key={i} className="text">{lines[i % lines.length]}</span>
    </div>
  );
}
