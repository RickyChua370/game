import { memo, useMemo, type Dispatch } from 'react';
import mapData from '../data/mapPaths.json';
import { PARTIES, type PartyId } from '../data/parties';
import { STATE_LIST, type StateId } from '../data/states';
import { stateStatus } from '../game/selectors';
import type { Action, GameState } from '../game/state';
import { GlyphG } from '../render/Glyph';
import { settlement, type Drawable } from '../render/iso';
import { PanZoom } from './PanZoom';
import { palette, SY } from './StateDiorama';

const SLAB = 12;
const RAISE = 7; // states you govern sit higher than the rest
const paths = mapData.states as Record<StateId, { d: string; cx: number; cy: number }>;
const towns = mapData.towns as unknown as Record<string, [number, number]>;

const S = (x: number, y: number, z = 0): [number, number] => [x, y * SY - z];

/** The extruded sides of every state: drawn once, never re-rendered. */
const Slab = memo(function Slab() {
  return (
    <g pointerEvents="none">
      <defs>
        <g id="all-land">{STATE_LIST.map((s) => <path key={s.id} d={paths[s.id].d} />)}</g>
        <filter id="c-soft"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <g filter="url(#c-soft)" opacity={0.3}><g transform={`translate(8 ${SLAB + 12})`}><g transform={`scale(1 ${SY})`}><use href="#all-land" fill="#2f5560" /></g></g></g>
      {Array.from({ length: SLAB }, (_, i) => (
        <g key={i} transform={`translate(0 ${SLAB - i})`}><g transform={`scale(1 ${SY})`}><use href="#all-land" fill={i > SLAB - 3 ? '#c8a878' : '#9a7a52'} /></g></g>
      ))}
    </g>
  );
});

const LABEL_AT: Partial<Record<StateId, [number, number]>> = {
  selangor: [180, 355], 'negeri-sembilan': [290, 420], melaka: [236, 488], penang: [72, 196], perlis: [80, 84], terengganu: [322, 240], sabah: [1180, 210], sarawak: [800, 440],
};

export function CountryDiorama({ g, dispatch }: { g: GameState; dispatch: Dispatch<Action> }) {
  const party = PARTIES[g.partyId];
  const statuses = useMemo(() => Object.fromEntries(STATE_LIST.map((s) => [s.id, stateStatus(g, s.id)])), [g.partyId, g.hqLevel]);
  const lift = (id: StateId) => (statuses[id].kind === 'governing' ? RAISE : 0);
  const top = (id: StateId) => {
    const st = statuses[id];
    if (st.kind === 'governing') return party.color;
    if (st.kind === 'linked') return `url(#c-hatch-${party.id})`;
    if (st.kind === 'rival') return `url(#c-rival-${st.holder})`;
    return '#e6dcc3';
  };

  const towns3d = useMemo(() => {
    const items: Drawable[] = [];
    // One small town per state capital, raised with its state.
    for (const s of STATE_LIST) {
      const at = towns[s.capital.toLowerCase().replace(/ /g, '-')];
      if (!at) continue;
      const [sx, sy] = S(at[0], at[1], lift(s.id));
      items.push(...settlement(s.id, sx, sy, 3, palette(party.color), 1.1, statuses[s.id].kind === 'governing'));
    }
    return items.sort((a, b) => a.y - b.y).map((i) => i.el);
  }, [party.color, statuses]);

  const vb = `-20 -40 ${mapData.width + 40} ${mapData.height * SY + 90}`;

  return (
    <PanZoom resetKey="country">
      <svg className="scene country" viewBox={vb} preserveAspectRatio="xMidYMid meet" role="img" aria-label="3D map of Malaysia">
        <defs>
          {(Object.keys(PARTIES) as PartyId[]).map((id) => (
            <g key={id}>
              <pattern id={`c-hatch-${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="7" height="7" fill={PARTIES[id].color} opacity="0.45" />
                <rect width="3" height="7" fill={PARTIES[id].color} opacity="0.85" />
              </pattern>
              <pattern id={`c-rival-${id}`} width="7" height="7" patternUnits="userSpaceOnUse">
                <rect width="7" height="7" fill="#bcd58e" />
                <rect width="7" height="7" fill={PARTIES[id].color} opacity="0.28" />
              </pattern>
            </g>
          ))}
        </defs>
        <Slab />

        {STATE_LIST.map((s) => {
          const z = lift(s.id);
          return (
            <g key={s.id} transform={`translate(0 ${-z})`}>
              {z > 0 && Array.from({ length: z }, (_, i) => (
                <g key={i} transform={`translate(0 ${z - i})`}><g transform={`scale(1 ${SY})`}><path d={paths[s.id].d} fill={party.colorDark} pointerEvents="none" /></g></g>
              ))}
              <g transform={`scale(1 ${SY})`}>
                <path d={paths[s.id].d} fill={top(s.id)} className={`c-state ${g.selected === s.id ? 'sel' : ''}`}
                  onClick={() => dispatch({ type: 'select', id: s.id })}>
                  <title>{s.name}</title>
                </path>
              </g>
            </g>
          );
        })}
        <g pointerEvents="none">{towns3d}</g>

        {STATE_LIST.filter((s) => !s.marker).map((s) => {
          const [x, y] = LABEL_AT[s.id] ?? [paths[s.id].cx, paths[s.id].cy];
          const st = statuses[s.id];
          const [sx, sy] = S(x, y, lift(s.id));
          return (
            <g key={s.id} transform={`translate(${sx} ${sy})`} pointerEvents="none">
              <text className={`c-label ${st.kind}`} textAnchor="middle" y={-14}>{s.name}</text>
              {st.kind === 'linked' && (
                <g transform="translate(0 -2)" className="c-lock">
                  <rect x="-25" y="-1" width="50" height="21" rx="10.5" />
                  <g transform="translate(-10 9.5)"><GlyphG name="lock" size={12} stroke={2.4} /></g>
                  <text x="7" y="14" textAnchor="middle">Lv {st.unlockLevel}</text>
                </g>
              )}
            </g>
          );
        })}

        {STATE_LIST.filter((s) => s.marker).map((s) => {
          const [x, y] = S(paths[s.id].cx, paths[s.id].cy);
          const pj = s.id === 'putrajaya';
          return (
            <g key={s.id} transform={`translate(${x + (pj ? 14 : 0)} ${y + (pj ? 8 : 0)})`} className={`c-ft ${g.selected === s.id ? 'sel' : ''}`}
              onClick={() => dispatch({ type: 'select', id: s.id })}>
              <title>{s.name} (Federal Territory)</title>
              <circle r={pj ? 9 : 6} />
              {pj && <path d="M-4.5,-1 a4.5,4.5 0 0 1 9,0z" fill="#e8c35a" stroke="#5c4a1e" strokeWidth="0.6" />}
              <text x={pj ? -13 : -9} y="4" textAnchor="end" className="c-ft-label">{s.id === 'kuala-lumpur' ? 'KL' : s.name}</text>
            </g>
          );
        })}
      </svg>
    </PanZoom>
  );
}
