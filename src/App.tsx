import { useEffect, useReducer, useRef } from 'react';
import './App.css';
import { Breadcrumb, Dock, OverlayBar, Ticker } from './components/ActionBar';
import { CountryDiorama } from './components/CountryDiorama';
import { ComplaintModal, EventModal, HqModal, Intro, LevelUpModal, ReportCard } from './components/Modals';
import { StateDiorama } from './components/StateDiorama';
import { Drawer, GoalsCard } from './components/SidePanels';
import { CoachBubble, StoryOverlay } from './components/Story';
import { TopBar } from './components/TopBar';
import { STATE_MAPS } from './data/stateMaps';
import { loadGame, saveGame } from './game/save';
import { newCampaign, reducer, withToast, type GameState } from './game/state';

/** ?tick=N fixes the seconds per quarter at every level, for testing. Otherwise it follows the level. */
function tickFromUrl() {
  const v = Number(new URLSearchParams(location.search).get('tick'));
  return v > 0 ? v : undefined;
}

function boot(): GameState {
  const tick = tickFromUrl();
  const r = loadGame(tick);
  if (r.status === 'ok') return r.state.story.phase === 'done' ? withToast(r.state, 'Welcome back. Press play to carry on.') : r.state;
  const fresh: GameState = {
    ...newCampaign({ name: '', gender: 'm', community: 'malay', partyId: 'jambatan', stateId: 'selangor', lang: 'en' }, tick),
    intro: 'pick',
  };
  return r.status === 'outdated' ? withToast(fresh, 'Your saved game was from an older version, so a new game starts.', 'bad') : fresh;
}

export default function App() {
  const [g, dispatch] = useReducer(reducer, undefined, boot);
  const homeMap = STATE_MAPS[g.stateId];
  const latest = useRef(g);
  latest.current = g;

  // The world clock. It stops while the tab is hidden, so time never passes while you're away.
  useEffect(() => {
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      if (!document.hidden) dispatch({ type: 'time', dt });
    }, 250);
    return () => clearInterval(t);
  }, []);

  // Save every 2 s if something changed, and right away when the tab is hidden or closed.
  useEffect(() => {
    let saved: GameState | null = null;
    const save = () => { if (latest.current !== saved) { saveGame(latest.current); saved = latest.current; } };
    const t = setInterval(save, 2000);
    const onHide = () => { if (document.visibilityState === 'hidden') save(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', save);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', save); };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch({ type: 'escape' });
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLSelectElement)) {
        e.preventDefault();
        dispatch({ type: 'togglePause' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (g.toasts.length === 0) return;
    const t = setTimeout(() => dispatch({ type: 'dismissToast', id: g.toasts[0].id }), 3200);
    return () => clearTimeout(t);
  }, [g.toasts]);

  // Coach lines go away on their own; the tutorial bubble stays until its step is done.
  const coachKey = g.coach?.key;
  useEffect(() => {
    if (coachKey === undefined) return;
    const t = setTimeout(() => dispatch({ type: 'dismissCoach' }), 12000);
    return () => clearTimeout(t);
  }, [coachKey]);

  // The quarter report tucks itself away after a while; it stays in Peti Masuk.
  const reportQ = g.showReport ? g.reports[0]?.quarter : undefined;
  useEffect(() => {
    if (reportQ === undefined) return;
    const t = setTimeout(() => dispatch({ type: 'hideReport' }), 14000);
    return () => clearTimeout(t);
  }, [reportQ]);

  return (
    <div className={`app ${g.zoom} ${g.mode} ${g.panel ? 'has-panel' : ''}`}>
      <div className="world">
        {g.zoom === 'state' && homeMap
          ? <StateDiorama g={g} m={homeMap} dispatch={dispatch} />
          : <CountryDiorama g={g} dispatch={dispatch} />}
      </div>

      <TopBar g={g} dispatch={dispatch} />
      <div className="subbar">
        <Breadcrumb g={g} dispatch={dispatch} />
        <Ticker g={g} />
      </div>
      <GoalsCard g={g} dispatch={dispatch} />
      <Drawer g={g} dispatch={dispatch} />
      <OverlayBar g={g} dispatch={dispatch} />
      <ReportCard g={g} dispatch={dispatch} />
      <Dock g={g} dispatch={dispatch} />
      <CoachBubble g={g} dispatch={dispatch} />

      <div className="toasts" aria-live="polite">
        {g.toasts.map((t) => <div key={t.id} className={`toast glass ${t.tone}`}>{t.text}</div>)}
      </div>

      <EventModal g={g} dispatch={dispatch} />
      <ComplaintModal g={g} dispatch={dispatch} />
      <HqModal g={g} dispatch={dispatch} />
      <LevelUpModal g={g} dispatch={dispatch} />
      <StoryOverlay g={g} dispatch={dispatch} />
      <Intro g={g} dispatch={dispatch} />
    </div>
  );
}
