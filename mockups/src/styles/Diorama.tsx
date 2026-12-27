import type { ReactNode } from 'react';
import { ACTIONS, EVENT, fmtMetric, METRICS, metricOk, OVERLAYS, PLAYER, PPK, PPK_HOTSPOTS, PROBLEMS, QUESTS, RAID, RESOURCES, SITES } from '../content';
import { isFuture, isUrbanRail, MAP, P, town } from '../geo';
import { Glyph, GlyphG } from '../../../src/render/Glyph';
import { House, landmark, rng, settlement, Tree, type Drawable, type Palette } from '../../../src/render/iso';
import './diorama.css';

const SY = 0.62; // vertical squash = viewing angle
const SLAB = 20; // thickness of the land block
const LIFT = 0.05; // map units per metre of elevation
const TERRACE_TOP = ['#a9cb7f', '#94bd6e', '#80ae63', '#6d9d58', '#5d8b4f'];

export const DIO_PAL: Palette = {
  wall: '#f7f1e6', roof: '#e2574c', roofNeutral: '#a7b0b5', glass: '#b9cdd8', metal: '#8b8f94',
  ground: '#bcd58e', outline: '#5a4a3a55', water: '#7fc4d4',
};

const S = (x: number, y: number, z = 0): [number, number] => [x, y * SY - z];
const liftAt = (elev: number) => {
  let lv = 0;
  for (const t of MAP.terraces) if (elev >= t.elev) lv = t.elev;
  return lv * LIFT;
};

/** Squashed map layer, optionally raised. */
const Flat = ({ children, z = 0, clip }: { children: ReactNode; z?: number; clip?: string }) => (
  <g transform={`translate(0 ${-z})`}><g transform={`scale(1 ${SY})`} clipPath={clip}>{children}</g></g>
);

function Palm({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - 5} stroke="#7a5a3a" strokeWidth={0.8} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx={x + Math.cos((a * Math.PI) / 180) * 2.2} cy={y - 5 + Math.sin((a * Math.PI) / 180) * 1.1} rx={2.4} ry={0.9}
          transform={`rotate(${a} ${x + Math.cos((a * Math.PI) / 180) * 2.2} ${y - 5 + Math.sin((a * Math.PI) / 180) * 1.1})`} fill="#5f9446" />
      ))}
    </g>
  );
}

export function DioramaScene({ compact = false }: { compact?: boolean }) {
  const r = rng(11);
  const items: Drawable[] = [];
  const treeColors = ['#5e9a52', '#4f8a48', '#6aa65a', '#457d43'];
  for (const [x, y, e] of MAP.trees) {
    const [sx, sy] = S(x, y, liftAt(e));
    items.push({ y: sy, el: <Tree key={`t${x}-${y}`} x={sx} y={sy} s={4.4 + r() * 2.2} color={treeColors[Math.floor(r() * 4)]} /> });
  }
  // Oil palm estates (Kuala Langat and Kuala Selangor)
  for (const [lon, lat] of [[101.40, 2.79], [101.33, 3.23], [101.22, 3.60]]) {
    const [cx, cy] = P(lon, lat);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
      const [sx, sy] = S(cx + j * 7 - i * 2, cy + i * 7);
      items.push({ y: sy, el: <Palm key={`p${lon}${i}${j}`} x={sx} y={sy} /> });
    }
  }
  for (const t of MAP.towns) {
    if (t.id === 'klia') continue;
    const [sx, sy] = S(t.x, t.y);
    const tier = t.id === 'kuala-lumpur' ? 0 : t.id === 'putrajaya' ? 2 : t.tier;
    items.push(...settlement(t.id, sx, sy, tier, DIO_PAL, 1.7, t.id !== 'kuala-lumpur' && t.id !== 'putrajaya'));
  }
  for (const s of SITES) {
    const [sx, sy] = S(...s.at);
    items.push({ y: sy + 2, el: <g key={s.id}>{landmark(s.kind, sx, sy, DIO_PAL, 1.5)}</g> });
  }
  items.sort((a, b) => a.y - b.y);

  const pj = town('putrajaya');
  const [pjx, pjy] = S(pj.x, pj.y);
  const rainAt = S(...P(101.47, 3.13));

  return (
    <svg className="scene" viewBox={compact ? '60 -40 880 680' : '20 -60 930 700'} preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id="dio-clip"><path d={MAP.selangor} /></clipPath>
        <linearGradient id="dio-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a5845c" /><stop offset="1" stopColor="#6f5538" />
        </linearGradient>
        <filter id="dio-blur"><feGaussianBlur stdDeviation="9" /></filter>
        <filter id="dio-soft"><feGaussianBlur stdDeviation="2" /></filter>
        <pattern id="dio-waves" width="46" height="18" patternUnits="userSpaceOnUse">
          <path d="M4 10q5-4 10 0t10 0" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect x="-200" y="-200" width="1400" height="1100" fill="url(#dio-waves)" />

      {/* Neighbouring states, misty and flat */}
      <g transform={`translate(0 ${SLAB * 0.5})`}><g transform={`scale(1 ${SY})`}>
        {Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} fill="#7d8f74" opacity={0.5} />)}
      </g></g>
      <Flat>{Object.entries(MAP.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}</Flat>
      {Object.entries(MAP.neighbourLabels).map(([n, [x, y]]) => { const [sx, sy] = S(x, y); return <text key={n} x={sx} y={sy} className="nb-label">{n}</text>; })}

      {/* The Selangor block */}
      <g filter="url(#dio-soft)" opacity={0.35}><g transform={`translate(10 ${SLAB + 16})`}><g transform={`scale(1 ${SY})`}><path d={MAP.selangor} fill="#2f5560" /></g></g></g>
      <g transform={`translate(0 ${SLAB})`}><g transform={`scale(1 ${SY})`}><path d={MAP.selangor} fill="#6f5538" /></g></g>
      {Array.from({ length: SLAB - 1 }, (_, i) => (
        <g key={i} transform={`translate(0 ${SLAB - 1 - i})`}><g transform={`scale(1 ${SY})`}><path d={MAP.selangor} fill={i > SLAB - 4 ? '#c8a878' : '#9a7a52'} /></g></g>
      ))}
      <Flat>
        <path d={MAP.selangor} fill="#bcd58e" />
        <g clipPath="url(#dio-clip)">
          <path d={MAP.lowland} fill="#d4dba0" fillRule="evenodd" />
          {MAP.districts.map((d) => <path key={d.id} d={d.d} className={`district ${d.id === 'petaling' ? 'sel' : ''}`} />)}
        </g>
        {MAP.rivers.map((rv) => <path key={rv.ref} d={rv.d} className="river" />)}
        {MAP.roads.map((rd) => <path key={rd.ref} d={rd.d} className="road" />)}
        {MAP.rail.filter((rl) => !isUrbanRail(rl.kind)).map((rl) => <path key={rl.ref} d={rl.d} className={isFuture(rl.ref) ? 'rail future' : 'rail'} />)}
      </Flat>

      {/* Terraced hills from real elevation */}
      {MAP.terraces.map((t, i) => (
        <g key={t.elev}>
          <Flat z={t.elev * LIFT - 3} clip="url(#dio-clip)"><path d={t.d} fill="#5f7d45" fillRule="evenodd" /></Flat>
          <Flat z={t.elev * LIFT} clip="url(#dio-clip)"><path d={t.d} fill={TERRACE_TOP[i]} fillRule="evenodd" /></Flat>
        </g>
      ))}

      {/* Buildings, trees, landmarks (painter's order) */}
      {items.map((it) => it.el)}
      <path d={`M${pjx - 3},${pjy - 9} a3,3 0 0 1 6,0z`} fill="#e8c35a" />

      {/* PPK influence as purple fog */}
      {PPK_HOTSPOTS.map((h) => {
        const [x, y] = S(...h.at);
        return (
          <g key={h.id}>
            <ellipse cx={x} cy={y - 6} rx={h.r * 0.9} ry={h.r * 0.45} fill="#7b3fa0" opacity={0.42} filter="url(#dio-blur)" />
            <g transform={`translate(${x} ${y - 30})`} className="ppk-pill">
              <rect x="-30" y="-10" width="60" height="20" rx="10" />
              <text y="4" textAnchor="middle">PPK {h.value}%</text>
            </g>
          </g>
        );
      })}

      {/* Issues as floating pins */}
      {PROBLEMS.map((p) => {
        const [x, y] = S(...p.at);
        return (
          <g key={p.id} transform={`translate(${x} ${y})`} className={`pin ${p.kind}`}>
            <line y1="0" y2="-26" />
            <circle cy="-34" r="10" />
            <g transform="translate(0 -34)"><GlyphG name={p.kind} size={12} stroke={2.4} /></g>
          </g>
        );
      })}

      {/* Construction timer */}
      {(() => {
        const s = SITES.find((x) => x.status === 'building')!;
        const [x, y] = S(...s.at);
        return (
          <g transform={`translate(${x + 4} ${y + 14})`} className="timer">
            <rect x="-28" y="-9" width="56" height="18" rx="9" />
            <rect x="-24" y="3" width="48" height="2.5" rx="1" fill="#0001" />
            <rect x="-24" y="3" width="8" height="2.5" rx="1" fill="#f0a020" />
            <text y="0" textAnchor="middle">3h 19m</text>
          </g>
        );
      })()}

      {/* Rain cloud over Shah Alam */}
      <g className="weather">
        <ellipse cx={rainAt[0]} cy={rainAt[1] + 2} rx="34" ry="9" fill="#2f5560" opacity="0.18" />
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1={rainAt[0] - 26 + i * 4} y1={rainAt[1] - 64} x2={rainAt[0] - 30 + i * 4} y2={rainAt[1] - 8 - (i % 3) * 6} className="rain" />
        ))}
        <g transform={`translate(${rainAt[0]} ${rainAt[1] - 74})`}>
          <ellipse cx="-16" cy="4" rx="18" ry="11" fill="#d7dde3" />
          <ellipse cx="10" cy="2" rx="22" ry="14" fill="#e6eaee" />
          <ellipse cx="-2" cy="-8" rx="16" ry="12" fill="#f3f5f7" />
          <ellipse cx="22" cy="6" rx="12" ry="8" fill="#d7dde3" />
        </g>
      </g>

      {/* Town names */}
      {MAP.towns.filter((t) => t.tier <= 2 && !['subang-jaya', 'puchong', 'cyberjaya'].includes(t.id)).map((t) => {
        const [x, y] = S(t.x, t.y);
        return <text key={t.id} x={x} y={y + 16} className={`town-label ${t.tier === 0 ? 'ft' : ''}`} textAnchor="middle">{t.name}</text>;
      })}

      {/* Collect revenue bubble */}
      {(() => {
        const t = town('shah-alam');
        const [x, y] = S(t.x, t.y);
        return (
          <g transform={`translate(${x + 70} ${y - 40})`} className="collect">
            <path d="M-36-13h72a6 6 0 016 6v14a6 6 0 01-6 6H5l-5 7-5-7h-31a6 6 0 01-6-6v-14a6 6 0 016-6z" />
            <circle cx="-24" cy="0" r="7" className="coin" />
            <text x="-24" y="3" textAnchor="middle" className="coin-t">RM</text>
            <text x="6" y="4.5" textAnchor="middle">+{RESOURCES.uncollected}m</text>
          </g>
        );
      })()}

      {/* A little growth preview: future housing ghosted */}
      {(() => {
        const [x, y] = S(...P(101.60, 3.33));
        return <g opacity="0.45"><House x={x} y={y} s={4} wall="#ffffff" roof="#ffffff" outline="#2f5560" /><House x={x + 6} y={y + 2} s={4} wall="#ffffff" roof="#ffffff" outline="#2f5560" /></g>;
      })()}
    </svg>
  );
}

export function Diorama() {
  return (
    <div className="screen s-dio">
      <DioramaScene />

      <header className="dio-top">
        <div className="dio-party glass">
          <span className="dio-logo">{PLAYER.short}<i>{PLAYER.hq}</i></span>
          <div><b>{PLAYER.party}</b><small>{PLAYER.role} of {PLAYER.state}</small></div>
        </div>
        <div className="dio-res">
          <Pill icon="coin" color="#e9a23b" value={`RM ${RESOURCES.treasury.value}m`} pct={RESOURCES.treasury.value / RESOURCES.treasury.cap} sub={`/${RESOURCES.treasury.cap}m`} />
          <Pill icon="star" color="#4aa3df" value={`${RESOURCES.capital.value}`} pct={RESOURCES.capital.value / RESOURCES.capital.cap} sub={`/${RESOURCES.capital.cap}`} />
          <Pill icon="hardhat" color="#5fae6b" value={`${RESOURCES.contractors.value} free`} pct={0.5} sub={`/${RESOURCES.contractors.cap}`} />
        </div>
        <div className="dio-date glass"><b>{PLAYER.date}</b><small>Election in {PLAYER.ge}</small></div>
      </header>

      <div className="dio-crumb glass"><span>Malaysia</span> › <b>Selangor</b> › <span>Petaling</span></div>

      <aside className="dio-left glass">
        <h3>Selangor today</h3>
        {METRICS.map((m) => {
          const pct = ((m.value - m.min) / (m.max - m.min)) * 100;
          return (
            <div key={m.id} className={`dm ${metricOk(m)}`}>
              <div><span>{m.label}</span><b>{fmtMetric(m)}</b></div>
              <i><b style={{ width: `${pct}%` }} /><em style={{ left: `${((m.danger - m.min) / (m.max - m.min)) * 100}%` }} /></i>
            </div>
          );
        })}
        <div className="dio-ppk">
          <div><Glyph name="megaphone" size={15} /> <b>{PPK.short}</b> influence <em>{PPK.total}%</em></div>
          <button>Raid: {RAID.title} · {RAID.timer}</button>
        </div>
        <div className="dio-quest">
          <small>{QUESTS[0].type}</small>
          <b>{QUESTS[0].title}</b>
          <i><b style={{ width: `${(QUESTS[0].progress / QUESTS[0].goal) * 100}%` }} /></i>
        </div>
      </aside>

      <aside className="dio-event glass">
        <div className="ev-art">
          <svg viewBox="0 0 300 92" preserveAspectRatio="xMidYMid slice">
            <rect width="300" height="92" fill="#cfe3ea" />
            <rect y="62" width="300" height="30" fill="#8fc1d6" />
            {[40, 90, 150, 210, 255].map((x, i) => <House key={x} x={x} y={70 + (i % 2) * 4} s={18} wall="#f7f1e6" roof={i % 2 ? '#e2574c' : '#a7b0b5'} outline="#5a4a3a55" />)}
            <rect y="70" width="300" height="22" fill="#7fb8cf" opacity="0.85" />
            {Array.from({ length: 30 }, (_, i) => <line key={i} x1={i * 11} y1={0} x2={i * 11 - 6} y2={40} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.2" />)}
          </svg>
          <span>{EVENT.kind}</span>
        </div>
        <h2>{EVENT.title}</h2>
        <p>{EVENT.body}</p>
        <div className="ev-choices">
          {EVENT.choices.map((c) => <button key={c.label}><span>{c.label}</span><em>{c.cost}</em></button>)}
        </div>
        <small className="ev-lesson">{EVENT.lesson}</small>
      </aside>

      <div className="dio-overlays glass">
        <Glyph name="layers" size={15} />
        <button className="on">Normal</button>
        {OVERLAYS.map((o) => <button key={o}>{o}</button>)}
      </div>

      <nav className="dio-dock">
        {ACTIONS.map((a) => (
          <button key={a.id} className={`glass ${a.locked ? 'locked' : ''}`}>
            <span className={`ic ${a.id}`}><Glyph name={a.id} size={22} stroke={1.8} /></span>
            <b>{a.label}</b>
            {a.locked ? <small><Glyph name="lock" size={9} /> Lv {a.locked}</small> : null}
            {a.badge ? <em>{a.badge}</em> : null}
          </button>
        ))}
      </nav>
      <span className="mock-tag" style={{ right: 14, bottom: 2, color: '#2f5560' }}>Mockup · illustrative data</span>
    </div>
  );
}

function Pill({ icon, color, value, sub, pct }: { icon: string; color: string; value: string; sub: string; pct: number }) {
  return (
    <div className="pill glass">
      <span className="pill-ic" style={{ background: color }}><Glyph name={icon} size={15} stroke={2} /></span>
      <div>
        <b>{value}</b><small>{sub}</small>
        <i><b style={{ width: `${pct * 100}%`, background: color }} /></i>
      </div>
    </div>
  );
}
