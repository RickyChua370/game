// The story on top of Level 1: opening scenes, the tape, coach lines and the Vision 2050 page.
import type { Dispatch } from 'react';
import { PARTIES } from '../data/parties';
import {
  COUGH, CREDITS, OPENING, SPEECH, TAPE, TAPE_FRAGMENTS, UI_TEXT,
  type Lang, type Scene, type Speaker, type Text,
} from '../data/story';
import { VISION, VISION_GOALS } from '../data/vision';
import { characters, defaultRivalName, isSpeechPage, storyText, TAPE_PAGES, tutorialStep } from '../game/story';
import { goalStatus } from '../game/vision';
import type { Action, GameState } from '../game/state';
import { Glyph } from '../render/Glyph';
import { lookFor, Portrait, StoryArt } from '../render/StoryArt';

type Props = { g: GameState; dispatch: Dispatch<Action> };

export function LangToggle({ g, dispatch }: Props) {
  const opt = (lang: Lang, label: string) => (
    <button className={g.lang === lang ? 'on' : ''} aria-pressed={g.lang === lang} onClick={() => dispatch({ type: 'setLang', lang })}>{label}</button>
  );
  return <div className="lang" role="group" aria-label="Story language">{opt('en', 'EN')}{opt('ms', 'BM')}</div>;
}

function Say({ g, who, text }: { g: GameState; who: Speaker; text: Text }) {
  return (
    <div className="say">
      <Portrait look={lookFor(g, who)} size={40} />
      <div>
        <small>{characters(g)[who].name}</small>
        <q>{storyText(g, text)}</q>
      </div>
    </div>
  );
}

function Dyk({ g, text }: { g: GameState; text: Text }) {
  return <div className="dyk"><b>{UI_TEXT.dyk[g.lang]}</b> {storyText(g, text)}</div>;
}

/** Page dots, Skip and Next. */
function Actions({ g, dispatch, page, pages, next }: Props & { page: number; pages: number; next?: Text }) {
  const t = (x: Text) => x[g.lang];
  return (
    <div className="story-actions">
      <button className="btn ghost" onClick={() => dispatch({ type: 'storySkip' })}>{t(g.story.replay ? UI_TEXT.close : UI_TEXT.skip)}</button>
      <span className="dots" aria-label={`Page ${page + 1} of ${pages}`}>
        {Array.from({ length: pages }, (_, i) => <i key={i} className={i === page ? 'on' : ''} />)}
      </span>
      <button className="btn green" autoFocus onClick={() => dispatch({ type: 'storyNext' })}>{t(next ?? UI_TEXT.next)}</button>
    </div>
  );
}

function Frame({ g, dispatch, art, playing, compact, wordy, kicker, children }: Props & { art: Scene['art']; playing?: boolean; compact?: boolean; wordy?: boolean; kicker: Text; children: React.ReactNode }) {
  const party = PARTIES[g.partyId];
  return (
    <div className="backdrop story" role="dialog" aria-modal aria-label={storyText(g, kicker)}>
      <div className={`story-card glass ${compact ? 'compact' : ''} ${wordy ? 'wordy' : ''}`}>
        <div className="story-art">
          <StoryArt art={art} color={party.color} short={party.short} playing={playing}
            player={lookFor(g, 'player')} dad={lookFor(g, 'dad')} rival={lookFor(g, 'rival')} gg={lookFor(g, 'gg')} />
        </div>
        <div className="story-body">
          <div className="story-top">
            <small className="kicker">{storyText(g, kicker)}</small>
            <LangToggle g={g} dispatch={dispatch} />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function OpeningScene({ g, dispatch }: Props) {
  const sc = OPENING[g.story.page];
  if (!sc) return null;
  const chosen = g.story.choices[sc.id];
  const reply = sc.choices && chosen !== undefined ? sc.choices.options[chosen].reply : undefined;
  return (
    <Frame g={g} dispatch={dispatch} art={sc.art} kicker={sc.kicker} wordy={!!sc.choices}>
      <p className="story-text">{storyText(g, sc.text)}</p>
      {sc.historyText && <p className="story-text">{storyText(g, sc.historyText)}</p>}
      {sc.nameRival && chosen === undefined && (
        <label className="name-field rival-name">
          <span className="story-text">{UI_TEXT.rivalName[g.lang]}</span>
          <input value={g.rivalName} placeholder={defaultRivalName(g)} maxLength={20} autoComplete="off"
            onChange={(e) => dispatch({ type: 'setRivalName', name: e.target.value })} />
        </label>
      )}
      {sc.say && <Say g={g} who={sc.say.who} text={sc.say.text} />}
      {sc.choices && chosen === undefined && (
        <div className="story-choices">
          {sc.choices.options.map((o, i) => (
            <button key={i} className="choice" onClick={() => dispatch({ type: 'storyChoose', index: i })}>
              <span>{storyText(g, o.text)}</span>
            </button>
          ))}
        </div>
      )}
      {reply && <Say g={g} who={sc.choices!.who} text={reply} />}
      {sc.choices && chosen !== undefined && sc.news && (
        <div className="news-strip"><b>{UI_TEXT.berita[g.lang]}</b> {storyText(g, sc.news)}</div>
      )}
      {sc.dyk && <Dyk g={g} text={sc.dyk} />}
      {(!sc.choices || chosen !== undefined) && (
        <Actions g={g} dispatch={dispatch} page={g.story.page} pages={OPENING.length} next={sc.next} />
      )}
    </Frame>
  );
}

function TapeScene({ g, dispatch }: Props) {
  const page = g.story.page;
  const replay = g.story.replay;
  const ggName = characters(g).gg.name;
  const label: Text = { en: `${ggName} · 16 September 1963`, ms: `${ggName} · 16 September 1963` };
  const actions = <Actions g={g} dispatch={dispatch} page={page} pages={TAPE_PAGES} next={page === TAPE_PAGES - 1 ? (replay ? UI_TEXT.close : UI_TEXT.begin) : undefined} />;

  if (isSpeechPage(page)) {
    return (
      <Frame g={g} dispatch={dispatch} art="tape" playing kicker={label}>
        <blockquote className="speech">
          {SPEECH[page].map((line, i) => (
            <span key={i} className={line.goal ? (g.visionDone.includes(line.goal) ? 'hope lit' : 'hope') : ''}>
              {storyText(g, line.text)}{' '}
            </span>
          ))}
        </blockquote>
        {page === COUGH.page && <small className="cough">{COUGH.text[g.lang]}</small>}
        {actions}
      </Frame>
    );
  }
  return (
    <Frame g={g} dispatch={dispatch} art="tape" compact kicker={TAPE.hopes.kicker}>
      <p className="story-text">{storyText(g, TAPE.hopes.text)}</p>
      <ol className="hopes">
        {VISION_GOALS.map((v) => (
          <li key={v.id} className={g.visionDone.includes(v.id) ? 'lit' : ''}>
            <b>{v.n}</b><span><strong>{v.title[g.lang]}</strong><q>{v.line[g.lang]}</q></span>
          </li>
        ))}
      </ol>
      {!replay && TAPE.hopes.say.map((s, i) => <Say key={i} g={g} who={s.who} text={s.text} />)}
      {actions}
    </Frame>
  );
}

/** Full-screen story: the opening, then the tape (also replayed from Vision 2050). */
export function StoryOverlay({ g, dispatch }: Props) {
  if (g.mode !== 'campaign' || g.intro) return null;
  if (g.story.phase === 'opening') return <OpeningScene g={g} dispatch={dispatch} />;
  if (g.story.phase === 'tape' || g.story.replay) return <TapeScene g={g} dispatch={dispatch} />;
  return null;
}

/** Dad during the tutorial, and short coach lines during play. */
export function CoachBubble({ g, dispatch }: Props) {
  if (g.mode !== 'campaign' || g.intro || g.story.replay) return null;
  const chars = characters(g);
  const step = tutorialStep(g);
  if (step) {
    return (
      <aside className="coach glass tutorial" aria-live="polite" aria-label="Tutorial">
        <Portrait look={lookFor(g, 'dad')} size={44} />
        <div className="coach-text">
          <small>{chars.dad.name} · {UI_TEXT.step[g.lang].replace('{n}', String(step.n))}</small>
          <p className="line">{storyText(g, step.line)}</p>
          <p className="how">{storyText(g, step.how)}</p>
          <button className="skip" onClick={() => dispatch({ type: 'storySkip' })}>{UI_TEXT.skipTutorial[g.lang]}</button>
        </div>
      </aside>
    );
  }
  const c = g.coach;
  if (!c) return null;
  return (
    <aside className="coach glass" aria-live="polite" aria-label={chars[c.who].name}>
      <Portrait look={lookFor(g, c.who)} size={44} />
      <div className="coach-text">
        {/* "Father · Your father" says the same thing twice, so the father shows his name only. */}
        <small>{c.who === 'dad' ? chars.dad.name : `${chars[c.who].name} · ${chars[c.who].role[g.lang]}`}</small>
        {c.lines.slice(0, 3).map((l, i) => <p key={i} className={i === 0 ? 'line' : 'how'}>{storyText(g, l)}</p>)}
      </div>
      <button className="dr-close" onClick={() => dispatch({ type: 'dismissCoach' })} aria-label="Dismiss"><Glyph name="close" size={13} stroke={2.4} /></button>
    </aside>
  );
}

/** Wawasan 2050: the five goals, the tape and the later tapes. */
export function VisionPanel({ g, dispatch }: Props) {
  return (
    <>
      <div className="tape-card">
        <Portrait look={lookFor(g, 'gg')} size={40} />
        <div>
          <b>{characters(g).gg.name}'s tape</b>
          <small>Recorded 16 September 1963. {g.visionDone.length}/5 lines lit.</small>
        </div>
        <button className="btn blue" onClick={() => dispatch({ type: 'playTape' })}><Glyph name="play" size={12} stroke={2.4} /> Play</button>
      </div>
      <p className="muted small vision-note">
        Each goal has a score from 0 to 100. It is fulfilled when it stays at {VISION.threshold} or more for {VISION.holdQuarters} quarters in a row, with every measure unlocked.
      </p>
      <ol className="vision">
        {VISION_GOALS.map((v) => {
          const st = goalStatus(g, v);
          const done = g.visionDone.includes(v.id);
          const streak = g.visionStreak[v.id] ?? 0;
          return (
            <li key={v.id} className={done ? 'lit' : st.score === null ? 'locked' : ''}>
              <div className="v-head">
                <b className="v-n">{v.n}</b>
                <div>
                  <strong>{v.title.en}</strong>
                  <q>{v.line[g.lang]}</q>
                </div>
                <span className="v-score">{done ? <Glyph name="star" size={16} stroke={2.2} /> : st.score === null ? <Glyph name="lock" size={14} stroke={2.2} /> : st.score}</span>
              </div>
              <i className="v-bar"><b style={{ width: `${done ? 100 : st.score ?? 0}%` }} /></i>
              <small className="v-status">
                {done ? 'Fulfilled. Its line on the tape is lit.'
                  : st.score === null ? `Locked. The first measure unlocks at Level ${st.nextUnlock}.`
                    : st.complete ? `${Math.min(streak, VISION.holdQuarters)}/${VISION.holdQuarters} quarters at ${VISION.threshold}+.`
                      : `Partly measured: ${st.live} of ${st.total} measures.`}
              </small>
              <ul className="v-measures">
                {v.measures.map((m) => {
                  const on = !!m.metric && g.hqLevel >= m.unlockLevel;
                  return <li key={m.label} className={on ? 'on' : ''}>{m.label}{!on && <em>Lv {m.unlockLevel}</em>}</li>;
                })}
              </ul>
              {v.regional && <small className="v-status">Also needs every region at {VISION.regionMin}+, with no more than {VISION.maxGap} points between the best and worst.</small>}
            </li>
          );
        })}
      </ol>
      <h4 className="v-tapes">More of the tape</h4>
      <ul className="fragments">
        {TAPE_FRAGMENTS.map((f) => (
          <li key={f.chapter}><Glyph name="lock" size={12} stroke={2.2} /> Chapter {f.chapter} <em>Unlocks at Level {f.unlockLevel}</em></li>
        ))}
      </ul>
    </>
  );
}

export function CreditsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="dialog glass credits" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label="Credits">
        <div className="ev-body">
          <small className="kicker">Malaysia 2050</small>
          <h2>Credits</h2>
          {CREDITS.map((c) => <p key={c}>{c}</p>)}
          <p>Map data: geoBoundaries and OpenStreetMap contributors (ODbL), AWS Terrain Tiles. Fonts: Outfit and Caveat (SIL Open Font License).</p>
          <button className="btn green wide" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
