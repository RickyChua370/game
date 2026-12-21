import { useEffect, useState, type Dispatch, type ReactNode } from 'react';
import { EVENTS } from '../data/events';
import { HEADLINES } from '../data/quests';
import { fill, TOWN_NAMES } from '../game/selectors';
import type { Action, GameState } from '../game/state';
import { BallotIcon, BuilderIcon, HandshakeIcon, HqIcon, LockIcon, MailIcon, ScrollIcon } from './Icons';

function BigButton({ icon, label, onClick, badge, lockedAt, color = 'gold' }: {
  icon: ReactNode; label: string; onClick: () => void; badge?: number; lockedAt?: number; color?: string;
}) {
  return (
    <button className={`big-btn ${color} ${lockedAt ? 'locked' : ''}`} onClick={onClick}>
      <span className="big-icon">{icon}</span>
      <span className="big-label">{label}</span>
      {badge ? <span className="badge">{badge}</span> : null}
      {lockedAt ? <span className="lock-chip"><LockIcon size={10} /> Lv {lockedAt}</span> : null}
    </button>
  );
}

export function ActionBar({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const soon = (what: string) => dispatch({ type: 'toast', text: `${what} comes in the next prototype.` });
  return (
    <nav className="actionbar">
      <BigButton icon={<BuilderIcon size={30} />} label="Bina" color="green"
        onClick={() => dispatch({ type: 'toast', text: 'Pick a building from the state panel on the right.' })} />
      <BigButton icon={<ScrollIcon size={30} />} label="Dasar" onClick={() => soon('Policy cards')} />
      <BigButton icon={<HqIcon size={30} />} label="Party HQ" color="red" onClick={() => dispatch({ type: 'toggleHq' })} />
      <BigButton icon={<HandshakeIcon size={30} />} label="Gabungan" lockedAt={4}
        onClick={() => dispatch({ type: 'toast', text: 'Coalition talks unlock at Party HQ Level 4.' })} />
      <BigButton icon={<BallotIcon size={30} />} label="Kempen" lockedAt={6}
        onClick={() => dispatch({ type: 'toast', text: 'Campaigning in rival states unlocks at Party HQ Level 6.' })} />
      <Inbox g={g} dispatch={dispatch} />
    </nav>
  );
}

function Inbox({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="inbox-wrap">
      <BigButton icon={<MailIcon size={30} />} label="Peti Masuk" color="blue" badge={g.inbox.length}
        onClick={() => setOpen((o) => !o)} />
      {open && (
        <div className="inbox">
          {g.inbox.length === 0 && <div className="muted small">No new events. Check back later.</div>}
          {g.inbox.map((id) => (
            <button key={id} className="inbox-item" onClick={() => { setOpen(false); dispatch({ type: 'openEvent', id }); }}>
              <b>{fill(EVENTS[id].title, g, TOWN_NAMES)}</b>
              <small>{EVENTS[id].kind}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Ticker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % HEADLINES.length), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="ticker">
      <span className="ticker-tag">BERITA</span>
      <span key={i} className="ticker-text">{HEADLINES[i]}</span>
    </div>
  );
}
