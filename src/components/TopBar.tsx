import type { Dispatch } from 'react';
import { PARTIES } from '../data/parties';
import { STATES } from '../data/states';
import { formatRM, roleTitle } from '../game/selectors';
import { storageCap, type Action, type GameState } from '../game/state';
import { Glyph } from '../render/Glyph';

const OIL_STATES = ['terengganu', 'sabah', 'sarawak'];

function Pill({ icon, color, value, sub, pct, title, locked }: {
  icon: string; color: string; value: string; sub?: string; pct: number; title: string; locked?: boolean;
}) {
  return (
    <div className={`pill glass ${locked ? 'locked' : ''}`} title={title}>
      <span className="pill-ic" style={{ background: locked ? '#9aa5a8' : color }}><Glyph name={locked ? 'lock' : icon} size={15} stroke={2} /></span>
      <div>
        <b>{value}</b>{sub && <small>{sub}</small>}
        <i><b style={{ width: `${Math.min(100, pct * 100)}%`, background: color }} /></i>
      </div>
    </div>
  );
}

export function TopBar({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const party = PARTIES[g.partyId];
  const cap = storageCap(g);
  const free = g.builders - g.constructions.length;
  const hasOil = OIL_STATES.includes(party.homeState);

  return (
    <header className="topbar">
      <button className="party glass" onClick={() => dispatch({ type: 'toggleHq' })} title="Open Party HQ">
        <span className="party-logo" style={{ background: party.color }}>{party.short}<i>{g.hqLevel}</i></span>
        <span className="party-text"><b>{party.name}</b><small>{roleTitle(g)}</small></span>
      </button>

      <div className="resources">
        <Pill icon="coin" color="#e9a23b" value={formatRM(g.treasury)} sub={`/ ${formatRM(cap).replace('RM ', '')}`} pct={g.treasury / cap}
          title="State Treasury: land premiums, quit rent and forestry, plus federal grants." />
        <Pill icon="star" color="#4aa3df" value={`${Math.round(g.capital)}`} sub={`/ ${g.capitalCap}`} pct={g.capital / g.capitalCap}
          title="Political Capital: earned from public trust, spent on policies, deals and fast-tracking." />
        <Pill icon="oil" color="#3b3b3b" value={hasOil ? '5% payment' : 'Locked'} pct={hasOil ? 0.35 : 0} locked={!hasOil}
          title={hasOil ? 'Oil-producing states receive a 5% cash payment from the national oil company.' : `${STATES[party.homeState].name} does not produce oil. Govern an oil state to unlock.`} />
        <Pill icon="hardhat" color="#5fae6b" value={`${free} free`} sub={`/ ${g.builders}`} pct={free / g.builders}
          title="Contractors: each one builds one project at a time." />
      </div>

      <div className="date glass" title="Parliament's maximum term is 5 years.">
        <b>Year 1 · December</b>
        <small>General election in <em>4y 7m</em></small>
      </div>
    </header>
  );
}
