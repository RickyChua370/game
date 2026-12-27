import { ACTIONS, EVENT, FEED, fmtMetric, LOCKED_METRICS, METRICS, metricOk, OVERLAYS, PLAYER, PPK, PPK_HOTSPOTS, PROBLEMS, QUESTS, RAID, RESOURCES, SITES } from '../content';
import { isFuture, isUrbanRail, MAP, P, town, viewBox } from '../geo';
import { Glyph, GlyphG } from '../../../src/render/Glyph';
import { landmark, rng, settlement, Tree, type Drawable, type Palette } from '../../../src/render/iso';
import { NusantaraDefs } from './Nusantara';
import './combined.css';

const PAL: Palette = {
  wall: '#fbf6ea', roof: '#d64533', roofNeutral: '#9aa5a8', glass: '#b9cdd8', metal: '#8b8f94',
  ground: '#f3ede1', outline: '#1f2a3699', water: '#9cc6d6',
};

function Spark({ values, ok }: { values: number[]; ok: string }) {
  const w = 64, h = 22;
  const lo = Math.min(...values), hi = Math.max(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - lo) / (hi - lo || 1)) * (h - 4) - 2}`);
  return <svg width={w} height={h} className={`spark ${ok}`}><polyline points={pts.join(' ')} /><circle cx={w} cy={pts.at(-1)!.split(',')[1]} r="2.4" /></svg>;
}

export function Combined() {
  return (
    <div className="screen s-co">
      <NusantaraDefs id="co" />
      <svg className="co-grain" width="100%" height="100%" aria-hidden>
        <filter id="co-grain-f"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0.07 0" /></filter>
        <rect width="100%" height="100%" filter="url(#co-grain-f)" />
      </svg>

      <header className="co-top">
        <div className="co-party">
          <span className="co-logo">{PLAYER.short}<i>{PLAYER.hq}</i></span>
          <div><b>{PLAYER.party}</b><small>{PLAYER.role} · {PLAYER.state}</small></div>
        </div>
        <div className="co-res">
          <Res ic="coin" label="Treasury" v={`RM ${RESOURCES.treasury.value}m`} sub={`/ ${RESOURCES.treasury.cap}m`} pct={RESOURCES.treasury.value / RESOURCES.treasury.cap} color="#c9a227" />
          <Res ic="star" label="Political Capital" v={`${RESOURCES.capital.value}`} sub={`/ ${RESOURCES.capital.cap}`} pct={RESOURCES.capital.value / RESOURCES.capital.cap} color="#3d6f8e" />
          <Res ic="hardhat" label="Contractors" v={`${RESOURCES.contractors.value}`} sub={`/ ${RESOURCES.contractors.cap} free`} pct={0.5} color="#6f8f3e" />
        </div>
        <div className="co-date"><b>{PLAYER.date}</b><small>General election in {PLAYER.ge}</small></div>
      </header>
      <svg className="co-band" width="100%" height="9" aria-hidden><rect width="100%" height="9" fill="url(#co-rebung)" /></svg>

      <main className="co-main">
        <aside className="co-col">
          <section className="co-card">
            <h3>Selangor at a glance</h3>
            {METRICS.map((m) => (
              <div key={m.id} className={`co-m ${metricOk(m)}`}>
                <div className="co-m-l"><span>{m.label}</span><small>Danger {m.higherIsBetter ? 'below' : 'above'} {m.danger}{m.unit}</small></div>
                <Spark values={m.trend} ok={metricOk(m)} />
                <b>{fmtMetric(m)}</b>
              </div>
            ))}
            <div className="co-locked">{LOCKED_METRICS.map((l) => <span key={l.label}><Glyph name="lock" size={10} /> {l.label} · Lv {l.level}</span>)}</div>
          </section>

          <section className="co-card ppk">
            <div className="co-ppk-head"><Glyph name="megaphone" size={16} /><b>{PPK.short}</b><span>{PPK.name}</span><em>{PPK.total}%</em></div>
            <div className="co-ppk-bar"><i style={{ width: `${PPK.total}%` }} /><b style={{ left: '50%' }} /></div>
            <button><span>Raid · {RAID.title}</span><em>{RAID.timer}</em></button>
          </section>

          <section className="co-card">
            <h3>Missions</h3>
            {QUESTS.map((q) => (
              <div key={q.title} className="co-q">
                <small>{q.type}</small>
                <div><b>{q.title}</b><em>{q.progress}/{q.goal}</em></div>
                <i><b style={{ width: `${(q.progress / q.goal) * 100}%` }} /></i>
              </div>
            ))}
          </section>
        </aside>

        <section className="co-map">
          <div className="co-crumb"><span>Malaysia</span> › <b>Selangor</b></div>
          <div className="co-overlays">
            <Glyph name="layers" size={14} />
            {OVERLAYS.map((o) => <button key={o} className={o === 'PPK influence' ? 'on' : ''}>{o}</button>)}
          </div>
          <CoMap />
          <div className="co-legend">
            <span><i className="l-ppk" /> PPK influence</span>
            <span><i className="l-low" /> Land under 10 m</span>
            <span><i className="l-ecrl" /> ECRL, under construction</span>
          </div>
        </section>

        <aside className="co-col right">
          <article className="co-event">
            <div className="co-ev-kicker"><Glyph name="flood" size={14} stroke={2} /> {EVENT.kind} · Shah Alam</div>
            <h2>{EVENT.title}</h2>
            <p>{EVENT.body}</p>
            <ol className="co-choices">
              {EVENT.choices.map((c, i) => (
                <li key={c.label}><span className="n">{String.fromCharCode(65 + i)}</span><span>{c.label}</span><em>{c.cost}</em></li>
              ))}
            </ol>
            <div className="co-dyk"><b>Tahukah anda?</b> {EVENT.lesson}</div>
          </article>

          <section className="co-card feed">
            <h3>Berita</h3>
            <ul>{FEED.slice(1, 5).map((f, i) => <li key={i} className={`t-${f.tone}`}><time>{f.time}</time>{f.text}</li>)}</ul>
          </section>
        </aside>
      </main>

      <footer className="co-dock">
        {ACTIONS.map((a) => (
          <button key={a.id} className={`${a.id} ${a.locked ? 'locked' : ''}`}>
            <span className="ic"><Glyph name={a.id} size={19} stroke={1.8} /></span>
            <span className="t"><b>{a.label}</b><small>{a.locked ? `Unlocks at Lv ${a.locked}` : a.en}</small></span>
            {a.badge ? <em>{a.badge}</em> : null}
          </button>
        ))}
      </footer>
      <span className="mock-tag" style={{ right: 12, bottom: 8, color: '#8a7a62' }}>Mockup · illustrative data</span>
    </div>
  );
}

function Res({ ic, label, v, sub, pct, color }: { ic: string; label: string; v: string; sub: string; pct: number; color: string }) {
  return (
    <div className="co-r">
      <span className="co-r-ic" style={{ background: color }}><Glyph name={ic} size={15} stroke={2} /></span>
      <div>
        <small>{label}</small>
        <div><b>{v}</b> <span>{sub}</span></div>
        <i><b style={{ width: `${pct * 100}%`, background: color }} /></i>
      </div>
    </div>
  );
}

function CoMap() {
  const land = [...Object.values(MAP.neighbours), MAP.selangor];
  const r = rng(5);
  const items: Drawable[] = [];
  MAP.trees.forEach(([x, y], i) => {
    if (i % 2) return;
    items.push({ y, el: <Tree key={`t${i}`} x={x} y={y} s={3.4 + r() * 1.4} color={['#7fae6e', '#6d9d5e', '#8ab877'][i % 3]} /> });
  });
  for (const t of MAP.towns) {
    if (t.id === 'klia') continue;
    const tier = t.id === 'kuala-lumpur' ? 0 : t.id === 'putrajaya' ? 3 : t.tier;
    items.push(...settlement(t.id, t.x, t.y, tier, PAL, 1.45, t.id !== 'kuala-lumpur' && t.id !== 'putrajaya'));
  }
  for (const s of SITES) items.push({ y: s.at[1] + 2, el: <g key={s.id}>{landmark(s.kind, s.at[0], s.at[1], PAL, 1.35)}</g> });
  items.sort((a, b) => a.y - b.y);
  const sa = town('shah-alam');
  const pond = SITES.find((s) => s.status === 'building')!;
  const note = P(101.02, 2.90);

  return (
    <svg className="map" viewBox={viewBox()} preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id="co-clip"><path d={MAP.selangor} /></clipPath>
        <pattern id="co-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#3d6f8e" strokeWidth="1.1" />
        </pattern>
        <filter id="co-blur"><feGaussianBlur stdDeviation="14" /></filter>
        <marker id="co-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10" fill="none" stroke="#3d6f8e" strokeWidth="1.6" />
        </marker>
      </defs>
      {[34, 22].map((w, i) => (
        <g key={w}>
          {land.map((d, j) => <path key={j} d={d} fill="none" stroke="#a9c3c6" strokeWidth={w} strokeLinejoin="round" opacity={0.5 - i * 0.1} />)}
          {land.map((d, j) => <path key={`b${j}`} d={d} fill="none" stroke="#dfe7e2" strokeWidth={w - 4} strokeLinejoin="round" />)}
        </g>
      ))}
      {Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}
      {Object.entries(MAP.neighbourLabels).map(([n, [x, y]]) => <text key={n} x={x} y={y} className="nb-label">{n}</text>)}
      <path d={MAP.selangor} className="land" />
      <g clipPath="url(#co-clip)">
        <path d={MAP.lowland} fill="url(#co-hatch)" fillRule="evenodd" opacity={0.22} />
        {MAP.contours.map((c) => <path key={c.elev} d={c.d} className="contour" />)}
        <path d={MAP.selangor} fill="none" stroke={PLAYER.color} strokeWidth={14} opacity={0.14} />
        {MAP.districts.map((d) => <path key={d.id} d={d.d} className="district" />)}
        {PPK_HOTSPOTS.map((h) => <ellipse key={h.id} cx={h.at[0]} cy={h.at[1]} rx={h.r} ry={h.r * 0.8} fill="#6b2f8f" opacity={0.28} filter="url(#co-blur)" />)}
      </g>
      <path d={MAP.selangor} className="outline" />
      {MAP.rivers.map((rv) => <path key={rv.ref} d={rv.d} className="river" />)}
      {MAP.roads.map((rd) => <path key={rd.ref} d={rd.d} className="road-case" />)}
      {MAP.roads.map((rd) => <path key={rd.ref} d={rd.d} className="road" />)}
      {MAP.rail.filter((rl) => !isUrbanRail(rl.kind)).map((rl) => <path key={rl.ref} d={rl.d} className={isFuture(rl.ref) ? 'rail future' : 'rail'} />)}

      {MAP.districts.map((d) => {
        const off: Record<string, [number, number]> = { petaling: [-20, -88], klang: [-95, -50], gombak: [20, -55], 'hulu-langat': [30, 45], sepang: [20, 25], 'kuala-langat': [-20, 40] };
        const [dx, dy] = off[d.id] ?? [0, 0];
        return <text key={d.id} x={d.cx + dx} y={d.cy + dy} className="d-label" textAnchor="middle">{d.name}</text>;
      })}

      {items.map((it) => it.el)}

      {MAP.towns.filter((t) => t.tier <= 2 && !['subang-jaya', 'puchong'].includes(t.id)).map((t) => (
        <text key={t.id} x={t.x} y={t.y + 20} className={`town-label ${t.tier === 0 ? 'ft' : ''}`} textAnchor="middle">{t.name}</text>
      ))}

      {PPK_HOTSPOTS.map((h) => (
        <g key={h.id} transform={`translate(${h.at[0]} ${h.at[1] + h.r * 0.55})`} className="ppk-pill">
          <rect x="-31" y="-10" width="62" height="20" rx="10" /><text y="4" textAnchor="middle">PPK {h.value}%</text>
        </g>
      ))}

      {PROBLEMS.map((p) => (
        <g key={p.id} transform={`translate(${p.at[0]} ${p.at[1]})`} className={`pin ${p.kind}`}>
          <line y1="0" y2="-24" /><circle cy="-33" r="11" />
          <g transform="translate(0 -33)"><GlyphG name={p.kind} size={13} stroke={2.4} /></g>
        </g>
      ))}

      <g transform={`translate(${pond.at[0] + 30} ${pond.at[1] + 22})`} className="timer">
        <rect x="-30" y="-10" width="60" height="20" rx="10" />
        <rect x="-24" y="4" width="48" height="2.5" rx="1" fill="#0001" /><rect x="-24" y="4" width="8" height="2.5" rx="1" fill="#c46a3a" />
        <text y="1" textAnchor="middle">3h 19m</text>
      </g>

      <g transform={`translate(${sa.x - 70} ${sa.y - 60})`} className="collect">
        <path d="M-38-14h76a6 6 0 016 6v16a6 6 0 01-6 6H5l-5 7-5-7h-33a6 6 0 01-6-6v-16a6 6 0 016-6z" />
        <circle cx="-25" cy="0" r="8" className="coin" /><text x="-25" y="3" textAnchor="middle" className="coin-t">RM</text>
        <text x="7" y="5" textAnchor="middle">+{RESOURCES.uncollected}m</text>
      </g>

      <g className="note-g">
        <path d={`M${note[0] + 90},${note[1] - 10} Q${note[0] + 150},${note[1] - 50} ${pond.at[0] - 18},${pond.at[1] + 2}`} markerEnd="url(#co-arrow)" />
        <text x={note[0] - 40} y={note[1]} className="note">Chapter 3: one more</text>
        <text x={note[0] - 40} y={note[1] + 20} className="note">flood pond to go!</text>
      </g>
    </svg>
  );
}
