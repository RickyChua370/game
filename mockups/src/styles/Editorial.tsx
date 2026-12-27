import { ACTIONS, DISTRICT_STATS, EVENT, FEED, fmtMetric, LOCKED_METRICS, METRICS, metricOk, OVERLAYS, PLAYER, PPK, PROBLEMS, QUESTS, RESOURCES, SITES } from '../content';
import { isFuture, isUrbanRail, MAP, viewBox } from '../geo';
import { Glyph, GlyphG } from '../../../src/render/Glyph';
import './editorial.css';

const supportFill = (v: number) => `color-mix(in srgb, #C8102E ${Math.round(((v - 30) / 40) * 100)}%, #EFE9DC)`;

export function Editorial() {
  return (
    <div className="screen s-ed">
      <header className="ed-mast">
        <div className="ed-dateline">
          <span>{PLAYER.date}</span>
          <span>Edisi Negeri Selangor · Zoom: State</span>
          <span>{PLAYER.party} · {PLAYER.role} · HQ Level {PLAYER.hq}</span>
        </div>
        <h1>Warta Selangor</h1>
        <div className="ed-strip">
          <div><small>Treasury</small><b>RM {RESOURCES.treasury.value}m</b><span>of {RESOURCES.treasury.cap}m</span></div>
          <div><small>Political Capital</small><b>{RESOURCES.capital.value}</b><span>of {RESOURCES.capital.cap}</span></div>
          <div><small>Contractors</small><b>{RESOURCES.contractors.value}</b><span>of {RESOURCES.contractors.cap} free</span></div>
          <div className="collect"><small>Revenue ready</small><b>+RM {RESOURCES.uncollected}m</b><span>Collect</span></div>
          <div><small>General election</small><b>{PLAYER.ge}</b><span>away</span></div>
        </div>
      </header>

      <main className="ed-main">
        <aside className="ed-col">
          <h3 className="ed-section">The Numbers</h3>
          {METRICS.map((m) => {
            const up = m.trend.at(-1)! >= m.trend.at(-3)!;
            return (
              <div key={m.id} className={`num ${metricOk(m)}`}>
                <div className="num-val">{fmtMetric(m)}</div>
                <div className="num-text">
                  <b>{m.label}</b>
                  <span><Glyph name={up ? 'arrowUp' : 'arrowDown'} size={11} stroke={2.4} /> {up ? 'Up' : 'Down'} this month. Danger at {m.danger}{m.unit}: {m.dangerEvent.toLowerCase()}.</span>
                </div>
              </div>
            );
          })}
          <div className="ed-locked">Coming at higher levels: {LOCKED_METRICS.map((l) => `${l.label} (Lv ${l.level})`).join(', ')}.</div>

          <article className="opinion">
            <div className="op-kicker">Opinion · Letter to the editor</div>
            <h4>“Who really profits from these floods?”</h4>
            <p>The same people who promised you drains are now building ponds for their cronies. Ask yourself why the surau in Klang is next…</p>
            <div className="op-sign">Signed, a concerned citizen. Funded by {PPK.short}.</div>
            <div className="op-stamp">Disinformation</div>
            <div className="op-actions">
              <button>Fact-check · RM 3m</button>
              <button>Town hall · 6 PC</button>
            </div>
            <small className="op-meter">{PPK.name} influence: <b>{PPK.total}%</b></small>
          </article>
        </aside>

        <section className="ed-center">
          <div className="ed-kicker">Breaking · {EVENT.kind}</div>
          <h2>Flash floods return to Taman Sri Muda</h2>
          <p className="ed-standfirst">1,200 residents evacuated as drains fail again in Shah Alam, three years after the 2021 disaster. All eyes are on the Menteri Besar.</p>
          <figure className="ed-figure">
            <div className="ed-overlays">
              {OVERLAYS.map((o) => <button key={o} className={o === 'Support' ? 'on' : ''}>{o}</button>)}
            </div>
            <EdMap />
            <div className="ed-scale">
              <small>Support for {PLAYER.party}</small>
              <div className="ed-ramp"><span>30%</span><i /><span>70%</span></div>
              <ol className="ed-key">
                {PROBLEMS.map((p, i) => <li key={p.id}><b>{i + 1}</b>{p.label}<small>{p.detail}</small></li>)}
              </ol>
            </div>
            <figcaption>Figure 1. Your support by district. Red numbers mark open issues; black squares are state projects, outlined squares are federal. Dashed line: ECRL, under construction.</figcaption>
          </figure>
        </section>

        <aside className="ed-col right">
          <section className="decision">
            <div className="dec-kicker">Your move</div>
            <h3>How will the Menteri Besar respond?</h3>
            <ol>
              {EVENT.choices.map((c, i) => (
                <li key={c.label}><span className="dec-n">{String.fromCharCode(65 + i)}</span><span>{c.label}</span><em>{c.cost}</em></li>
              ))}
            </ol>
            <p className="dec-note"><b>Explainer.</b> {EVENT.lesson}</p>
          </section>

          <h3 className="ed-section">In Brief</h3>
          <ul className="brief">
            {FEED.slice(2, 5).map((f, i) => <li key={i}><time>{f.time}</time> {f.text}</li>)}
          </ul>

          <h3 className="ed-section">On the Agenda</h3>
          <ul className="agenda">
            {QUESTS.slice(0, 2).map((q) => (
              <li key={q.title}>
                <small>{q.type}</small>
                <b>{q.title}</b>
                <span className="ag-bar"><i style={{ width: `${(q.progress / q.goal) * 100}%` }} /></span>
                <em>{q.progress}/{q.goal}</em>
              </li>
            ))}
          </ul>
        </aside>
      </main>

      <footer className="ed-nav">
        {ACTIONS.map((a) => (
          <button key={a.id} className={a.locked ? 'locked' : ''}>
            {a.label}{a.locked ? <small> · Lv {a.locked}</small> : null}{a.badge ? <em>{a.badge}</em> : null}
          </button>
        ))}
      </footer>
      <span className="mock-tag" style={{ right: 14, bottom: 12, color: '#8c8478' }}>Mockup · illustrative data</span>
    </div>
  );
}

function EdMap() {
  return (
    <svg className="map" viewBox={viewBox({ x: 70, y: 30, w: 860, h: 930 })} preserveAspectRatio="xMidYMid meet">
      <defs><clipPath id="ed-clip"><path d={MAP.selangor} /></clipPath></defs>
      {Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}
      {Object.entries(MAP.neighbourLabels).map(([n, [x, y]]) => <text key={n} x={x} y={y} className="nb-label">{n.toUpperCase()}</text>)}
      <g clipPath="url(#ed-clip)">
        {MAP.districts.map((d) => <path key={d.id} d={d.d} fill={supportFill(DISTRICT_STATS[d.id].support)} className="district" />)}
      </g>
      <path d={MAP.selangor} className="outline" />
      {MAP.roads.map((r) => <path key={r.ref} d={r.d} className="road" />)}
      {MAP.rail.filter((r) => isFuture(r.ref)).map((r) => <path key={r.ref} d={r.d} className="rail future" />)}
      {MAP.rail.filter((r) => !isFuture(r.ref) && !isUrbanRail(r.kind)).map((r) => <path key={r.ref} d={r.d} className="rail" />)}
      {MAP.districts.map((d) => {
        const off: Record<string, [number, number]> = { petaling: [-25, -65], klang: [-80, -35], gombak: [5, -45], 'hulu-langat': [30, 40] };
        const [dx, dy] = off[d.id] ?? [0, 0];
        const s = DISTRICT_STATS[d.id].support;
        return (
          <g key={d.id} transform={`translate(${d.cx + dx} ${d.cy + dy})`} className={`d-label ${s >= 55 ? 'dark' : ''}`}>
            <text textAnchor="middle">{d.name}</text>
            <text y="30" textAnchor="middle" className="pct">{s}%</text>
          </g>
        );
      })}
      {MAP.towns.filter((t) => t.tier === 1).map((t) => (
        <g key={t.id} transform={`translate(${t.x} ${t.y})`} className="town"><circle r="3.5" /></g>
      ))}
      {SITES.filter((s) => s.status !== 'building').map((s) => (
        <g key={s.id} transform={`translate(${s.at[0]} ${s.at[1]})`} className={`site ${s.status}`}>
          <rect x="-10" y="-10" width="20" height="20" />
          <GlyphG name={s.kind} size={14} stroke={2} />
        </g>
      ))}
      {PROBLEMS.map((p, i) => (
        <g key={p.id} transform={`translate(${p.at[0] + (i === 0 ? 18 : 0)} ${p.at[1] - (i === 0 ? 16 : 0)})`} className="prob">
          <circle r="15" /><text y="5.5" textAnchor="middle">{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}
