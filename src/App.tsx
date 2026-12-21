import { useEffect, useReducer } from 'react';
import './App.css';
import { ActionBar, Ticker } from './components/ActionBar';
import { MalaysiaMap } from './components/MalaysiaMap';
import { EventModal, HqModal } from './components/Modals';
import { MetricsPanel, PpkPanel, QuestPanel, StatePanel } from './components/SidePanels';
import { TopBar } from './components/TopBar';
import { PARTY_LIST, type PartyId } from './data/parties';
import { TOWN_NAMES } from './game/selectors';
import { initialState, reducer } from './game/state';

export default function App() {
  const [g, dispatch] = useReducer(reducer, 'pakat', initialState);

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
      <TopBar g={g} onHq={() => dispatch({ type: 'toggleHq' })} />

      <main className="main">
        <aside className="col left">
          <PpkPanel g={g} dispatch={dispatch} />
          <MetricsPanel g={g} />
          <QuestPanel g={g} />
        </aside>

        <div className="center">
          <MalaysiaMap g={g} dispatch={dispatch} towns={TOWN_NAMES} />
          <Ticker />
        </div>

        <aside className="col right">
          <StatePanel g={g} dispatch={dispatch} />
        </aside>
      </main>

      <ActionBar g={g} dispatch={dispatch} />

      <div className="toasts" aria-live="polite">
        {g.toasts.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.text}</div>)}
      </div>

      <label className="dev-switch" title="Prototype only: preview each party's starting position">
        Preview start as
        <select value={g.partyId} onChange={(e) => dispatch({ type: 'setParty', partyId: e.target.value as PartyId })}>
          {PARTY_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>

      <EventModal g={g} dispatch={dispatch} />
      <HqModal g={g} dispatch={dispatch} />
    </div>
  );
}
