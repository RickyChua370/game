import type { ReactNode } from 'react';
import { PARTIES } from '../data/parties';
import { HQ_LEVELS } from '../data/progression';
import { formatRM } from '../game/selectors';
import { storageCap, type GameState } from '../game/state';
import { BuilderIcon, CapitalIcon, CoinIcon, LockIcon, OilIcon } from './Icons';

function Resource({ icon, label, value, max, color, locked, hint }: {
  icon: ReactNode; label: string; value?: string; max?: number; color?: string;
  locked?: string; hint?: string;
}) {
  return (
    <div className={`res ${locked ? 'locked' : ''}`} title={locked ?? hint}>
      <div className="res-icon">{icon}</div>
      <div className="res-body">
        <div className="res-label">{label}</div>
        {locked ? (
          <div className="res-locked"><LockIcon size={11} /> {locked}</div>
        ) : (
          <div className="res-bar">
            <div className="res-fill" style={{ width: `${Math.min(100, max ?? 0)}%`, background: color }} />
            <span>{value}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function TopBar({ g, onHq }: { g: GameState; onHq: () => void }) {
  const party = PARTIES[g.partyId];
  const hq = HQ_LEVELS.find((l) => l.level === g.hqLevel)!;
  const cap = storageCap(g);
  const free = g.builders - g.constructions.length;
  const oilStates = ['terengganu', 'sabah', 'sarawak'];
  const hasOil = oilStates.includes(party.homeState);

  return (
    <header className="topbar">
      <button className="party-badge" onClick={onHq} title="Open Party HQ">
        <span className="party-logo" style={{ background: party.color, borderColor: party.colorDark }}>
          {party.short}
        </span>
        <span className="party-text">
          <b>{party.name}</b>
          <small>{party.homeState === 'sarawak' && hq.level === 3 ? 'Premier of Sarawak' : hq.role}</small>
        </span>
        <span className="hq-level" title="Party HQ level">{g.hqLevel}</span>
      </button>

      <div className="resources">
        <Resource icon={<CoinIcon />} label="State Treasury" color="linear-gradient(#ffe066,#f2b705)"
          value={`${formatRM(g.treasury)} / ${formatRM(cap)}`} max={(g.treasury / cap) * 100}
          hint="State revenue: land premiums, quit rent, forestry, plus federal grants." />
        <Resource icon={<CapitalIcon />} label="Political Capital" color="linear-gradient(#8ce3ff,#2ea8e0)"
          value={`${Math.round(g.capital)} / ${g.capitalCap}`} max={(g.capital / g.capitalCap) * 100}
          hint="Earned from public trust. Spent on policies, deals and fast-tracking projects." />
        <Resource icon={<OilIcon />} label="Petroleum Payments"
          color="linear-gradient(#777,#222)"
          value={hasOil ? '5% cash payment' : undefined} max={hasOil ? 35 : 0}
          locked={hasOil ? undefined : 'Govern an oil state'}
          hint="Oil-producing states receive a 5% cash payment from the national oil company." />
        <Resource icon={<BuilderIcon />} label="Contractors" color="linear-gradient(#b2f2bb,#37b24d)"
          value={`${free} / ${g.builders} free`} max={(free / g.builders) * 100} />
      </div>

      <div className="clock">
        <div className="clock-date">Year 1 · December</div>
        <div className="clock-ge" title="General Election countdown. Parliament's maximum term is 5 years.">
          GE in <b>4y 7m</b>
        </div>
      </div>
    </header>
  );
}
