import { memo, useMemo, type Dispatch, type ReactNode } from 'react';
import { BUILDINGS } from '../data/buildings';
import { PARTIES } from '../data/parties';
import { homeTown, secondTown } from '../game/selectors';
import { BUILDING_KIND, districtStats, townAt, type StateMap } from '../data/stateMaps';
import { tutorialTarget } from '../game/story';
import { COMPLAINTS, SPOT_COUNT, type ComplaintKind, type FixMethod } from '../data/level1';
import { complaintTitle } from '../game/level1';
import { formatMonths, formatRM, TOWN_NAMES } from '../game/selectors';
import type { Action, GameState } from '../game/state';
import { GlyphG } from '../render/Glyph';
import { Box, Crane, House, landmark, Palm, rng, settlement, Tree, type Drawable, type Palette } from '../render/iso';
import { PanZoom, useMarkerScale, type Focus } from './PanZoom';
import type { StateId } from '../data/states';

export const SY = 0.62; // vertical squash = viewing angle
const SLAB = 20; // thickness of the land block
const TERRACE_TOP = ['#a9cb7f', '#94bd6e', '#80ae63', '#6d9d58', '#5d8b4f', '#557f49', '#7f8f6a', '#b9c0ae'];
const TREE_COLORS = ['#5e9a52', '#4f8a48', '#6aa65a', '#457d43'];

const S = (x: number, y: number, z = 0): [number, number] => [x, y * SY - z];

export function palette(partyColor: string): Palette {
  return {
    wall: '#f7f1e6', roof: partyColor, roofNeutral: '#a7b0b5', glass: '#b9cdd8', metal: '#8b8f94',
    ground: '#bcd58e', outline: '#5a4a3a55', water: '#7fc4d4',
  };
}

/** Squashed flat map layer, optionally raised by z. */
const Flat = ({ children, z = 0, clip }: { children: ReactNode; z?: number; clip?: string }) => (
  <g transform={`translate(0 ${-z})`}><g transform={`scale(1 ${SY})`} clipPath={clip}>{children}</g></g>
);

/** Everything that does not change while playing: land, hills, roads, towns, trees. */
const StaticScene = memo(function StaticScene({ m, color }: { m: StateMap; color: string }) {
  const pal = palette(color);
  const liftAt = (elev: number) => {
    let lv = 0;
    for (const t of m.terraces) if (elev >= t.elev) lv = t.elev;
    return lv * m.lift;
  };
  const r = rng(11);
  const items: Drawable[] = [];
  for (const [x, y, e] of m.trees) {
    const [sx, sy] = S(x, y, liftAt(e));
    items.push({ y: sy, el: <Tree key={`t${x}-${y}`} x={sx} y={sy} s={4.2 + r() * 2.2} color={TREE_COLORS[Math.floor(r() * 4)]} /> });
  }
  for (const [cx, cy] of m.palms) {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
      const [sx, sy] = S(cx + j * 8 - i * 2.5 - 24, cy + i * 8 - 16);
      items.push({ y: sy, el: <Palm key={`p${cx}-${i}-${j}`} x={sx} y={sy} s={1.2} /> });
    }
  }
  for (const t of m.towns) {
    const [sx, sy] = S(t.x, t.y);
    const tier = t.tier === 0 ? (t.id === 'kuala-lumpur' ? 0 : 2) : t.tier;
    items.push(...settlement(t.id, sx, sy, tier, pal, 1.7, t.tier !== 0));
  }
  for (const s of m.sites) {
    const [sx, sy] = S(...s.at);
    items.push({ y: sy + 2, el: <g key={s.id}><title>{s.name}</title>{landmark(s.kind, sx, sy, pal, 1.5)}</g> });
  }
  items.sort((a, b) => a.y - b.y);

  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={`clip-${m.id}`}><path d={m.shape} /></clipPath>
        <filter id="dio-soft"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>

      {/* Neighbouring states, flat and misty */}
      <g transform={`translate(0 ${SLAB * 0.5})`}><g transform={`scale(1 ${SY})`}>
        {Object.entries(m.neighbours).map(([n, d]) => <path key={n} d={d} fill="#7d8f74" opacity={0.45} />)}
      </g></g>
      <Flat>{Object.entries(m.neighbours).map(([n, d]) => <path key={n} d={d} className="nb" />)}</Flat>
      {Object.entries(m.labels).map(([n, [x, y]]) => {
        const [sx, sy] = S(x, y);
        return <text key={n} x={sx} y={sy} className="nb-label">{n === 'Malacca' ? 'Melaka' : n}</text>;
      })}

      {/* The raised block of land */}
      <g filter="url(#dio-soft)" opacity={0.35}><g transform={`translate(10 ${SLAB + 16})`}><g transform={`scale(1 ${SY})`}><path d={m.shape} fill="#2f5560" /></g></g></g>
      {Array.from({ length: SLAB }, (_, i) => (
        <g key={i} transform={`translate(0 ${SLAB - i})`}><g transform={`scale(1 ${SY})`}><path d={m.shape} fill={i > SLAB - 4 ? '#c8a878' : i === 0 ? '#6f5538' : '#9a7a52'} /></g></g>
      ))}
      <Flat>
        <path d={m.shape} fill="#bcd58e" />
        <g clipPath={`url(#clip-${m.id})`}><path d={m.lowland} fill="#d4dba0" fillRule="evenodd" /></g>
      </Flat>
      <g className="terraces">
        {m.terraces.map((t, i) => (
          <g key={t.elev}>
            <Flat z={t.elev * m.lift - 3} clip={`url(#clip-${m.id})`}><path d={t.d} fill="#5f7d45" fillRule="evenodd" /></Flat>
            <Flat z={t.elev * m.lift} clip={`url(#clip-${m.id})`}><path d={t.d} fill={TERRACE_TOP[i]} fillRule="evenodd" /></Flat>
          </g>
        ))}
      </g>
      <Flat>
        {m.rivers.map((rv) => <path key={rv.ref} d={rv.d} className="river" />)}
        {m.roads.map((rd) => <path key={rd.ref} d={rd.d} className="road" />)}
        {m.rail.map((rl) => <path key={rl.ref} d={rl.d} className={/East Coast|ECRL/.test(rl.ref) ? 'rail future' : 'rail'} />)}
      </Flat>
      <g className="objects">{items.map((it) => it.el)}</g>
    </g>
  );
});

/** Town names sit above buildings and fog so they stay readable. */
function TownLabels({ m, focusTown }: { m: StateMap; focusTown?: string }) {
  const ms = useMarkerScale();
  return (
    <g pointerEvents="none">
      {m.towns.filter((t) => t.tier <= 2 || t.id === focusTown).map((t) => {
        const [x, y] = S(t.x, t.y);
        return (
          <g key={t.id} transform={`translate(${x} ${y}) scale(${ms})`}>
            <text y={14} className={`town-label ${t.tier === 0 ? 'ft' : ''} ${t.id === focusTown ? 'home' : ''}`} textAnchor="middle">{t.name}</text>
          </g>
        );
      })}
    </g>
  );
}

/** District fills for map overlays, plus click targets. */
function Districts({ g, m, dispatch }: { g: GameState; m: StateMap; dispatch: Dispatch<Action> }) {
  const party = PARTIES[g.partyId];
  const fill = (id: string) => {
    const st = districtStats(id, g.ppk);
    if (g.overlay === 'support') return { fill: party.color, opacity: ((st.support - 30) / 45) * 0.75 + 0.08 };
    if (g.overlay === 'ppk') return { fill: '#6b2f8f', opacity: Math.min(0.8, (st.ppk / 45) * 0.8) };
    return { fill: '#fff', opacity: 0 };
  };
  return (
    <Flat>
      <g clipPath={`url(#clip-${m.id})`}>
        {g.overlay === 'flood' && <path d={m.lowland} fill="#2a7cc0" fillOpacity={0.55} fillRule="evenodd" pointerEvents="none" />}
        {m.districts.map((d) => {
          const f = fill(d.id);
          return (
            <path key={d.id} d={d.d} fill={f.fill} fillOpacity={f.opacity}
              className={`district ${g.district === d.id ? 'sel' : ''} ${g.mode === 'campaign' ? 'quiet' : ''}`}
              onClick={g.mode === 'campaign' ? undefined : () => dispatch({ type: 'selectDistrict', id: d.id })}>
              <title>{d.name}</title>
            </path>
          );
        })}
      </g>
    </Flat>
  );
}

function Pin({ at, glyph, tone, onClick, label, ms = 1, caption }: {
  at: [number, number]; glyph: string; tone: string; onClick: () => void; label: string; ms?: number; caption?: string;
}) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${ms})`} className={`pin ${tone}`} onClick={onClick} role="button" aria-label={label}>
      {caption && (
        <g className="pin-caption" transform="translate(0 12)">
          <rect x={-caption.length * 3.4 - 8} y="-9" width={caption.length * 6.8 + 16} height="18" rx="9" />
          <text y="4" textAnchor="middle">{caption}</text>
        </g>
      )}
      <title>{label}</title>
      <line y1="0" y2="-32" />
      <circle cy="-46" r="20" className="pin-pulse" />
      <circle cy="-46" r="15" />
      <g transform="translate(0 -46)"><GlyphG name={glyph} size={17} stroke={2.4} /></g>
    </g>
  );
}

type Pt2 = [number, number];
/**
 * Hand-tuned marker offsets (screen units, after the squash) where the defaults collide:
 * raid is relative to the second town, gift and collect to the home town.
 * camera.at is in map units; k is the opening zoom.
 */
const LAYOUT: Partial<Record<StateId, { raid?: Pt2; gift?: Pt2; collect?: Pt2; camera?: { at: Pt2; k: number } }>> = {
  selangor: { raid: [28, -4], gift: [75, -95] },
  kelantan: { raid: [0, 0], gift: [70, 60], collect: [60, 100], camera: { at: [650, 330], k: 1.5 } },
  sarawak: { gift: [100, 15] },
  sabah: { gift: [80, -60] },
  johor: { gift: [70, -70], camera: { at: [400, 560], k: 1.1 } },
};

const TIMER_SPOTS: Pt2[] = [[0, 18], [80, 4], [-80, 4], [0, -34]];

/** Polygons of a path made only of M, L and Z commands. */
function polygons(d: string): Pt2[][] {
  return d.split(/[Zz]/).map((part) => [...part.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m): Pt2 => [+m[1], +m[2]])).filter((p) => p.length > 2);
}

function inside(polys: Pt2[][], x: number, y: number) {
  let hit = false;
  for (const poly of polys) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}

/** Screen pixels per map unit in the Level 1 view, on every screen size. */
export const L1_ZOOM = 1.8;

/**
 * Spots for complaints around the home town: on land, clear of town names, and far enough apart
 * that pins (about 90 × 85 px with their caption) never overlap at L1_ZOOM. Map units.
 * Kept within ±110 units sideways so they all fit on a 390 px phone.
 */
export function complaintSpots(m: StateMap, homeTown: string): Pt2[] {
  const [hx, hy] = townAt(m, homeTown);
  const polys = polygons(m.shape);
  const px = (dx: number, dy: number): Pt2 => [dx * L1_ZOOM, dy * SY * L1_ZOOM];
  const labels = m.towns.filter((t) => t.tier <= 2 || t.id === homeTown);
  const clearOfLabels = (x: number, y: number) => labels.every((t) => {
    // Pin body spans 62 px above the spot to 22 px below it; a label sits 4-24 px below its town.
    const [dx, dy] = px(x - t.x, y - t.y);
    const half = t.name.length * 4.6 + 50;
    return Math.abs(dx) > half || dy - 62 > 26 || dy + 22 < -16;
  });
  const cands: Pt2[] = [];
  for (let dy = -190; dy <= 190; dy += 19) {
    for (let dx = -110; dx <= 110; dx += 22) {
      const x = hx + dx, y = hy + dy;
      if (inside(polys, x, y) && clearOfLabels(x, y)) cands.push([x, y]);
    }
  }
  cands.sort((a, b) => Math.hypot(a[0] - hx, (a[1] - hy) * 0.7) - Math.hypot(b[0] - hx, (b[1] - hy) * 0.7));
  const apart = (a: Pt2, b: Pt2) => {
    const [dx, dy] = px(a[0] - b[0], a[1] - b[1]);
    return (dx / 100) ** 2 + (dy / 88) ** 2 >= 1;
  };
  const out: Pt2[] = [];
  for (const c of cands) if (out.every((o) => apart(o, c))) out.push(c);
  while (out.length < SPOT_COUNT) out.push(cands[out.length % Math.max(1, cands.length)] ?? [hx, hy - 60]);
  return out.slice(0, SPOT_COUNT);
}

const KIND_TONE: Record<ComplaintKind, string> = {
  pothole: 'temptation', drain: 'flood', rubbish: 'rubbish', tree: 'rubbish', aedes: 'temptation', lot: 'rubbish',
  water: 'outside', streetlight: 'outside', school: 'outside', burning: 'outside',
};
const JOB_GLYPH: Record<FixMethod, string> = { contractor: 'hardhat', council: 'council', gotong: 'people', agency: 'report', rep: 'megaphone' };

/** Level 1 markers: complaint pins, and the job under way at each one. */
function ComplaintMarkers({ g, spots, dispatch }: { g: GameState; spots: Pt2[]; dispatch: Dispatch<Action> }) {
  const ms = useMarkerScale();
  const pointAt = tutorialTarget(g).complaint ?? g.coach?.complaint;
  return (
    <g>
      {g.complaints.map((c) => {
        const spot = spots[c.spot % spots.length];
        const at = S(...spot);
        const def = COMPLAINTS[c.kind];
        if (!c.job) {
          return (
            <Pin key={c.id} at={at} ms={ms} glyph={def.glyph} tone={`${KIND_TONE[c.kind]} ${c.escalated ? 'worse' : ''} ${c.id === pointAt ? 'tut' : ''}`}
              label={`${complaintTitle(c)}. Tap to ${def.scope === 'outside' ? 'escalate' : 'fix'}.`} caption={def.short}
              onClick={() => dispatch({ type: 'openComplaint', id: c.id })} />
          );
        }
        const pct = 1 - c.job.left / c.job.total;
        const R = 13, C = 2 * Math.PI * R;
        return (
          <g key={c.id} transform={`translate(${at[0]} ${at[1]}) scale(${ms})`} className={`job ${c.job.method}`} pointerEvents="none">
            <title>{`${complaintTitle(c)}: being fixed`}</title>
            <line y1="0" y2="-22" />
            <circle cy="-36" r={R} className="job-bg" />
            <circle cy="-36" r={R} className="job-ring" strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90 0 -36)" />
            <g transform="translate(0 -36)"><GlyphG name={JOB_GLYPH[c.job.method]} size={14} stroke={2.2} /></g>
            <g className="pin-caption" transform="translate(0 12)">
              <rect x="-22" y="-9" width="44" height="18" rx="9" />
              <text y="4" textAnchor="middle">{formatMonths(c.job.left)}</text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

export function StateDiorama({ g, m, dispatch }: { g: GameState; m: StateMap; dispatch: Dispatch<Action> }) {
  const party = PARTIES[g.partyId];
  const scene = useMemo(() => <StaticScene m={m} color={party.color} />, [m, party.color]);
  const campaign = g.mode === 'campaign';
  const lay = LAYOUT[m.id] ?? {};
  const spots = useMemo(() => complaintSpots(m, homeTown(g)), [m, g.stateId]);
  // Level 1 opens close in on your home town; the state view opens on the whole state.
  const centre = useMemo((): Pt2 => {
    const pts = [townAt(m, homeTown(g)), ...spots];
    return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  }, [m, g.stateId, spots]);
  const focus: Focus | undefined = campaign
    ? { at: S(centre[0], centre[1] - 20), k: 2.4, z: L1_ZOOM }
    : lay.camera && { at: S(...lay.camera.at), k: lay.camera.k };
  const vb = `0 -40 ${m.width} ${m.height * SY + SLAB + 60}`;

  return (
    <PanZoom resetKey={`${m.id}-${g.mode}`} focus={focus}>
      <svg className="scene" viewBox={vb} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`3D map of ${m.id}`}>
        <defs>
          <filter id="dio-blur"><feGaussianBlur stdDeviation="10" /></filter>
        </defs>
        <g className={g.overlay !== 'normal' ? 'dim-terrain' : ''}>{scene}</g>
        <Districts g={g} m={m} dispatch={dispatch} />
        {campaign
          ? <>
              <TownLabels m={m} focusTown={homeTown(g)} />
              <ComplaintMarkers g={g} spots={spots} dispatch={dispatch} />
            </>
          : <PrototypeLayer g={g} m={m} dispatch={dispatch} />}
      </svg>
    </PanZoom>
  );
}

/** The old Level 3 screen: buildings, PPK fog, events and revenue. Replaced in Milestone 3. */
function PrototypeLayer({ g, m, dispatch }: { g: GameState; m: StateMap; dispatch: Dispatch<Action> }) {
  const ms = useMarkerScale();
  const party = PARTIES[g.partyId];
  const pal = useMemo(() => palette(party.color), [party.color]);
  const home = S(...townAt(m, homeTown(g)));
  const second = S(...townAt(m, secondTown(g)));
  const labelPts = useMemo(() => m.towns.filter((t) => t.tier <= 2).map((t): Pt2 => { const [x, y] = S(t.x, t.y); return [x, y + 12]; }), [m]);
  const lay = LAYOUT[m.id] ?? {};
  const off = (p: Pt2, d: Pt2): Pt2 => [p[0] + d[0], p[1] + d[1]];
  const raidAt = off(second, lay.raid ?? [0, 0]);
  const giftAt = lay.gift ? off(home, lay.gift) : off(second, [-34, 10]);
  const collectAt = off(home, lay.collect ?? [-90, -10]);
  // Map pills step aside for event pins.
  const pinTops: Pt2[] = [
    ...(g.inbox.includes('flash-flood') ? [home] : []),
    ...(g.inbox.includes('developer-gift') ? [giftAt] : []),
    ...(g.raidActive ? [raidAt] : []),
  ].map(([x, y]): Pt2 => [x, y - 46 * ms]);
  if (g.raidActive) pinTops.push([raidAt[0], raidAt[1] - 80 * ms]);
  pinTops.push([collectAt[0], collectAt[1] - 10]);

  // PPK fog over the three districts where it is strongest.
  const fog = useMemo(() => m.districts
    .map((d) => ({ d, ppk: districtStats(d.id, Math.round(g.ppk)).ppk }))
    .sort((a, b) => b.ppk - a.ppk).slice(0, 3), [m, g.ppk]);

  const placed = (p: { buildingId: string; slot: number }) => {
    const pt = m.slots[p.buildingId]?.[p.slot];
    return pt ? S(...pt) : null;
  };
  const selected = m.districts.find((d) => d.id === g.district);

  return (
    <g>
      {/* Player buildings, finished and under construction */}
      {g.built.map((p, i) => {
        const at = placed(p);
        const b = BUILDINGS.find((x) => x.id === p.buildingId)!;
        return at && <g key={`b${i}`} className="built" pointerEvents="none"><title>{b.name}</title>{landmark(BUILDING_KIND[p.buildingId], at[0], at[1], pal, 1.6)}</g>;
      })}
      {g.constructions.map((c, i) => {
        const at = placed(c);
        if (!at) return null;
        const pct = 1 - c.left / c.total;
        // Sit below the site, or beside or above it if a town name or pin is in the way.
        const spot = TIMER_SPOTS.map(([dx, dy]): Pt2 => [at[0] + dx * ms, at[1] + dy * ms]).find(([tx, ty]) =>
          !labelPts.some(([lx, ly]) => Math.abs(lx - tx) < 75 * ms && Math.abs(ly - ty) < 22 * ms)
          && !pinTops.some(([px, py]) => Math.abs(px - tx) < 56 * ms && Math.abs(py - ty) < 34 * ms)) ?? [at[0], at[1] + 18 * ms];
        return (
          <g key={`c${i}`} pointerEvents="none">
            {c.buildingId === 'flood'
              ? landmark('pond', at[0], at[1], pal, 1.6)
              : <g><Box x={at[0]} y={at[1]} w={9} d={7} h={4 + pct * 8} color="#e7d9bd" top="#d4c29c" outline={pal.outline} /><Crane x={at[0] + 8} y={at[1] + 2} h={18} color="#f0a020" /></g>}
            <g transform={`translate(${spot[0]} ${spot[1]}) scale(${ms})`} className="timer">
              <rect x="-34" y="-12" width="68" height="24" rx="12" />
              <rect x="-26" y="5" width="52" height="2.5" rx="1" fill="#0001" />
              <rect x="-26" y="5" width={52 * pct} height="2.5" rx="1" fill="#f0a020" />
              <text y="1.5" textAnchor="middle">{formatMonths(c.left)} left</text>
            </g>
          </g>
        );
      })}
      {/* Faint outlines show free plots for the next building */}
      {Object.entries(m.slots).flatMap(([bid, pts]) => pts.map((pt, i) => {
        const used = [...g.built, ...g.constructions].some((p) => p.buildingId === bid && p.slot === i);
        if (used) return null;
        const [x, y] = S(...pt);
        return <ellipse key={`${bid}${i}`} cx={x} cy={y} rx={7} ry={3.5} className="plot" pointerEvents="none" />;
      }))}

      {/* PPK influence as purple fog */}
      {fog.map(({ d, ppk }) => {
        const [x, y] = S(d.cx, d.cy);
        const underPin = pinTops.some(([px, py]) => Math.abs(x - px) < 90 * ms && Math.abs(y - 30 * ms - py) < 60 * ms);
        return (
          <g key={d.id} pointerEvents="none">
            <ellipse cx={x} cy={y - 6} rx={30 + ppk * 1.6} ry={15 + ppk * 0.8} fill="#7b3fa0" opacity={0.38} filter="url(#dio-blur)" />
            {!underPin && <g transform={`translate(${x} ${y - 30 * ms}) scale(${ms})`} className="ppk-pill">
              <rect x="-36" y="-12" width="72" height="24" rx="12" />
              <text y="4.5" textAnchor="middle">PPK {ppk}%</text>
            </g>}
          </g>
        );
      })}

      <TownLabels m={m} />

      {selected && (() => {
        const st = districtStats(selected.id, g.ppk);
        const [x, y] = S(selected.cx, selected.cy);
        return (
          <g transform={`translate(${x} ${y + 26}) scale(${ms})`} className="district-tag" pointerEvents="none">
            <rect x="-74" y="-16" width="148" height="34" rx="10" />
            <text y="-2" textAnchor="middle" className="dt-name">{selected.name}</text>
            <text y="12" textAnchor="middle">Support {st.support}% · PPK {st.ppk}%</text>
          </g>
        );
      })()}

      {/* Rain over the flood, and event pins */}
      {g.inbox.includes('flash-flood') && (
        <g className="weather" pointerEvents="none">
          {Array.from({ length: 14 }, (_, i) => (
            <line key={i} x1={home[0] - 26 + i * 4} y1={home[1] - 104} x2={home[0] - 30 + i * 4} y2={home[1] - 56 - (i % 3) * 6} className="rain" />
          ))}
          <g transform={`translate(${home[0]} ${home[1] - 112})`}>
            <ellipse cx="-16" cy="4" rx="18" ry="11" fill="#d7dde3" />
            <ellipse cx="10" cy="2" rx="22" ry="14" fill="#e6eaee" />
            <ellipse cx="-2" cy="-8" rx="16" ry="12" fill="#f3f5f7" />
            <ellipse cx="22" cy="6" rx="12" ry="8" fill="#d7dde3" />
          </g>
        </g>
      )}
      {g.inbox.includes('flash-flood') && (
        <Pin at={home} ms={ms} glyph="flood" tone="flood" label={`Flash flood in ${TOWN_NAMES[homeTown(g)]}`} onClick={() => dispatch({ type: 'openEvent', id: 'flash-flood' })} />
      )}
      {g.inbox.includes('developer-gift') && (
        <Pin at={giftAt} ms={ms} glyph="coin" tone="temptation" label="A generous developer" onClick={() => dispatch({ type: 'openEvent', id: 'developer-gift' })} />
      )}
      {g.raidActive && (
        <g>
          <ellipse cx={raidAt[0]} cy={raidAt[1] - 4} rx={44} ry={22} fill="#7b3fa0" opacity={0.55} filter="url(#dio-blur)" pointerEvents="none" />
          <Pin at={raidAt} ms={ms} glyph="megaphone" tone="raid" label="PPK raid in progress" onClick={() => dispatch({ type: 'openEvent', id: 'ppk-fake-news' })} />
          <g transform={`translate(${raidAt[0]} ${raidAt[1] - 80 * ms}) scale(${ms})`} className="raid-timer" pointerEvents="none">
            <rect x="-40" y="-12" width="80" height="24" rx="12" />
            <text y="4.5" textAnchor="middle">{formatMonths(g.raidLeft)} left</text>
          </g>
        </g>
      )}

      {/* Collect revenue bubble */}
      <g transform={`translate(${collectAt[0]} ${collectAt[1]}) scale(${ms})`} className={`collect ${g.uncollected >= g.collectCap ? 'full' : ''}`}
        onClick={() => dispatch({ type: 'collect' })}>
        <title>Collect state revenue</title>
        <path d="M-40-14h80a7 7 0 017 7v16a7 7 0 01-7 7H6l-6 8-6-8h-34a7 7 0 01-7-7v-16a7 7 0 017-7z" />
        <circle cx="-26" cy="1" r="8.5" className="coin" />
        <text x="-26" y="4" textAnchor="middle" className="coin-t">RM</text>
        <text x="8" y="6" textAnchor="middle">+{formatRM(g.uncollected).replace('RM ', '')}</text>
      </g>

      {/* A ghosted preview of the next free plot, so players see where growth goes */}
      {(() => {
        const next = Object.entries(m.slots).find(([bid]) => bid === 'housing');
        const pt = next?.[1].find((_, i) => ![...g.built, ...g.constructions].some((p) => p.buildingId === 'housing' && p.slot === i));
        if (!pt) return null;
        const [x, y] = S(...pt);
        return <g opacity="0.4" pointerEvents="none"><House x={x} y={y} s={5} wall="#fff" roof="#fff" outline="#2f5560" /><House x={x + 7} y={y + 2} s={5} wall="#fff" roof="#fff" outline="#2f5560" /></g>;
      })()}
    </g>
  );
}
