import { ACTIONS, EVENT, fmtMetric, LOCKED_METRICS, METRICS, metricOk, OVERLAYS, PLAYER, PPK, PPK_HOTSPOTS, PROBLEMS, QUESTS, RAID, RESOURCES, SITES } from '../content';
import { isFuture, isUrbanRail, MAP, P, viewBox } from '../geo';
import { Glyph, GlyphG } from '../../../src/render/Glyph';
import { rng } from '../../../src/render/iso';
import './planning.css';

/** A wobbly hand-drawn ring, like a planner circling something in pencil. */
function roughCircle(cx: number, cy: number, r: number, seed: number) {
  const rand = rng(seed);
  const pts: string[] = [];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.3;
    const rr = r * (0.92 + rand() * 0.16);
    pts.push(`${(cx + Math.cos(a) * rr * 1.15).toFixed(1)},${(cy + Math.sin(a) * rr * 0.85).toFixed(1)}`);
  }
  return 'M' + pts.join('L');
}

const NOTES: { at: [number, number]; to: [number, number]; text: string[]; color?: string }[] = [
  { at: P(101.555, 3.03), to: [262, 520], text: ['Sri Muda floods every', 'big storm. Pond = fix?'] },
  { at: P(101.515, 2.885), to: [415, 870], text: ['Clear the Jenjarom', 'dumpsite first'] },
  { at: P(101.55, 3.365), to: [470, 290], text: ['Pollution upstream =', 'water cuts downstream'] },
  { at: P(101.13, 3.53), to: [150, 400], text: ['Rice bowl of', 'Selangor'], color: '#5f7a3a' },
];

export function Planning() {
  return (
    <div className="screen s-plan">
      <svg className="paper-grain" width="100%" height="100%" aria-hidden>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0.09 0" /></filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>

      <header className="plan-top">
        <div className="plan-title">
          <h1>Rancangan Selangor 2050</h1>
          <div>{PLAYER.party} · {PLAYER.role} · Party HQ Level {PLAYER.hq}</div>
        </div>
        <dl className="ledger">
          <div><dt>Treasury</dt><dd>RM {RESOURCES.treasury.value}m <small>of {RESOURCES.treasury.cap}m</small></dd></div>
          <div><dt>Political Capital</dt><dd>{RESOURCES.capital.value} <small>of {RESOURCES.capital.cap}</small></dd></div>
          <div><dt>Contractors</dt><dd>{RESOURCES.contractors.value} <small>of {RESOURCES.contractors.cap} free</small></dd></div>
          <div className="collect"><dt>Ready to collect</dt><dd>+RM {RESOURCES.uncollected}m</dd></div>
        </dl>
        <div className="plan-date">
          <b>{PLAYER.date}</b>
          <span>General election in {PLAYER.ge}</span>
        </div>
      </header>

      <main className="plan-main">
        <aside className="plan-left">
          <section className="sheet">
            <h2>State of the State</h2>
            <table className="metrics">
              <tbody>
                {METRICS.map((m) => {
                  const pct = ((m.value - m.min) / (m.max - m.min)) * 100;
                  const dpct = ((m.danger - m.min) / (m.max - m.min)) * 100;
                  return (
                    <tr key={m.id} className={metricOk(m)}>
                      <td>{m.label}<small>{m.malay}</small></td>
                      <td>
                        <div className="tick"><i style={{ width: `${pct}%` }} /><b style={{ left: `${dpct}%` }} /></div>
                      </td>
                      <td>{fmtMetric(m)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="locked">{LOCKED_METRICS.map((l) => <span key={l.label}><Glyph name="lock" size={10} /> {l.label}, Lv {l.level}</span>)}</div>
          </section>

          <section className="sheet ppk">
            <div className="pin" />
            <h2>{PPK.short} activity <span>{PPK.total}%</span></h2>
            <p>{PPK.name} is working Klang and Kuala Langat. <b>{RAID.title}:</b> {RAID.detail}</p>
            <button>Respond within {RAID.timer}</button>
          </section>

          <section className="sheet">
            <h2>Missions</h2>
            <ul className="checklist">
              {QUESTS.map((q) => (
                <li key={q.title}>
                  <span className="box" />
                  <div>
                    <small>{q.type}</small>
                    <b>{q.title}</b>
                    <div className="dots">{Array.from({ length: Math.min(q.goal, 10) }, (_, i) => <i key={i} className={i < Math.round((q.progress / q.goal) * Math.min(q.goal, 10)) ? 'on' : ''} />)}<em>{q.progress}/{q.goal}</em></div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <section className="plan-map">
          <div className="plan-overlays">
            <span>Overlay</span>
            {OVERLAYS.map((o) => <button key={o} className={o === 'Flood risk' ? 'on' : ''}>{o}</button>)}
          </div>
          <PlanMap />
          <div className="titleblock">
            <div className="tb-row"><span>Sheet</span><b>01 / 09</b><span>Zoom</span><b>State</b></div>
            <div className="tb-name">Selangor Darul Ehsan</div>
            <div className="tb-row"><span>Overlay</span><b>Flood risk: land under 10 m</b></div>
            <div className="tb-row"><span>Drawn by</span><b>{PLAYER.party}</b><span>Scale</span><b>1 : 400 000</b></div>
          </div>
        </section>

        <aside className="plan-right">
          <section className="memo">
            <div className="stamp">Segera</div>
            <div className="memo-head">
              <div>MEMO</div>
              <dl>
                <dt>To</dt><dd>YAB {PLAYER.role}</dd>
                <dt>From</dt><dd>Shah Alam City Council</dd>
                <dt>Re</dt><dd>{EVENT.title}</dd>
              </dl>
            </div>
            <p>{EVENT.body}</p>
            <div className="memo-ask">Please decide on one of the following:</div>
            <ul className="memo-choices">
              {EVENT.choices.map((c) => (
                <li key={c.label}><span className="box" /><span>{c.label}</span><em>{c.cost}</em></li>
              ))}
            </ul>
            <div className="memo-note">{EVENT.lesson}</div>
          </section>

          <section className="sheet works">
            <h2>Works register</h2>
            <div className="work">
              <div><b>Flood Retention Pond</b><small>Taman Sri Muda · Concurrent List</small></div>
              <div className="work-bar"><i style={{ width: '17%' }} /></div>
              <div className="work-meta"><span>3h 19m left</span><button>Fast-track · 5 PC</button></div>
            </div>
            <div className="work idle"><div><b>Contractor 2 is free</b><small>Pick a site on the map</small></div></div>
          </section>
        </aside>
      </main>

      <footer className="plan-tools">
        {ACTIONS.map((a) => (
          <button key={a.id} className={a.locked ? 'locked' : ''}>
            <Glyph name={a.id} size={17} stroke={1.6} />
            <span><b>{a.label}</b><small>{a.locked ? `Level ${a.locked}` : a.en}</small></span>
            {a.badge ? <em>{a.badge}</em> : null}
          </button>
        ))}
      </footer>
      <span className="mock-tag" style={{ right: 12, bottom: 18, color: '#8a7a62' }}>Mockup · illustrative data</span>
    </div>
  );
}

function PlanMap() {
  const land = [...Object.values(MAP.neighbours), MAP.selangor];
  return (
    <svg className="map" viewBox={viewBox()} preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="plan-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#3d6f8e" strokeWidth="1.3" />
        </pattern>
        <clipPath id="plan-clip"><path d={MAP.selangor} /></clipPath>
        <marker id="plan-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10" fill="none" stroke="context-stroke" strokeWidth="1.6" />
        </marker>
      </defs>

      {/* Engraved coastline ripples */}
      {[40, 28, 16].map((w, i) => (
        <g key={w}>
          {land.map((d, j) => <path key={j} d={d} fill="none" stroke="#b9c9cb" strokeWidth={w} strokeLinejoin="round" opacity={0.55 - i * 0.1} />)}
          {land.map((d, j) => <path key={`b${j}`} d={d} fill="none" stroke="#e4e6dc" strokeWidth={w - 4} strokeLinejoin="round" />)}
        </g>
      ))}
      {Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}
      {Object.entries(MAP.neighbourLabels).map(([n, [x, y]]) => <text key={n} x={x} y={y} className="nb-label">{n}</text>)}
      <path d={MAP.selangor} className="land" />
      <g clipPath="url(#plan-clip)">
        <path d={MAP.lowland} fill="url(#plan-hatch)" fillRule="evenodd" opacity={0.42} />
        {MAP.contours.map((c) => <path key={c.elev} d={c.d} className={`contour ${c.elev % 500 === 0 ? 'major' : ''}`} />)}
        <path d={MAP.selangor} fill="none" stroke={PLAYER.color} strokeWidth={16} opacity={0.18} />
        {MAP.districts.map((d) => <path key={d.id} d={d.d} className="district" />)}
      </g>
      <path d={MAP.selangor} className="outline" />
      {MAP.rivers.map((r) => <path key={r.ref} d={r.d} className="river" />)}
      {MAP.roads.map((r) => <path key={r.ref} d={r.d} className="road-case" />)}
      {MAP.roads.map((r) => <path key={r.ref} d={r.d} className="road" />)}
      {MAP.rail.filter((r) => !isUrbanRail(r.kind)).map((r) => (
        <g key={r.ref} className={isFuture(r.ref) ? 'rail future' : 'rail'}>
          <path d={r.d} /><path d={r.d} className="ties" />
        </g>
      ))}

      {MAP.districts.map((d) => {
        const off: Record<string, [number, number]> = { petaling: [-30, -70], klang: [-75, -40], gombak: [10, -40], 'hulu-langat': [25, 30], sepang: [15, 20] };
        const [dx, dy] = off[d.id] ?? [0, 0];
        return <text key={d.id} x={d.cx + dx} y={d.cy + dy} className="d-label" textAnchor="middle">{d.name}</text>;
      })}
      {MAP.towns.filter((t) => t.tier > 0).map((t) => (
        <g key={t.id} transform={`translate(${t.x} ${t.y})`} className={`town t${t.tier}`}>
          <circle r={t.tier === 1 ? 4.5 : t.tier === 2 ? 3.5 : 2.5} />
          {t.tier <= 2 || ['kuala-selangor', 'sabak-bernam', 'kuala-kubu-bharu', 'banting', 'sekinchan'].includes(t.id)
            ? <text x="7" y="4">{t.name}</text> : null}
        </g>
      ))}
      <text x={MAP.towns.find((t) => t.id === 'kuala-lumpur')!.x + 8} y={MAP.towns.find((t) => t.id === 'kuala-lumpur')!.y - 6} className="ft">KUALA LUMPUR</text>

      {PPK_HOTSPOTS.slice(0, 2).map((h, i) => (
        <g key={h.id}>
          <path d={roughCircle(h.at[0], h.at[1], h.r * 0.7, i + 3)} className="ppk-ring" />
          <text x={h.at[0] - h.r * 0.9} y={h.at[1] + h.r * 0.75 + 16} className="note red">PPK {h.value}%</text>
        </g>
      ))}

      {SITES.map((s) => (
        <g key={s.id} transform={`translate(${s.at[0]} ${s.at[1]})`} className={`site ${s.status}`}>
          {s.status === 'building'
            ? <rect x="-12" y="-12" width="24" height="24" className="site-bg" />
            : <circle r="12" className="site-bg" />}
          <GlyphG name={s.kind} size={15} stroke={1.8} />
        </g>
      ))}
      {PROBLEMS.map((p) => (
        <g key={p.id} transform={`translate(${p.at[0] + 14} ${p.at[1] - 14})`} className="prob">
          <circle r="7" /><text y="3.5" textAnchor="middle">!</text>
        </g>
      ))}

      {NOTES.map((n, i) => (
        <g key={i} className="note-g" style={{ color: n.color ?? '#b04a2a' }}>
          <path d={`M${n.to[0] + 60},${n.to[1] + 4} Q${(n.to[0] + n.at[0]) / 2 + 20},${n.to[1] - 30} ${n.at[0] - 14},${n.at[1] - 6}`} markerEnd="url(#plan-arrow)" />
          {n.text.map((t, j) => <text key={j} x={n.to[0]} y={n.to[1] + j * 19} className="note">{t}</text>)}
        </g>
      ))}

      {/* North arrow and scale bar */}
      <g transform="translate(860 80)" className="north">
        <path d="M0-28L9 10L0 3L-9 10Z" /><text y="28" textAnchor="middle">U</text>
      </g>
      <g transform="translate(770 945)" className="scalebar">
        <rect width="36" height="5" /><rect x="36" width="36" height="5" className="w" /><rect x="72" width="36" height="5" />
        <text y="-5">0</text><text x="108" y="-5" textAnchor="end">20 km</text>
      </g>
    </svg>
  );
}
