import { useEffect, useState, type Dispatch } from 'react';
import { PARTIES } from '../data/parties';
import { HEADLINES } from '../data/quests';
import { STATES } from '../data/states';
import { pending } from '../game/selectors';
import type { Action, GameState, Overlay } from '../game/state';
import { Glyph } from '../render/Glyph';

const DOCK = [
  { id: 'missions', glyph: 'flag', label: 'Misi', en: 'Missions', color: '#d9883a' },
  { id: 'build', glyph: 'build', label: 'Bina', en: 'Build', color: '#5fae6b' },
  { id: 'policy', glyph: 'policy', label: 'Dasar', en: 'Policy', color: '#e9a23b' },
  { id: 'hq', glyph: 'hq', label: 'Party HQ', en: 'Upgrade', color: '#e2574c' },
  { id: 'coalition', glyph: 'coalition', label: 'Gabungan', en: 'Coalition', color: '#8e9aa0', locked: 4 },
  { id: 'campaign', glyph: 'campaign', label: 'Kempen', en: 'Campaign', color: '#8e9aa0', locked: 6 },
  { id: 'inbox', glyph: 'inbox', label: 'Peti Masuk', en: 'Inbox', color: '#4aa3df' },
] as const;

export function Dock({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const badge = pending(g);
  const count: Record<string, number> = { missions: badge.missions, build: badge.build, inbox: badge.inbox };
  const click = (id: (typeof DOCK)[number]['id']) => {
    if (id === 'build') {
      if (g.zoom !== 'state') dispatch({ type: 'setZoom', zoom: 'state' });
      dispatch({ type: 'togglePanel', panel: 'build' });
    } else if (id === 'missions' || id === 'inbox') dispatch({ type: 'togglePanel', panel: id });
    else if (id === 'hq') dispatch({ type: 'toggleHq' });
    else if (id === 'policy') dispatch({ type: 'toast', text: 'Policy cards come in the next prototype.' });
    else if (id === 'coalition') dispatch({ type: 'toast', text: 'Coalition talks unlock at Party HQ Level 4.' });
    else if (id === 'campaign') dispatch({ type: 'toast', text: 'Campaigning in rival states unlocks at Party HQ Level 6.' });
  };
  return (
    <nav className="dock">
      {DOCK.map((a) => {
        const locked = 'locked' in a && g.hqLevel < a.locked;
        const n = count[a.id] ?? 0;
        return (
          <button key={a.id} className={`glass ${locked ? 'locked' : ''} ${g.panel === a.id ? 'on' : ''}`} onClick={() => click(a.id)}
            title={n ? `${a.en}: ${n} waiting` : a.en} aria-pressed={g.panel === a.id}>
            <span className="ic" style={{ background: a.color }}><Glyph name={a.glyph} size={22} stroke={1.8} /></span>
            <b>{a.label}</b>
            {locked && <small><Glyph name="lock" size={9} /> Lv {a.locked}</small>}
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
  if (g.zoom !== 'state') return null;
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

export function Ticker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % HEADLINES.length), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="ticker glass">
      <span className="tag">Berita</span>
      <span key={i} className="text">{HEADLINES[i]}</span>
    </div>
  );
}
