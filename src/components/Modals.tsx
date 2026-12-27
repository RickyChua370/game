import type { Dispatch } from 'react';
import { EVENTS, type Effects, type EventKind } from '../data/events';
import { METRICS } from '../data/metrics';
import { HQ_LEVELS } from '../data/progression';
import { fill, formatRM, TOWN_NAMES } from '../game/selectors';
import type { Action, GameState } from '../game/state';
import { Glyph } from '../render/Glyph';
import { House } from '../render/iso';

const KIND: Record<EventKind, { label: string; color: string; glyph: string }> = {
  disaster: { label: 'Disaster', color: '#2a7cc0', glyph: 'flood' },
  temptation: { label: 'Temptation', color: '#c98a1a', glyph: 'briefcase' },
  raid: { label: 'Enemy raid', color: '#5b2a7a', glyph: 'megaphone' },
  opportunity: { label: 'Opportunity', color: '#3f9a5a', glyph: 'star' },
};

/** A small illustrated header for each kind of event. */
function EventArt({ kind }: { kind: EventKind }) {
  const houses = [40, 95, 160, 225, 290, 350];
  return (
    <svg viewBox="0 0 400 96" preserveAspectRatio="xMidYMid slice" className="ev-art-svg" aria-hidden>
      {kind === 'disaster' && (
        <>
          <rect width="400" height="96" fill="#cfe3ea" />
          {houses.map((x, i) => <House key={x} x={x} y={74 + (i % 2) * 4} s={20} wall="#f7f1e6" roof={i % 2 ? '#e2574c' : '#a7b0b5'} outline="#5a4a3a55" />)}
          <rect y="72" width="400" height="24" fill="#7fb8cf" opacity="0.88" />
          {Array.from({ length: 40 }, (_, i) => <line key={i} x1={i * 11} y1={0} x2={i * 11 - 6} y2={44} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" />)}
        </>
      )}
      {kind === 'temptation' && (
        <>
          <rect width="400" height="96" fill="#f6ead0" />
          {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={60 + i * 36} cy={58 - (i % 3) * 10} r="14" fill="#f2c14e" stroke="#c48a1a" strokeWidth="2" />)}
          <rect x="150" y="50" width="100" height="40" rx="6" fill="#8a5a2b" />
          <rect x="185" y="42" width="30" height="10" rx="3" fill="none" stroke="#8a5a2b" strokeWidth="4" />
        </>
      )}
      {kind === 'raid' && (
        <>
          <rect width="400" height="96" fill="#3a1d4a" />
          {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={30 + i * 50} cy={70} rx={40} ry={22} fill="#7b3fa0" opacity="0.5" />)}
          {houses.map((x) => <House key={x} x={x} y={84} s={18} wall="#e8dff0" roof="#a7b0b5" outline="#00000033" />)}
          <g transform="translate(200 34) scale(2)" fill="none" stroke="#ff8fab" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-9-2v4h3l9 5v-18l-9 5z" /><path d="M6-3a4 4 0 010 6" />
          </g>
        </>
      )}
      {kind === 'opportunity' && <rect width="400" height="96" fill="#dff0e2" />}
    </svg>
  );
}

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
  return (
    <div className="chips">
      {chips.map((c) => <span key={c.text} className={c.good ? 'good' : 'bad'}><Glyph name={c.good ? 'arrowUp' : 'arrowDown'} size={10} stroke={2.6} /> {c.text}</span>)}
    </div>
  );
}

export function EventModal({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  if (!g.activeEvent) return null;
  const ev = EVENTS[g.activeEvent.id];
  const kind = KIND[ev.kind];
  const chosen = g.activeEvent.chosen;
  const choice = chosen !== null ? ev.choices[chosen] : null;

  return (
    <div className="backdrop" onClick={() => chosen === null && dispatch({ type: 'closeEvent' })}>
      <div className="dialog glass event" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label={fill(ev.title, g, TOWN_NAMES)}>
        <div className="ev-art">
          <EventArt kind={ev.kind} />
          <span className="ev-kind" style={{ background: kind.color }}><Glyph name={kind.glyph} size={12} stroke={2.2} /> {kind.label}</span>
          {chosen === null && <button className="close" onClick={() => dispatch({ type: 'closeEvent' })} aria-label="Close"><Glyph name="close" size={14} stroke={2.4} /></button>}
        </div>
        <div className="ev-body">
          <h2>{fill(ev.title, g, TOWN_NAMES)}</h2>
          {!choice ? (
            <>
              <p>{fill(ev.body, g, TOWN_NAMES)}</p>
              <div className="choices">
                {ev.choices.map((c, i) => (
                  <button key={i} className="choice" onClick={() => dispatch({ type: 'choose', index: i })}>
                    <span>{c.label}</span>
                    <em>
                      {c.cost?.treasury ? <><Glyph name="coin" size={12} stroke={2.2} /> {formatRM(c.cost.treasury)}</> : null}
                      {c.cost?.capital ? <><Glyph name="star" size={12} stroke={2.2} /> {c.cost.capital} PC</> : null}
                      {!c.cost ? 'Free' : null}
                    </em>
                  </button>
                ))}
              </div>
              <small className="hint">You only see the full effects after you decide, like in real government.</small>
            </>
          ) : (
            <>
              <div className="outcome">
                <small>You chose: {choice.label}</small>
                <p>{choice.outcome}</p>
                <EffectChips e={choice.effects} />
              </div>
              <div className="dyk"><b>Did you know?</b> {ev.didYouKnow}</div>
              <button className="btn green wide" onClick={() => dispatch({ type: 'closeEvent' })}>Continue</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function HqModal({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  if (!g.hqOpen) return null;
  const next = HQ_LEVELS.find((l) => l.level === g.hqLevel + 1);
  return (
    <div className="backdrop" onClick={() => dispatch({ type: 'toggleHq' })}>
      <div className="dialog glass hq" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label="Party HQ">
        <div className="hq-head">
          <div><small>Party HQ</small><h2>The road to Putrajaya</h2></div>
          <button className="close" onClick={() => dispatch({ type: 'toggleHq' })} aria-label="Close"><Glyph name="close" size={14} stroke={2.4} /></button>
        </div>
        <ol className="ladder">
          {HQ_LEVELS.map((l) => (
            <li key={l.level} className={l.level < g.hqLevel ? 'done' : l.level === g.hqLevel ? 'current' : 'future'}>
              <span className="lv">{l.level}</span>
              <div>
                <b>{l.title}</b> <small>{l.role}</small>
                <div className="unlocks">{l.unlocks.join(' · ')}</div>
              </div>
              {l.level > g.hqLevel && <Glyph name="lock" size={13} />}
            </li>
          ))}
        </ol>
        {next?.cost && (
          <div className="upgrade">
            <div>
              Upgrade to <b>Level {next.level}: {next.title}</b>
              <div className="upgrade-cost">
                <span><Glyph name="coin" size={13} /> {formatRM(next.cost.treasury)}</span>
                <span><Glyph name="star" size={13} /> {next.cost.capital} PC</span>
                <span>{next.cost.days} days</span>
              </div>
            </div>
            <button className="btn green" onClick={() => dispatch({ type: 'toast', text: 'HQ upgrades come in the next prototype.' })}>Upgrade</button>
          </div>
        )}
      </div>
    </div>
  );
}
