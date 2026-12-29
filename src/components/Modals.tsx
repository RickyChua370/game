import { useRef, useState, type Dispatch } from 'react';
import { EVENTS, type Effects, type EventKind } from '../data/events';
import { METRICS } from '../data/metrics';
import { quarterName } from '../data/clock';
import { COMPLAINTS, costOf, METHODS, methodQuarters, methodsFor, methodText } from '../data/level1';
import { PARTIES, PARTY_LIST, type PartyId } from '../data/parties';
import { COMMUNITIES, COMMUNITY_GROUPS, type Community, type Gender } from '../data/communities';
import { HQ_LEVELS } from '../data/progression';
import { HOME_STATE_LIST, HOME_STATES, STATES, type HomeStateId } from '../data/states';
import { agencyOf, complaintTitle, fillPlace, homeState, methodBlocked } from '../game/level1';
import { fill, formatMonths, formatRM, TOWN_NAMES } from '../game/selectors';
import { ReportView } from './SidePanels';
import { LangToggle } from './Story';
import { RIVAL_LEVEL_UP } from '../data/story';
import { characters, homeTownName, storyText, tutorialTarget } from '../game/story';
import { lookFor, Portrait } from '../render/StoryArt';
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
  if (e.treasury) chips.push({ text: `Funds ${e.treasury > 0 ? '+' : '−'}${formatRM(Math.abs(e.treasury))}`, good: e.treasury > 0 });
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
  return (
    <div className="backdrop" onClick={() => dispatch({ type: 'toggleHq' })}>
      <div className="dialog glass hq" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label="Party HQ levels">
        <div className="hq-head">
          <small>Party HQ · {g.partyName}</small>
          <h2>From branch to Putrajaya</h2>
          <button className="close" onClick={() => dispatch({ type: 'toggleHq' })} aria-label="Close"><Glyph name="close" size={14} stroke={2.4} /></button>
        </div>
        <ol className="ladder">
          {HQ_LEVELS.map((l) => (
            <li key={l.level} className={l.level < g.hqLevel ? 'done' : l.level === g.hqLevel ? 'current' : 'future'}>
              <span className="lv">{l.level}</span>
              <div>
                <b>{l.role}</b> <small>{l.title}</small>
                <div className="unlocks">New: {[...l.newMetrics, l.newResource].join(' · ')}</div>
                <div className="lesson">{l.lesson}</div>
              </div>
              {l.level > g.hqLevel && <Glyph name="lock" size={13} />}
            </li>
          ))}
        </ol>
        <p className="hq-foot">You level up by finishing the goals for your level, at your own pace. The clock never decides it for you.</p>
      </div>
    </div>
  );
}

/**
 * One complaint and the ways to deal with it. Branch problems: fix it yourself three ways.
 * Outside problems: say who is responsible and offer two ways to escalate.
 * Each choice shows its cost, its delay and who wins or loses.
 */
export function ComplaintModal({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const c = g.complaints.find((x) => x.id === g.openComplaint);
  if (!c) return null;
  const def = COMPLAINTS[c.kind];
  const state = homeState(g);
  const outside = def.scope === 'outside';
  const tut = tutorialTarget(g).method;
  const close = () => dispatch({ type: 'closeComplaint' });
  return (
    <div className="backdrop" onClick={close}>
      <div className="dialog glass complaint" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label={complaintTitle(c)}>
        <div className="cm-head">
          <span className={`c-ic big ${outside ? 'outside' : ''}`}><Glyph name={def.glyph} size={24} /></span>
          <div>
            <small>Aduan · {def.malay}</small>
            <h2>{complaintTitle(c)}</h2>
          </div>
          <button className="close" onClick={close} aria-label="Close"><Glyph name="close" size={14} stroke={2.4} /></button>
        </div>
        <div className="ev-body">
          <p>{fillPlace(def.body, c.place)}{c.age > 0 && ` Reported ${c.age} quarter${c.age > 1 ? 's' : ''} ago.`}{c.escalated && ' It is getting worse.'}</p>
          {outside && (
            <div className="not-yours">
              <b><Glyph name="arrowUp" size={13} stroke={2.4} /> Outside your power</b>
              <span>{def.notYours} This is a job for <b>{agencyOf(g, c.kind)}</b>, so you escalate it.</span>
            </div>
          )}
          <div className="choices">
            {methodsFor(c.kind).map((m) => {
              const md = METHODS[m];
              const blocked = methodBlocked(g, c, m);
              return (
                <button key={m} className={`choice method ${m} ${m === tut ? 'tut' : ''}`} disabled={!!blocked} onClick={() => dispatch({ type: 'fix', id: c.id, method: m })}>
                  <span className="m-main">
                    <b>{methodText(c.kind, state, md.label)}</b>
                    <small>{blocked ?? methodText(c.kind, state, md.tradeOff)}</small>
                  </span>
                  <span className="m-tags">
                    <em>{m === 'contractor' ? <><Glyph name="coin" size={11} stroke={2.2} /> RM {costOf(c.kind)}k</> : 'Free'}</em>
                    <em><Glyph name="clock" size={11} stroke={2.2} /> {formatMonths(methodQuarters(c.kind, m))}</em>
                    <em className="good"><Glyph name="heart" size={11} stroke={2.2} /> +{md.happiness}</em>
                    {m === 'rep' && <em>1 a quarter</em>}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="dyk">
            <b>Did you know?</b> {def.didYouKnow}
            {def.source && <small className="src">Source: {def.source}</small>}
          </div>
          <small className="hint">The clock is paused while you decide.</small>
        </div>
      </div>
    </div>
  );
}

export function LevelUpModal({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  if (!g.levelUpOpen) return null;
  const lv = HQ_LEVELS.find((l) => l.level === g.hqLevel)!;
  const town = homeTownName(g);
  return (
    <div className="backdrop">
      <div className="dialog glass levelup" role="dialog" aria-modal aria-label={`Level ${lv.level}`}>
        <div className="lu-badge"><span>{lv.level}</span></div>
        <div className="ev-body">
          <small className="kicker">Level {lv.level} unlocked</small>
          <h2>You are now the ADUN for {town}</h2>
          <p>Residents saw you get things done. The party named you its candidate for the state seat, and you won. As an ADUN you sit in the state assembly (DUN).</p>
          <ul className="lu-list">
            <li><b>New numbers:</b> {lv.newMetrics.join(', ')}</li>
            <li><b>New resource:</b> {lv.newResource}</li>
            <li><b>Lesson:</b> {lv.lesson}</li>
          </ul>
          <div className="say lu-zul">
            <Portrait look={lookFor(g, 'rival')} size={40} />
            <div><small>{characters(g).rival.name}</small><q>{storyText(g, RIVAL_LEVEL_UP)}</q></div>
          </div>
          <div className="dyk"><b>Coming next.</b> Level 2 is the next milestone of this prototype. Until then your game is saved here and complaints keep coming in.</div>
          <button className="btn green wide" onClick={() => dispatch({ type: 'closeLevelUp' })}>Continue</button>
        </div>
      </div>
    </div>
  );
}

/** New game: character creation in three steps — who you are, Dad's party, and the home state. */
export function Intro({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(g.playerName);
  const [gender, setGender] = useState<Gender | null>(null);
  const [community, setCommunity] = useState<Community | null>(null);
  const [partyId, setPartyId] = useState<PartyId | null>(null);
  const [partyName, setPartyName] = useState('');
  const [stateId, setStateId] = useState<HomeStateId | null>(null);
  const [missing, setMissing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (g.intro !== 'pick') return null;

  const needName = () => {
    if (name.trim()) return false;
    setMissing(true);
    input.current?.focus();
    return true;
  };
  const next = () => {
    if (step === 0) {
      if (needName() || !gender || !community) { if (!needName()) setMissing(false); return; }
    }
    if (step === 1 && !partyId) return;
    setStep(step + 1);
  };
  const start = () => {
    if (!name.trim() || !gender || !community || !partyId || !stateId) return;
    dispatch({
      type: 'newGame',
      character: { name, gender, community, partyId, partyName: partyName || PARTIES[partyId].name, stateId, lang: g.lang },
      seed: Math.floor(Math.random() * 2 ** 31),
    });
  };
  const preview = community && gender
    ? { skin: COMMUNITIES[community].skin, hair: COMMUNITIES[community].hair, head: gender === 'f' ? 'long' as const : 'short' as const, gender }
    : null;

  return (
    <div className="backdrop intro">
      <div className="dialog glass picker" role="dialog" aria-modal aria-label="New game">
        <div className="ev-body">
          <div className="story-top">
            <small className="kicker">Malaysia 2050 · {['Who you are', "Dad's party", 'Your state'][step]}</small>
            <LangToggle g={g} dispatch={dispatch} />
          </div>

          {step === 0 && (
            <>
              <h2>Who are you?</h2>
              <p>You start as a local branch leader and work your way up to Putrajaya. All parties and characters are fictional.</p>
              <div className="wiz-id">
                <div className="wiz-fields">
                  <label className={`name-field ${missing ? 'missing' : ''}`}>
                    <span>Your name</span>
                    <input ref={input} value={name} maxLength={20} placeholder="Type your name" autoComplete="off"
                      onChange={(e) => { setName(e.target.value); setMissing(false); }} />
                    {missing && <small role="alert">Type your name first.</small>}
                  </label>
                  <small className="pick-label">You are</small>
                  <div className="chips-row">
                    {(['m', 'f'] as Gender[]).map((x) => (
                      <button key={x} className={`chip ${gender === x ? 'on' : ''}`} onClick={() => setGender(x)}>{x === 'm' ? 'Male' : 'Female'}</button>
                    ))}
                  </div>
                  <small className="pick-label">Your community</small>
                  <div className="chips-row">
                    {COMMUNITY_GROUPS.map((gr) => {
                      const on = community !== null && COMMUNITIES[community].group === gr.id;
                      return <button key={gr.id} className={`chip ${on ? 'on' : ''}`} onClick={() => setCommunity(gr.options[0])}>{gr.label}</button>;
                    })}
                  </div>
                  {community && COMMUNITIES[community].group === 'bumiputera' && (
                    <div className="chips-row sub">
                      {COMMUNITY_GROUPS.find((x) => x.id === 'bumiputera')!.options.map((id) => (
                        <button key={id} className={`chip ${community === id ? 'on' : ''}`} onClick={() => setCommunity(id)}>{COMMUNITIES[id].label}</button>
                      ))}
                    </div>
                  )}
                  <small className="hint">Community changes names, looks and family history. It never changes difficulty.</small>
                </div>
                <div className="wiz-preview" aria-hidden>
                  {preview ? <Portrait look={preview} size={72} /> : <span className="wiz-empty" />}
                  <small>{name.trim() || 'You'}{community ? ` · ${COMMUNITIES[community].label}` : ''}</small>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2>Dad's party</h2>
              <p>Your father founded a party. Pick it, and rename it if you like. The other four are run by the computer.</p>
              <div className="party-grid">
                {PARTY_LIST.map((p) => (
                  <button key={p.id} className={`party-card ${partyId === p.id ? 'on' : ''}`}
                    onClick={() => { setPartyId(p.id); setPartyName(p.name); }}>
                    <span className="party-logo" style={{ background: p.color }}>{p.short}</span>
                    <span className="pc-text">
                      <b>{p.name}</b>
                      <span className="pc-tag">{p.standsFor}</span>
                    </span>
                  </button>
                ))}
              </div>
              {partyId && (
                <label className="name-field">
                  <span>Party name (you can rename it)</span>
                  <input value={partyName} maxLength={30} onChange={(e) => setPartyName(e.target.value)} />
                </label>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h2>Your state</h2>
              <p>The state gives you its problems. One of the other four parties holds each of the other states.</p>
              <div className="party-grid">
                {HOME_STATE_LIST.map((id) => (
                  <button key={id} className={`party-card ${stateId === id ? 'on' : ''}`} onClick={() => setStateId(id)}>
                    <span className="pc-text">
                      <b>{STATES[id].name}</b>
                      <span className="pc-tag">Branch in {TOWN_NAMES[HOME_STATES[id].homeTown]}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="story-actions wiz-actions">
            {step > 0
              ? <button className="btn ghost" onClick={() => setStep(step - 1)}>Back</button>
              : <span className="dots" aria-label={`Step ${step + 1} of 3`}>{[0, 1, 2].map((i) => <i key={i} className={i === step ? 'on' : ''} />)}</span>}
            {step < 2
              ? <button className="btn green" onClick={next} disabled={(step === 0 && (!name.trim() || !gender || !community)) || (step === 1 && !partyId)}>Next</button>
              : <button className="btn green" onClick={start} disabled={!stateId}>Start</button>}
          </div>
          <small className="hint">EN/BM switches the story text. Your game saves in this browser.</small>
        </div>
      </div>
    </div>
  );
}

/** The quarter report pops up without stopping the game. */
export function ReportCard({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const r = g.reports[0];
  if (!g.showReport || !r) return null;
  return (
    <section className="report-card glass" aria-live="polite" aria-label="Quarter report">
      <div className="rc-head">
        <Glyph name="report" size={16} />
        <b>{quarterName(r.quarter).long} report</b>
        <button className="dr-close" onClick={() => dispatch({ type: 'dismissReport' })} aria-label="Close report"><Glyph name="close" size={14} stroke={2.4} /></button>
      </div>
      <ReportView report={r} />
    </section>
  );
}
