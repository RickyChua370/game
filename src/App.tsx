import { useEffect, useReducer } from 'react';
import './App.css';
import { Breadcrumb, Dock, OverlayBar, Ticker } from './components/ActionBar';
import { CountryDiorama } from './components/CountryDiorama';
import { EventModal, HqModal } from './components/Modals';
import { StateDiorama } from './components/StateDiorama';
import { StateCard, StatusCard } from './components/SidePanels';
import { TopBar } from './components/TopBar';
import { PARTIES, PARTY_LIST, type PartyId } from './data/parties';
import { STATE_MAPS } from './data/stateMaps';
import { initialState, reducer } from './game/state';

export default function App() {
  const [g, dispatch] = useReducer(reducer, 'pakat', initialState);
  const homeMap = STATE_MAPS[PARTIES[g.partyId].homeState];

  // One tick per second. Resource rates are sped up for the prototype.
  useEffect(() => {
    const t = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      dispatch({ type: 'closeEvent' });
      dispatch({ type: 'closeHq' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (g.toasts.length === 0) return;
    const t = setTimeout(() => dispatch({ type: 'dismissToast', id: g.toasts[0].id }), 3200);
    return () => clearTimeout(t);
  }, [g.toasts]);

  return (
    <div className="app">
      <div className="world">
        {g.zoom === 'state' && homeMap
          ? <StateDiorama g={g} m={homeMap} dispatch={dispatch} />
          : <CountryDiorama g={g} dispatch={dispatch} />}
      </div>

      <TopBar g={g} dispatch={dispatch} />
      <div className="subbar">
        <Breadcrumb g={g} dispatch={dispatch} />
        <Ticker />
      </div>
      <StatusCard g={g} dispatch={dispatch} />
      <StateCard g={g} dispatch={dispatch} />
      <OverlayBar g={g} dispatch={dispatch} />
      <Dock g={g} dispatch={dispatch} />

      <div className="toasts" aria-live="polite">
        {g.toasts.map((t) => <div key={t.id} className={`toast glass ${t.tone}`}>{t.text}</div>)}
      </div>

      <label className="dev-switch glass" title="Prototype only: preview each party's starting position">
        <span>Preview start as</span>
        <select value={g.partyId} onChange={(e) => dispatch({ type: 'setParty', partyId: e.target.value as PartyId })}>
          {PARTY_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>

      <EventModal g={g} dispatch={dispatch} />
      <HqModal g={g} dispatch={dispatch} />
    </div>
  );
}
