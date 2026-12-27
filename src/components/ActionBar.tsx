import { useEffect, useState, type Dispatch } from 'react';
import { EVENTS } from '../data/events';
import { PARTIES } from '../data/parties';
import { HEADLINES } from '../data/quests';
import { STATES } from '../data/states';
import { fill, TOWN_NAMES } from '../game/selectors';
import type { Action, GameState, Overlay } from '../game/state';
import { Glyph } from '../render/Glyph';

const DOCK = [
  { id: 'build', label: 'Bina', en: 'Build', color: '#5fae6b' },
  { id: 'policy', label: 'Dasar', en: 'Policy', color: '#e9a23b' },
  { id: 'hq', label: 'Party HQ', en: 'Upgrade', color: '#e2574c' },
  { id: 'coalition', label: 'Gabungan', en: 'Coalition', color: '#8e9aa0', locked: 4 },
  { id: 'campaign', label: 'Kempen', en: 'Campaign', color: '#8e9aa0', locked: 6 },
];

export function Dock({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const [inbox, setInbox] = useState(false);
  const click = (id: string) => {
    if (id === 'build') {
      if (g.zoom !== 'state') dispatch({ type: 'setZoom', zoom: 'state' });
      setTimeout(() => {
        const el = document.getElementById('build-list');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el?.classList.add('flash');
        setTimeout(() => el?.classList.remove('flash'), 1200);
      }, 50);
    } else if (id === 'hq') dispatch({ type: 'toggleHq' });
    else if (id === 'policy') dispatch({ type: 'toast', text: 'Policy cards come in the next prototype.' });
    else if (id === 'coalition') dispatch({ type: 'toast', text: 'Coalition talks unlock at Party HQ Level 4.' });
    else if (id === 'campaign') dispatch({ type: 'toast', text: 'Campaigning in rival states unlocks at Party HQ Level 6.' });
  };
  return (
    <nav className="dock">
      {DOCK.map((a) => (
        <button key={a.id} className={`glass ${a.locked && g.hqLevel < a.locked ? 'locked' : ''}`} onClick={() => click(a.id)} title={a.en}>
          <span className="ic" style={{ background: a.color }}><Glyph name={a.id} size={22} stroke={1.8} /></span>
          <b>{a.label}</b>
          {a.locked && g.hqLevel < a.locked ? <small><Glyph name="lock" size={9} /> Lv {a.locked}</small> : null}
        </button>
      ))}
      <div className="inbox-wrap">
        <button className="glass" onClick={() => setInbox((o) => !o)} title="Inbox">
          <span className="ic" style={{ background: '#4aa3df' }}><Glyph name="inbox" size={22} stroke={1.8} /></span>
          <b>Peti Masuk</b>
          {g.inbox.length > 0 && <em>{g.inbox.length}</em>}
        </button>
        {inbox && (
          <div className="inbox glass">
            <h4>Inbox</h4>
            {g.inbox.length === 0 && <p className="muted small">No new events. Check back later.</p>}
            {g.inbox.map((id) => (
              <button key={id} className="inbox-item" onClick={() => { setInbox(false); dispatch({ type: 'openEvent', id }); }}>
                <b>{fill(EVENTS[id].title, g, TOWN_NAMES)}</b>
                <small>{EVENTS[id].kind}</small>
              </button>
            ))}
          </div>
        )}
      </div>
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
