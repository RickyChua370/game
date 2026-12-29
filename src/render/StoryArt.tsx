// Story scenes as little dioramas: a room on an earth slab, like the state maps.
// All original SVG. People are simple rounded figures; no real person is drawn.
import { COMMUNITIES, type Gender } from '../data/communities';
import type { Speaker } from '../data/story';
import type { GameState } from '../game/state';

export interface Look {
  skin: string;
  hair: string;
  head: 'short' | 'long' | 'tudung' | 'songkok';
  gender: Gender;
  /** Grey hair and glasses. */
  old?: boolean;
  /** Flat mouth and lowered brows. */
  doubt?: boolean;
}

/** How a character looks, from the player's community and gender. */
export function lookFor(g: GameState, who: Speaker | 'gg' | 'player'): Look {
  const c = COMMUNITIES[g.community];
  if (who === 'gg') return { skin: c.skin, hair: '#cfc8bd', head: g.community === 'malay' ? 'songkok' : 'short', gender: 'm', old: true };
  if (who === 'dad') return { skin: c.skin, hair: '#8a8378', head: g.community === 'malay' ? 'songkok' : 'short', gender: 'm', old: true };
  if (who === 'rival') {
    const gender = g.rivalGender;
    return { skin: c.skin, hair: c.hair, head: headOf(g.community, gender), gender, doubt: true };
  }
  return { skin: c.skin, hair: c.hair, head: headOf(g.community, g.gender), gender: g.gender };
}

const headOf = (community: GameState['community'], gender: Gender): Look['head'] =>
  gender === 'f' ? (community === 'malay' ? 'tudung' : 'long') : 'short';

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`;
};

/** One person, drawn from the feet up (y = floor). */
export function Fig({ x, y, s = 1, look, shirt = '#3d6f8f', legs = '#33404c', arms = 'down', gown = false, cap = false }: {
  x: number; y: number; s?: number; look: Look; shirt?: string; legs?: string;
  arms?: 'down' | 'crossed' | 'wave' | 'hold'; gown?: boolean; cap?: boolean;
}) {
  const { skin, hair, head } = look;
  const hairC = look.old ? '#b9b2a6' : hair;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="1" cy="1.5" rx="15" ry="3.4" fill="#1c3f4a22" />
      {/* legs / gown */}
      {gown
        ? <path d="M-13 -52 L-17 0 L17 0 L13 -52 Z" fill={legs} />
        : <><path d="M-11 -46 L-12.5 0 L-3.5 0 L-1 -40 L1 -40 L3.5 0 L12.5 0 L11 -46 Z" fill={legs} />
          <path d="M1 -40 L3.5 0 L12.5 0 L11 -46 L4 -46 Z" fill="#0000001c" /></>}
      {/* torso with a shaded side */}
      <path d="M-17 -88 Q-18 -93 -10 -95 L10 -95 Q18 -93 17 -88 L14 -44 L-14 -44 Z" fill={shirt} />
      <path d="M3 -95 L10 -95 Q18 -93 17 -88 L14 -44 L3 -44 Z" fill="#00000014" />
      {gown && <path d="M-17 -88 L-19 -44 L19 -44 L17 -88 Q18 -93 10 -95 L-10 -95 Q-18 -93 -17 -88 Z" fill={legs} opacity="0.92" />}
      {/* arms */}
      {arms === 'down' && <><path d="M-17 -88 L-22 -50 L-16 -49 L-12 -80 Z" fill={shade(shirt, 0.92)} /><path d="M17 -88 L22 -50 L16 -49 L12 -80 Z" fill={shade(shirt, 0.85)} /></>}
      {arms === 'crossed' && <path d="M-17 -86 L-19 -66 L19 -64 L17 -86 L12 -72 L-12 -73 Z" fill={shade(shirt, 0.9)} stroke="#00000022" strokeWidth="1" />}
      {arms === 'wave' && <><path d="M-17 -88 L-22 -50 L-16 -49 L-12 -80 Z" fill={shade(shirt, 0.92)} /><path d="M15 -88 L38 -108 L42 -103 L19 -82 Z" fill={shade(shirt, 0.85)} /><circle cx="41" cy="-107" r="4" fill={skin} /></>}
      {arms === 'hold' && <><path d="M-17 -88 L-24 -62 L-18 -60 L-12 -80 Z" fill={shade(shirt, 0.92)} /><path d="M17 -88 L26 -64 L20 -61 L12 -80 Z" fill={shade(shirt, 0.85)} /></>}
      {/* neck + head */}
      <rect x="-4" y="-102" width="8" height="9" fill={shade(skin, 0.9)} />
      {head === 'tudung' && <path d="M-15 -105 C-16 -129 16 -129 15 -105 L19 -84 C8 -80 -8 -80 -19 -84 Z" fill={hairC} />}
      {head === 'long' && <path d="M-13 -108 C-14 -128 14 -128 13 -108 L15 -86 C8 -82 -8 -82 -15 -86 Z" fill={hairC} />}
      <ellipse cx="0" cy="-110" rx="10.5" ry="12" fill={skin} />
      <ellipse cx="4.5" cy="-108" rx="6" ry="9" fill="#00000010" />
      {head === 'short' && <path d="M-11.5 -112 C-11.5 -127 11.5 -127 11.5 -112 C6 -119 -6 -119 -11.5 -112 Z" fill={hairC} />}
      {head === 'long' && <path d="M-10.5 -113 C-9 -124 9 -124 10.5 -113 C5 -118 -5 -118 -10.5 -113 Z" fill={hairC} />}
      {head === 'songkok' && <path d="M-10.5 -114 L-10 -125 Q0 -128 10 -125 L10.5 -114 Q0 -116.5 -10.5 -114 Z" fill="#1f1a17" />}
      {cap && <><path d="M-10 -116 L-10 -123 L10 -123 L10 -116 Z" fill="#1c1c22" /><path d="M-19 -123.5 L0 -131 L19 -123.5 L0 -117 Z" fill="#1c1c22" /><path d="M14 -123 L16.5 -111" stroke="#e9b949" strokeWidth="1.6" /></>}
      {/* face */}
      <circle cx="-3.8" cy="-110" r="1.15" fill="#2a1d16" />
      <circle cx="3.8" cy="-110" r="1.15" fill="#2a1d16" />
      {look.old && <g fill="none" stroke="#3a2a22" strokeWidth="1"><circle cx="-3.8" cy="-110" r="3" /><circle cx="3.8" cy="-110" r="3" /><path d="M-0.8 -110 H0.8" /></g>}
      {look.doubt
        ? <><path d="M-6.5 -114.5 L-2 -113.2" stroke="#2a1d16" strokeWidth="1.2" strokeLinecap="round" /><path d="M6.5 -115 L2 -113.7" stroke="#2a1d16" strokeWidth="1.2" strokeLinecap="round" /><path d="M-3 -104 L3 -104.7" stroke="#2a1d16" strokeWidth="1.2" strokeLinecap="round" /></>
        : <path d="M-3 -104.5 Q0 -102.3 3 -104.5" stroke="#2a1d16" strokeWidth="1.2" fill="none" strokeLinecap="round" />}
    </g>
  );
}

/** Round portrait for speech bubbles. */
export function Portrait({ look, size = 44 }: { look: Look; size?: number }) {
  const bg = shade(look.skin, 1.35);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="portrait" aria-hidden>
      <clipPath id={`pc-${look.skin}-${look.head}-${look.gender}-${look.old ? 'o' : ''}${look.doubt ? 'd' : ''}`}><circle cx="32" cy="32" r="32" /></clipPath>
      <g clipPath={`url(#pc-${look.skin}-${look.head}-${look.gender}-${look.old ? 'o' : ''}${look.doubt ? 'd' : ''}`}>
        <rect width="64" height="64" fill={bg} />
        <g transform="translate(32 76) scale(1.28)">
          <path d="M-17 -24 Q-18 -29 -10 -31 L10 -31 Q18 -29 17 -24 L15 0 L-15 0 Z" fill={look.doubt ? '#3d5f8f' : look.old ? '#5f6a55' : '#7a5a8f'} />
          <rect x="-4" y="-38" width="8" height="9" fill={shade(look.skin, 0.9)} />
          {look.head === 'tudung' && <path d="M-15 -41 C-16 -65 16 -65 15 -41 L19 -20 C8 -16 -8 -16 -19 -20 Z" fill={look.old ? '#b9b2a6' : look.hair} />}
          {look.head === 'long' && <path d="M-13 -44 C-14 -64 14 -64 13 -44 L15 -22 C8 -18 -8 -18 -15 -22 Z" fill={look.old ? '#b9b2a6' : look.hair} />}
          <ellipse cx="0" cy="-46" rx="10.5" ry="12" fill={look.skin} />
          {look.head === 'short' && <path d="M-11.5 -48 C-11.5 -63 11.5 -63 11.5 -48 C6 -55 -6 -55 -11.5 -48 Z" fill={look.old ? '#b9b2a6' : look.hair} />}
          {look.head === 'long' && <path d="M-10.5 -49 C-9 -60 9 -60 10.5 -49 C5 -54 -5 -54 -10.5 -49 Z" fill={look.old ? '#b9b2a6' : look.hair} />}
          {look.head === 'songkok' && <path d="M-10.5 -50 L-10 -61 Q0 -64 10 -61 L10.5 -50 Q0 -52.5 -10.5 -50 Z" fill="#1f1a17" />}
          <circle cx="-3.8" cy="-46" r="1.15" fill="#2a1d16" />
          <circle cx="3.8" cy="-46" r="1.15" fill="#2a1d16" />
          {look.old && <g fill="none" stroke="#3a2a22" strokeWidth="1"><circle cx="-3.8" cy="-46" r="3" /><circle cx="3.8" cy="-46" r="3" /><path d="M-0.8 -46 H0.8" /></g>}
          {look.doubt
            ? <><path d="M-6.5 -50.5 L-2 -49.2" stroke="#2a1d16" strokeWidth="1.2" strokeLinecap="round" /><path d="M6.5 -51 L2 -49.7" stroke="#2a1d16" strokeWidth="1.2" strokeLinecap="round" /><path d="M-3 -40 L3 -40.7" stroke="#2a1d16" strokeWidth="1.2" strokeLinecap="round" /></>
            : <path d="M-3 -40.5 Q0 -38.3 3 -40.5" stroke="#2a1d16" strokeWidth="1.2" fill="none" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  );
}

/** A diorama room: floor slab with an earth edge, and a back wall. */
function Room({ x, y, w, d, floor, wall, wallSide }: { x: number; y: number; w: number; d: number; floor: string; wall: string; wallSide: string }) {
  const skew = d * 0.5;
  return (
    <g>
      {/* back wall */}
      <path d={`M${x - skew} ${y - 236} L${x + w - skew} ${y - 236} L${x + w} ${y - 236 + d * 0.0} L${x + w} ${y - d} L${x + w - skew} ${y - d - 0} L${x - skew} ${y - d} Z`} fill="none" />
      <path d={`M${x - skew} ${y - 240} L${x + w - skew} ${y - 240} L${x + w} ${y - 240 + 0} L${x + w} ${y - d} L${x} ${y - d} L${x - skew} ${y - d} Z`} fill="none" />
      <polygon points={`${x - skew},${y - 240} ${x + w - skew},${y - 240} ${x + w},${y - d} ${x},${y - d}`} fill={wall} />
      <polygon points={`${x + w - skew},${y - 240} ${x + w - skew + 26},${y - 226} ${x + w + 26},${y - d + 14} ${x + w},${y - d}`} fill={wallSide} />
      {/* floor */}
      <polygon points={`${x - skew},${y - d} ${x + w},${y - d} ${x + w + skew},${y} ${x},${y}`} fill={floor} />
      <polygon points={`${x - skew},${y - d} ${x + w},${y - d} ${x + w + skew},${y} ${x},${y}`} fill="none" stroke="#00000010" strokeWidth="1.5" />
      {/* earth slab edge, like the state maps */}
      <polygon points={`${x},${y} ${x + w + skew},${y} ${x + w + skew},${y + 16} ${x},${y + 16}`} fill="#9a7a52" />
      <polygon points={`${x},${y} ${x + w + skew},${y} ${x + w + skew},${y + 5} ${x},${y + 5}`} fill="#c8a878" />
      <polygon points={`${x + w + skew},${y} ${x + w + skew + 14},${y - 9} ${x + w + skew + 14},${y + 7} ${x + w + skew},${y + 16}`} fill="#7d6240" />
    </g>
  );
}

/** The framed photograph of the great-grandfather, faceless. */
function PhotoFrame({ x, y, s = 1, gg }: { x: number; y: number; s?: number; gg: Look }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect width="78" height="98" rx="3" fill="#e9dcc2" stroke="#a88d63" strokeWidth="5" />
      <rect x="9" y="9" width="60" height="80" fill="#cdb488" />
      <g transform="translate(39 92) scale(0.62)">
        <path d="M-11 -46 L-12 0 L12 0 L11 -46 Z" fill="#4a3a2a" />
        <path d="M-17 -88 Q-18 -92 -10 -94 L10 -94 Q18 -92 17 -88 L14 -44 L-14 -44 Z" fill="#4a3a2a" />
        <rect x="-4" y="-100" width="8" height="8" fill={gg.skin} />
        <ellipse cx="0" cy="-108" rx="10" ry="11.5" fill={gg.skin} />
        {gg.head === 'songkok'
          ? <path d="M-10.5 -112 L-10 -122 Q0 -125 10 -122 L10.5 -112 Q0 -114.5 -10.5 -112 Z" fill="#2c2218" />
          : <path d="M-11 -110 C-11 -124 11 -124 11 -110 C6 -117 -6 -117 -11 -110 Z" fill="#cfc8bd" />}
      </g>
    </g>
  );
}

/** The old reel-to-reel tape recorder. */
function Recorder({ x, y, s = 1, playing }: { x: number; y: number; s?: number; playing: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-160" y="-12" width="320" height="92" rx="12" fill="#7a6a58" />
      <rect x="-160" y="-12" width="320" height="22" rx="10" fill="#8d7c69" />
      <rect x="-160" y="60" width="320" height="20" rx="10" fill="#00000022" />
      <rect x="-40" y="42" width="80" height="24" rx="5" fill="#2b2a2a" />
      {[-22, 0, 22].map((x) => <circle key={x} cx={x} cy="54" r="5.5" fill="#c9b79b" />)}
      <path d="M-86 -44 L86 -44" stroke="#4b3a2c" strokeWidth="2.5" />
      {[-86, 86].map((cx) => (
        <g key={cx} transform={`translate(${cx} -44)`}>
          <g className={playing ? 'reel spin' : 'reel'}>
            <circle r="46" fill="#3b3330" />
            <circle r="31" fill="#5b4a3f" />
            <circle r="8.5" fill="#c9b79b" />
            {[0, 120, 240].map((a) => <path key={a} d="M0 -11 L-7.5 -27 L7.5 -27 Z" fill="#2b2523" transform={`rotate(${a})`} />)}
          </g>
        </g>
      ))}
      <rect x="118" y="30" width="30" height="10" rx="5" fill={playing ? '#d84a3a' : '#5b4a3f'} />
    </g>
  );
}

const GRASS = '#9ccb85';

function Graduation({ player, dad }: { player: Look; dad: Look }) {
  return (
    <>
      <rect width="640" height="320" fill="#bfe0ea" />
      <rect width="640" height="320" fill="url(#sg-sky)" />
      <circle cx="560" cy="52" r="26" fill="#f7dc7a" />
      {/* university hall behind the stage */}
      <g transform="translate(120 82)">
        <rect x="0" y="30" width="400" height="130" fill="#efe6d2" />
        <rect x="-10" y="18" width="420" height="16" fill="#d8c9a8" />
        <path d="M190 18 L200 -22 L210 18 Z" fill="#d8c9a8" />
        <circle cx="200" cy="-6" r="9" fill="#efe6d2" stroke="#c9b98f" strokeWidth="3" />
        {[30, 100, 170, 240, 310].map((x) => <rect key={x} x={x} y="44" width="26" height="116" fill="#e2d4b4" />)}
        <path d="M120 160 L120 100 Q160 78 200 100 L200 160 Z" fill="#c9b98f" />
      </g>
      {/* stage slab on grass */}
      <polygon points="40,242 600,242 640,300 0,300" fill={GRASS} />
      <polygon points="150,236 490,236 520,286 120,286" fill="#a9825c" />
      <polygon points="120,286 520,286 520,298 120,298" fill="#7d6240" />
      <polygon points="120,286 520,286 520,291 120,291" fill="#c8a878" />
      {/* confetti */}
      {Array.from({ length: 26 }, (_, i) => (
        <rect key={i} x={(i * 97) % 620 + 6} y={(i * 53) % 150 + 12} width="5" height="8" rx="1.5"
          fill={['#e2574c', '#e9a23b', '#3f9a5a', '#2a7cc0'][i % 4]} transform={`rotate(${(i * 37) % 80 - 40} ${(i * 97) % 620 + 8} ${(i * 53) % 150 + 16})`} />
      ))}
      <Fig x={300} y={284} s={1.06} look={dad} shirt="#5f6a55" legs="#3c4438" arms="wave" />
      <Fig x={392} y={288} s={1.12} look={player} legs="#1d1d26" gown cap arms="hold" />
    </>
  );
}

function Office({ rival, color, short }: { rival: Look; color: string; short: string }) {
  return (
    <>
      <rect width="640" height="320" fill="#d8cdbb" />
      <Room x={70} y={288} w={440} d={64} floor="#c2a074" wall="#efe6d2" wallSide="#d8c9a8" />
      {/* window with the town outside */}
      <g transform="translate(96 64)">
        <rect width="118" height="92" fill="#bfe0ea" stroke="#fff" strokeWidth="7" />
        <path d="M0 92 L0 62 L18 62 L18 46 L38 46 L38 70 L58 70 L58 40 L80 40 L80 66 L100 66 L100 92 Z" fill="#8fa8b5" />
        <line x1="59" y1="0" x2="59" y2="92" stroke="#fff" strokeWidth="6" />
      </g>
      {/* party flag */}
      <g transform="translate(268 42)">
        <rect width="150" height="86" rx="7" fill={color} />
        <rect width="150" height="86" rx="7" fill="none" stroke="#00000022" strokeWidth="2" />
        <text x="75" y="60" textAnchor="middle" fill="#fff" fontSize="52" fontWeight="700">{short}</text>
      </g>
      {/* notice board */}
      <g transform="translate(452 58)">
        <rect width="86" height="76" rx="4" fill="#b98d54" stroke="#8f6a3a" strokeWidth="4" />
        <rect x="9" y="9" width="24" height="20" fill="#f6ecd2" transform="rotate(-4 21 19)" />
        <rect x="42" y="12" width="22" height="18" fill="#f2c1c1" transform="rotate(3 53 21)" />
        <rect x="14" y="40" width="26" height="20" fill="#d2e4f2" transform="rotate(2 27 50)" />
        <rect x="48" y="42" width="22" height="18" fill="#fff" transform="rotate(-3 59 51)" />
      </g>
      {/* desk */}
      <g transform="translate(150 196)">
        <polygon points="0,0 190,0 204,22 -14,22" fill="#8a5f36" />
        <rect x="-8" y="22" width="14" height="52" fill="#6d4826" />
        <rect x="180" y="22" width="14" height="52" fill="#6d4826" />
        <rect x="36" y="-16" width="52" height="16" rx="2" fill="#f6f2e8" />
        <rect x="120" y="-30" width="26" height="30" rx="3" fill="#33404c" />
      </g>
      <Fig x={470} y={280} s={1.35} look={rival} shirt="#3d5f8f" arms="crossed" />
    </>
  );
}

function Home({ player, dad, gg, playing }: { player: Look; dad: Look; gg: Look; playing: boolean }) {
  return (
    <>
      <rect width="640" height="320" fill="#2b2a3a" />
      <ellipse cx="400" cy="150" rx="280" ry="180" fill="#f5c76b" opacity="0.15" />
      <Room x={60} y={292} w={460} d={66} floor="#6b4c33" wall="#3a3850" wallSide="#2e2c42" />
      {/* window: night */}
      <g transform="translate(100 52)">
        <rect width="104" height="86" fill="#1d2438" stroke="#4a4664" strokeWidth="7" />
        <circle cx="76" cy="24" r="10" fill="#e8e2c8" />
        {[8, 30, 52].map((x) => <circle key={x} cx={x} cy={18 + (x % 3) * 8} r="1.4" fill="#e8e2c8" opacity="0.8" />)}
        <line x1="52" y1="0" x2="52" y2="86" stroke="#4a4664" strokeWidth="5" />
      </g>
      {/* the photograph on the wall */}
      <PhotoFrame x={278} y={46} s={0.86} gg={gg} />
      {/* lamp */}
      <g transform="translate(552 128)">
        <ellipse cx="0" cy="18" rx="46" ry="42" fill="#f5c76b" opacity="0.22" />
        <path d="M-14 0 L14 0 L8 -18 L-8 -18 Z" fill="#e8b45a" />
        <rect x="-2.5" y="0" width="5" height="70" fill="#5a4632" />
        <ellipse cx="0" cy="72" rx="14" ry="4" fill="#4a3a2a" />
      </g>
      {/* sofa against the wall */}
      <g transform="translate(310 168)">
        <rect x="-110" y="-58" width="220" height="34" rx="12" fill="#8a5644" />
        <rect x="-116" y="-56" width="26" height="66" rx="10" fill="#7a4a3a" />
        <rect x="90" y="-56" width="26" height="66" rx="10" fill="#7a4a3a" />
        <rect x="-110" y="-30" width="220" height="40" rx="12" fill="#7a4a3a" />
        <rect x="-76" y="-52" width="52" height="34" rx="8" fill="#c9a25e" />
        <rect x="24" y="-52" width="52" height="34" rx="8" fill="#5f7a8c" />
      </g>
      {/* coffee table with the recorder */}
      <g transform="translate(310 258)">
        <polygon points="-130,-6 130,-6 142,10 -142,10" fill="#8a5f36" />
        <rect x="-120" y="10" width="12" height="28" fill="#6d4826" />
        <rect x="108" y="10" width="12" height="28" fill="#6d4826" />
      </g>
      <Recorder x={310} y={226} s={0.52} playing={playing} />
      <Fig x={128} y={286} s={1.12} look={player} shirt="#4f86a8" arms="down" />
      <Fig x={486} y={280} s={1.1} look={dad} shirt="#5f6a55" legs="#3c4438" arms="hold" />
    </>
  );
}

function TapeScene({ gg, playing }: { gg: Look; playing: boolean }) {
  return (
    <>
      <rect width="640" height="320" fill="#232230" />
      <ellipse cx="320" cy="150" rx="260" ry="160" fill="#f5c76b" opacity="0.14" />
      <polygon points="0,236 640,236 640,320 0,320" fill="#5a3d2b" />
      <polygon points="0,236 640,236 640,246 0,246" fill="#6d4c35" />
      <g transform="translate(110 110)">
        <PhotoFrame x={0} y={0} gg={gg} />
        <path d="M39 100 L32 124 M39 100 L46 124" stroke="#6d4c35" strokeWidth="3.5" />
      </g>
      <Recorder x={360} y={158} playing={playing} />
    </>
  );
}

const ART_LABEL: Record<string, string> = {
  graduation: 'Convocation day', office: 'The branch office', home: 'Home at night', tape: 'An old tape recorder',
};

export function StoryArt({ art, color = '#e2672e', short = 'J', player, dad, rival, gg, playing = false }: {
  art: string; color?: string; short?: string;
  player: Look; dad: Look; rival: Look; gg: Look; playing?: boolean;
}) {
  return (
    <svg viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" className={`story-svg ${art}`} role="img" aria-label={ART_LABEL[art] ?? art}>
      <defs>
        <linearGradient id="sg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {art === 'graduation' && <Graduation player={player} dad={dad} />}
      {art === 'office' && <Office rival={rival} color={color} short={short} />}
      {art === 'home' && <Home player={player} dad={dad} gg={gg} playing={playing} />}
      {art === 'tape' && <TapeScene gg={gg} playing={playing} />}
    </svg>
  );
}
