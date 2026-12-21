import type { Dispatch } from 'react';
import { EVENTS, type Effects } from '../data/events';
import { METRICS } from '../data/metrics';
import { HQ_LEVELS } from '../data/progression';
import { fill, formatRM, TOWN_NAMES } from '../game/selectors';
import type { Action, GameState } from '../game/state';
import { BriefcaseIcon, CapitalIcon, CoinIcon, DropIcon, LockIcon, MegaphoneIcon } from './Icons';

const KIND = {
  disaster: { label: 'Disaster', icon: <DropIcon size={34} />, cls: 'disaster' },
  temptation: { label: 'Temptation', icon: <BriefcaseIcon size={34} />, cls: 'temptation' },
  raid: { label: 'Enemy raid', icon: <MegaphoneIcon size={34} />, cls: 'raid' },
  opportunity: { label: 'Opportunity', icon: <CoinIcon size={34} />, cls: 'opportunity' },
};

function EffectChips({ e }: { e: Effects }) {
  const chips: { text: string; good: boolean }[] = [];
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  if (e.treasury) chips.push({ text: `Treasury ${e.treasury > 0 ? '+' : '−'}${formatRM(Math.abs(e.treasury))}`, good: e.treasury > 0 });
  if (e.capital) chips.push({ text: `Political Capital ${sign(e.capital)}`, good: e.capital > 0 });
  for (const [id, d] of Object.entries(e.metrics ?? {})) {
    const def = METRICS.find((m) => m.id === id)!;
    chips.push({ text: `${def.label} ${sign(d!)}${def.unit === '%' ? ' pts' : ''}`, good: def.higherIsBetter ? d! > 0 : d! < 0 });
  }
  if (e.ppk) chips.push({ text: `PPK influence ${sign(e.ppk)}%`, good: e.ppk < 0 });
  return <div className="chips">{chips.map((c) => <span key={c.text} className={c.good ? 'good' : 'bad'}>{c.text}</span>)}</div>;
}

export function EventModal({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  if (!g.activeEvent) return null;
  const ev = EVENTS[g.activeEvent.id];
  const kind = KIND[ev.kind];
  const chosen = g.activeEvent.chosen;
  const choice = chosen !== null ? ev.choices[chosen] : null;

  return (
    <div className="modal-backdrop" onClick={() => chosen === null && dispatch({ type: 'closeEvent' })}>
      <div className={`card event ${kind.cls}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="event-head">
          <div className="event-icon">{kind.icon}</div>
          <div>
            <div className="event-kind">{kind.label}</div>
            <h2>{fill(ev.title, g, TOWN_NAMES)}</h2>
          </div>
          {chosen === null && <button className="close" onClick={() => dispatch({ type: 'closeEvent' })} aria-label="Close">×</button>}
        </div>

        {!choice ? (
          <>
            <p className="event-body">{fill(ev.body, g, TOWN_NAMES)}</p>
            <div className="choices">
              {ev.choices.map((c, i) => (
                <button key={i} className="choice" onClick={() => dispatch({ type: 'choose', index: i })}>
                  <span>{c.label}</span>
                  {c.cost && (
                    <span className="choice-cost">
                      {c.cost.treasury && <><CoinIcon size={16} /> {formatRM(c.cost.treasury)}</>}
                      {c.cost.capital && <><CapitalIcon size={16} /> {c.cost.capital}</>}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <p className="hint">Effects are revealed after you decide, like in real government.</p>
          </>
        ) : (
          <>
            <div className="outcome">
              <div className="outcome-label">You chose: {choice.label}</div>
              <p>{choice.outcome}</p>
              <EffectChips e={choice.effects} />
            </div>
            <div className="dyk"><b>Did you know?</b> {ev.didYouKnow}</div>
            <button className="btn green wide" onClick={() => dispatch({ type: 'closeEvent' })}>Continue</button>
          </>
        )}
      </div>
    </div>
  );
}

export function HqModal({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  if (!g.hqOpen) return null;
  const next = HQ_LEVELS.find((l) => l.level === g.hqLevel + 1);
  return (
    <div className="modal-backdrop" onClick={() => dispatch({ type: 'toggleHq' })}>
      <div className="card hq" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="event-head">
          <h2>Party HQ · The road to Putrajaya</h2>
          <button className="close" onClick={() => dispatch({ type: 'toggleHq' })} aria-label="Close">×</button>
        </div>
        <ol className="ladder">
          {HQ_LEVELS.map((l) => (
            <li key={l.level} className={l.level < g.hqLevel ? 'done' : l.level === g.hqLevel ? 'current' : 'future'}>
              <span className="lv">{l.level}</span>
              <div>
                <div className="lv-title">{l.title} <small>· {l.role}</small></div>
                <div className="lv-unlocks">{l.unlocks.join(' · ')}</div>
              </div>
              {l.level > g.hqLevel && <LockIcon size={14} color="#9aa7c7" />}
            </li>
          ))}
        </ol>
        {next?.cost && (
          <div className="upgrade">
            <div>
              Upgrade to <b>Level {next.level}: {next.title}</b>
              <div className="upgrade-cost">
                <CoinIcon size={16} /> {formatRM(next.cost.treasury)} &nbsp; <CapitalIcon size={16} /> {next.cost.capital} &nbsp; · {next.cost.days} days
              </div>
            </div>
            <button className="btn green" onClick={() => dispatch({ type: 'toast', text: 'HQ upgrades come in the next prototype.' })}>
              Upgrade
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
