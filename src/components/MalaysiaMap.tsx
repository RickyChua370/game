import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode } from 'react';
import mapData from '../data/mapPaths.json';
import { PARTIES, PPK } from '../data/parties';
import { STATE_LIST, STATES, type StateId } from '../data/states';
import { formatRM, stateStatus } from '../game/selectors';
import type { Action, GameState, MapView } from '../game/state';
import { CraneIcon, DomeIcon, DropIcon, LockIcon, MegaphoneIcon } from './Icons';

type Box = [number, number, number, number]; // x, y, w, h
const VIEWS: Record<MapView, Box> = {
  all: [0, 0, 1400, 600],
  peninsula: [10, 55, 480, 505],
  borneo: [500, 0, 900, 600],
};

const paths = mapData.states as Record<StateId, { d: string; cx: number; cy: number; bbox: number[] }>;
const towns = mapData.towns as unknown as Record<string, [number, number]>;

/** Keeps children at a constant on-screen size regardless of map zoom. */
function Marker({ at, scale, children, onClick, title, className }: {
  at: [number, number]; scale: number; children: ReactNode; onClick?: () => void; title?: string; className?: string;
}) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${1 / scale})`} onClick={onClick}
      className={className} style={{ cursor: onClick ? 'pointer' : undefined }}>
      {title && <title>{title}</title>}
      {children}
    </g>
  );
}

/** Animates the SVG viewBox between views. */
function useAnimatedBox(target: Box) {
  const [box, setBox] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 450);
      const e = 1 - Math.pow(1 - k, 3);
      const next = origin.map((v, i) => v + (target[i] - v) * e) as Box;
      from.current = next;
      setBox(next);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return box;
}

export function MalaysiaMap({ g, dispatch, towns: townNames }: {
  g: GameState; dispatch: Dispatch<Action>; towns: Record<string, string>;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const box = useAnimatedBox(VIEWS[g.view]);
  const [hover, setHover] = useState<StateId | null>(null);
  const party = PARTIES[g.partyId];

  useLayoutEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Screen pixels per map unit, so markers and labels keep a constant on-screen size.
  const scale = Math.min(size.w / box[2], size.h / box[3]);
  const px = (n: number) => n / scale;

  const fillFor = (id: StateId) => {
    const st = stateStatus(g, id);
    if (st.kind === 'governing') return party.color;
    if (st.kind === 'linked') return `url(#hatch-${party.id})`;
    if (st.kind === 'rival') return `url(#rival-${st.holder})`;
    return '#d9cfb8';
  };

  const home = paths[party.homeState];
  const homeTown = towns[party.homeTown];
  const secondTown = towns[party.secondTown];
  const raidEvent = 'ppk-fake-news';

  return (
    <div className="map-wrap" ref={wrap}>
      <svg className="map" viewBox={box.join(' ')} preserveAspectRatio="xMidYMid meet" role="img"
        aria-label="Map of Malaysia showing state control">
        <defs>
          {Object.values(PARTIES).map((p) => (
            <g key={p.id}>
              <pattern id={`hatch-${p.id}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill={p.color} opacity="0.35" />
                <rect width="3" height="8" fill={p.color} opacity="0.7" />
              </pattern>
              <pattern id={`rival-${p.id}`} width="8" height="8" patternUnits="userSpaceOnUse">
                <rect width="8" height="8" fill="#e4dcc6" />
                <rect width="8" height="8" fill={p.color} opacity="0.28" />
              </pattern>
            </g>
          ))}
        </defs>

        <text x={455} y={150} className="sea-label" fontSize={px(13)} textAnchor="middle">
          Laut China Selatan
        </text>
        <text x={455} y={150 + px(16)} className="sea-label sub" fontSize={px(10)} textAnchor="middle">
          South China Sea
        </text>

        {/* Raised "board game" shadow under the land */}
        <g transform={`translate(0 ${px(5)})`} className="land-shadow">
          {STATE_LIST.map((s) => <path key={s.id} d={paths[s.id].d} />)}
        </g>

        {STATE_LIST.map((s) => {
          const selected = g.selected === s.id;
          return (
            <path
              key={s.id}
              d={paths[s.id].d}
              fill={fillFor(s.id)}
              className={`state ${selected ? 'selected' : ''} ${hover === s.id ? 'hover' : ''}`}
              onClick={() => dispatch({ type: 'select', id: s.id })}
              onMouseEnter={() => setHover(s.id)}
              onMouseLeave={() => setHover(null)}
            >
              <title>{s.name}</title>
            </path>
          );
        })}
        {/* Draw the selected outline on top so neighbours don't cover it */}
        <path d={paths[g.selected].d} className="state-outline" pointerEvents="none" />

        {/* State labels */}
        {STATE_LIST.filter((s) => !s.marker).map((s) => {
          const [x, y] = s.labelAt ?? [paths[s.id].cx, paths[s.id].cy];
          const st = stateStatus(g, s.id);
          return (
            <Marker scale={scale} key={s.id} at={[x, y]}>
              <text className={`state-label ${st.kind}`} textAnchor="middle" y={4} pointerEvents="none">
                {s.name}
              </text>
              {st.kind === 'linked' && (
                <g transform="translate(-9 8)" pointerEvents="none">
                  <rect x={-3} y={-1} width={24} height={18} rx={5} fill="#1b2a4a" />
                  <LockIcon size={12} />
                  <text x={13} y={12} className="lock-lv">{st.unlockLevel}</text>
                </g>
              )}
            </Marker>
          );
        })}

        {/* Federal Territories */}
        {STATE_LIST.filter((s) => s.marker).map((s) => {
          const { cx, cy } = paths[s.id];
          const isPj = s.id === 'putrajaya';
          return (
            <Marker scale={scale} key={s.id} at={[cx, cy]} onClick={() => dispatch({ type: 'select', id: s.id })}
              title={`${s.name} (Federal Territory)`}>
              {isPj ? (
                <g className="pj-marker">
                  <circle r={15} className={`ft-dot ${g.selected === s.id ? 'selected' : ''}`} />
                  <g transform="translate(-10 -11)"><DomeIcon size={20} /></g>
                  <g transform="translate(6 3)"><rect x={-2} y={-2} width={14} height={14} rx={4} fill="#1b2a4a" />
                    <g transform="translate(1 1)"><LockIcon size={8} /></g></g>
                </g>
              ) : (
                <circle r={6} className={`ft-dot ${g.selected === s.id ? 'selected' : ''}`} />
              )}
              <text className="ft-label" x={isPj ? -18 : 10} y={isPj ? 5 : 4}
                textAnchor={isPj ? 'end' : 'start'}>{s.id === 'kuala-lumpur' ? 'KL' : s.name}</text>
            </Marker>
          );
        })}

        {/* Construction site */}
        {g.constructions.length > 0 && (
          <Marker scale={scale} at={[homeTown[0], homeTown[1]]} title="Construction in progress">
            <g transform="translate(-30 -12)" className="bob"><CraneIcon size={22} /></g>
          </Marker>
        )}

        {/* Disaster pin */}
        {g.inbox.includes('flash-flood') && (
          <Marker scale={scale} at={homeTown} onClick={() => dispatch({ type: 'openEvent', id: 'flash-flood' })}
            title={`Flash flood in ${townNames[party.homeTown]}`} className="pin">
            <circle r={18} className="pulse water" />
            <circle r={13} fill="#fff" stroke="#0b4f8a" strokeWidth={2.5} />
            <g transform="translate(-9 -9)"><DropIcon size={18} /></g>
          </Marker>
        )}

        {/* PPK raid pin */}
        {g.raidActive && (
          <Marker scale={scale} at={[secondTown[0] + px(16), secondTown[1] + px(22)]}
            onClick={() => dispatch({ type: 'openEvent', id: raidEvent })}
            title="PPK raid in progress" className="pin">
            <circle r={20} className="pulse raid" />
            <circle r={14} fill={PPK.color} stroke={PPK.accent} strokeWidth={3} />
            <g transform="translate(-9 -9)"><MegaphoneIcon size={18} /></g>
          </Marker>
        )}

        {/* Collect bubble (Clash of Clans style) */}
        <Marker scale={scale} at={STATES[party.homeState].labelAt ?? [home.cx, home.cy]}
          onClick={() => dispatch({ type: 'collect' })} title="Collect state revenue" className="collect">
          <g className={`bob ${g.uncollected >= g.collectCap ? 'full' : ''}`} transform="translate(0 -34)">
            <path d="M-34 -16h68a8 8 0 018 8v16a8 8 0 01-8 8H6l-6 8-6-8h-28a8 8 0 01-8-8v-16a8 8 0 018-8z"
              fill="#fff7d6" stroke="#a36b00" strokeWidth={2.5} />
            <circle cx={-22} cy={0} r={9} fill="#f7c948" stroke="#a36b00" strokeWidth={2} />
            <text x={-22} y={3.5} textAnchor="middle" className="coin-rm">RM</text>
            <text x={10} y={5} textAnchor="middle" className="collect-amt">
              {formatRM(g.uncollected).replace('RM ', '')}
            </text>
          </g>
        </Marker>
      </svg>

      <div className="map-views">
        {(['peninsula', 'all', 'borneo'] as MapView[]).map((v) => (
          <button key={v} className={g.view === v ? 'on' : ''} onClick={() => dispatch({ type: 'setView', view: v })}>
            {v === 'all' ? 'Malaysia' : v === 'peninsula' ? 'Semenanjung' : 'Borneo'}
          </button>
        ))}
      </div>

      <div className="map-legend">
        <span><i style={{ background: party.color }} /> You govern</span>
        <span><i className="hatch" style={{ background: `repeating-linear-gradient(45deg, ${party.color} 0 3px, ${party.color}66 3px 8px)` }} /> Your base (locked)</span>
        <span><i style={{ background: '#d8c9b5' }} /> Rival state</span>
        <span><i style={{ background: '#d9cfb8', borderRadius: '50%' }} /> Federal Territory</span>
      </div>

      <div className="map-credit">
        Map: geoBoundaries, © OpenStreetMap contributors (ODbL). Borneo moved closer, not to scale.
        {hover && <> · <b>{STATES[hover].name}</b></>}
      </div>
    </div>
  );
}
