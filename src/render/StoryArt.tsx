// Original illustrations for the story. Figures are simple shapes with no likeness of any real person.
import type { Art, Speaker } from '../data/story';

type Head = 'tudung' | 'songkok' | 'short' | 'bun' | 'cap' | 'none';

/** A standing figure, feet at (x, y). `s` scales it; 1 is about 120 units tall. */
function Person({ x, y, s = 1, skin = '#c98e62', shirt = '#3d6f8f', legs = '#2f3b45', head = 'short', hair = '#231c18', arms = 'down', face = true, mood = 'smile' }: {
  x: number; y: number; s?: number; skin?: string; shirt?: string; legs?: string; head?: Head; hair?: string;
  arms?: 'down' | 'crossed' | 'out'; face?: boolean; mood?: 'smile' | 'doubt';
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-11 -46 L-12 0 L-3 0 L-1 -40 L1 -40 L3 0 L12 0 L11 -46 Z" fill={legs} />
      <path d="M-17 -88 Q-18 -92 -10 -94 L10 -94 Q18 -92 17 -88 L14 -44 L-14 -44 Z" fill={shirt} />
      {arms === 'down' && <><path d="M-17 -88 L-22 -50 L-16 -49 L-12 -80 Z" fill={shirt} /><path d="M17 -88 L22 -50 L16 -49 L12 -80 Z" fill={shirt} /></>}
      {arms === 'crossed' && <path d="M-17 -86 L-19 -66 L19 -64 L17 -86 L12 -72 L-12 -73 Z" fill={shirt} stroke="#0002" strokeWidth="1" />}
      {arms === 'out' && <><path d="M-17 -88 L-22 -50 L-16 -49 L-12 -80 Z" fill={shirt} /><path d="M15 -88 L42 -78 L40 -72 L14 -78 Z" fill={shirt} /><circle cx="43" cy="-75" r="3.5" fill={skin} /></>}
      <rect x="-4" y="-100" width="8" height="8" fill={skin} />
      {head === 'tudung' && <path d="M-15 -104 C-16 -128 16 -128 15 -104 L18 -86 C8 -82 -8 -82 -18 -86 Z" fill={hair} />}
      {head === 'bun' && <><ellipse cx="0" cy="-112" rx="13" ry="13" fill={hair} /><circle cx="0" cy="-127" r="6" fill={hair} /></>}
      <ellipse cx="0" cy="-110" rx="10" ry="11.5" fill={skin} />
      {head === 'short' && <path d="M-11 -112 C-11 -126 11 -126 11 -112 C6 -118 -6 -118 -11 -112 Z" fill={hair} />}
      {head === 'bun' && <path d="M-10.5 -112 C-9 -123 9 -123 10.5 -112 C5 -117 -5 -117 -10.5 -112 Z" fill={hair} />}
      {head === 'songkok' && <path d="M-10.5 -114 L-10 -124 Q0 -127 10 -124 L10.5 -114 Q0 -116 -10.5 -114 Z" fill={hair} />}
      {head === 'cap' && <><path d="M-10 -116 L-10 -122 L10 -122 L10 -116 Z" fill="#1c1c22" /><path d="M-18 -123 L0 -130 L18 -123 L0 -117 Z" fill="#1c1c22" /><path d="M14 -123 L16 -112" stroke="#e9b949" strokeWidth="1.5" /></>}
      {face && <><circle cx="-3.6" cy="-110" r="1.1" fill="#2a1d16" /><circle cx="3.6" cy="-110" r="1.1" fill="#2a1d16" />{mood === 'smile'
        ? <path d="M-3 -104.5 Q0 -102.5 3 -104.5" stroke="#2a1d16" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        : <><path d="M-6 -114 L-2 -113" stroke="#2a1d16" strokeWidth="1.1" strokeLinecap="round" /><path d="M6 -114.5 L2 -113.5" stroke="#2a1d16" strokeWidth="1.1" strokeLinecap="round" /><path d="M-3 -104 L3 -104.6" stroke="#2a1d16" strokeWidth="1.1" strokeLinecap="round" /></>}</>}
    </g>
  );
}

/** Round portrait for speech bubbles. */
export function Portrait({ who, size = 44 }: { who: Speaker | 'harun'; size?: number }) {
  const p = {
    maksom: { bg: '#f3dcc0', skin: '#c08a60', top: '#7a4f8a' },
    aina: { bg: '#d3e9f6', skin: '#d6a37a', top: '#2f8f83' },
    zul: { bg: '#e8ded0', skin: '#b17652', top: '#3d5f8f' },
    senang: { bg: '#f2e4ad', skin: '#c48a5e', top: '#b2482f' },
    harun: { bg: '#d8c3a0', skin: '#8c6c4c', top: '#4a3a2a' },
  }[who];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="portrait" aria-hidden>
      <clipPath id={`pc-${who}`}><circle cx="32" cy="32" r="32" /></clipPath>
      <g clipPath={`url(#pc-${who})`}>
        <rect width="64" height="64" fill={p.bg} />
        {who === 'maksom' && <path d="M17 30 C16 10 48 10 47 30 L50 52 C40 58 24 58 14 52 Z" fill={p.top} />}
        {who === 'aina' && <><circle cx="32" cy="27" r="13.5" fill="#2b211d" /><circle cx="32" cy="11" r="6" fill="#2b211d" /></>}
        <path d="M8 66 C10 50 21 45 32 45 C43 45 54 50 56 66 Z" fill={who === 'maksom' ? '#9b6aa8' : p.top} />
        {who === 'senang' && <path d="M24 46 L32 56 L40 46" fill="none" stroke="#f2c14e" strokeWidth="2.5" />}
        <rect x="28" y="38" width="8" height="8" fill={p.skin} />
        <ellipse cx="32" cy="30" rx="10" ry="11.5" fill={p.skin} />
        {who === 'aina' && <path d="M21.5 28 C22 17 42 17 42.5 28 C37 22 27 22 21.5 28 Z" fill="#2b211d" />}
        {who === 'zul' && <path d="M21.5 28 C21 15 43 15 42.5 28 C40 22 24 22 21.5 28 Z" fill="#1f1a17" />}
        {who === 'senang' && <path d="M21.5 27 C22 16 42 16 42.5 27 C38 20 26 20 21.5 27 Z" fill="#141210" />}
        {who === 'harun' && <path d="M21.5 25 L22 15 Q32 12 42 15 L42.5 25 Q32 23 21.5 25 Z" fill="#2c2218" />}
        {who === 'maksom' && <g fill="none" stroke="#3a2a22" strokeWidth="1.3"><circle cx="28" cy="30" r="3.4" /><circle cx="36" cy="30" r="3.4" /><path d="M31.4 30 H32.6" /></g>}
        {who === 'senang'
          ? <path d="M23.5 28.5 H40.5 L39.5 32 Q37 33.5 34 32 L32 30.5 L30 32 Q27 33.5 24.5 32 Z" fill="#141210" />
          : <><circle cx="28" cy="30" r="1.3" fill="#2a1d16" /><circle cx="36" cy="30" r="1.3" fill="#2a1d16" /></>}
        {who === 'zul'
          ? <><path d="M25 25.5 L30 27" stroke="#1f1a17" strokeWidth="1.6" /><path d="M39 25.5 L34 27" stroke="#1f1a17" strokeWidth="1.6" /><path d="M28.5 37 H35.5" stroke="#2a1d16" strokeWidth="1.3" strokeLinecap="round" /></>
          : <path d="M28 36 Q32 39 36 36" stroke="#2a1d16" strokeWidth="1.3" fill="none" strokeLinecap="round" />}
      </g>
    </svg>
  );
}

const SEPIA = '#5b4630';

function Photo() {
  // Back row higher and smaller. Index 1 of the back row is Tok Harun.
  const back = [150, 205, 260, 315, 370, 425, 480];
  const front = [178, 238, 298, 358, 418, 478];
  return (
    <>
      <rect width="640" height="320" fill="#3d2f25" />
      <rect width="640" height="320" fill="url(#wood)" opacity="0.5" />
      <g transform="rotate(-2.5 320 160)">
        <rect x="88" y="22" width="464" height="282" fill="#f4ecdc" />
        <rect x="102" y="36" width="436" height="226" fill="#d6c09a" />
        <rect x="102" y="36" width="436" height="120" fill="#cbb38a" />
        {[130, 190, 250, 390, 450, 510].map((x) => <rect key={x} x={x} y="48" width="16" height="140" fill="#bfa47a" />)}
        <path d="M120 48 H520 L500 36 H140 Z" fill="#b5996e" />
        <rect x="102" y="186" width="436" height="76" fill="#bda57c" />
        {back.map((x, i) => (
          <Person key={x} x={x} y={208} s={0.62} skin="#7d6247" shirt={SEPIA} legs="#4a3825" hair="#33261a"
            head={i % 3 === 1 ? 'songkok' : 'short'} face={false} />
        ))}
        {front.map((x, i) => (
          <Person key={x} x={x} y={262} s={0.7} skin="#86694c" shirt="#4f3c28" legs="#3f3020" hair="#2c2116"
            head={i % 2 === 0 ? 'songkok' : 'short'} face={false} />
        ))}
        <rect x="102" y="36" width="436" height="226" fill="url(#grain)" opacity="0.35" />
        <ellipse cx="205" cy="133" rx="17" ry="21" fill="none" stroke="#d23b2f" strokeWidth="3" transform="rotate(-8 205 133)" strokeDasharray="70 4 50 0" />
        <path d="M226 118 Q262 84 300 80" fill="none" stroke="#d23b2f" strokeWidth="2.2" strokeLinecap="round" />
        <text x="306" y="84" fill="#d23b2f" className="hand" fontSize="22">Tok Harun</text>
        <text x="320" y="290" textAnchor="middle" fill="#6b5a45" className="hand" fontSize="20">London, 1956</text>
      </g>
    </>
  );
}

function Graduation() {
  return (
    <>
      <rect width="640" height="320" fill="url(#day)" />
      <circle cx="560" cy="62" r="26" fill="#ffe7a3" />
      <g fill="#e9e2d4">
        <rect x="120" y="96" width="400" height="150" />
        <path d="M300 96 L320 40 L340 96 Z" fill="#d9cfbc" />
        <rect x="306" y="58" width="28" height="40" fill="#d9cfbc" />
        <circle cx="320" cy="72" r="8" fill="#fff" stroke="#b5aa94" strokeWidth="2" />
      </g>
      {[150, 200, 250, 390, 440, 490].map((x) => <rect key={x} x={x} y="120" width="18" height="100" fill="#cfc4ae" />)}
      <path d="M286 246 V160 Q320 126 354 160 V246 Z" fill="#b9ae98" />
      <rect y="240" width="640" height="80" fill="#8cc46e" />
      <rect y="240" width="640" height="10" fill="#7ab35d" />
      <Person x={222} y={300} s={0.95} skin="#c4875c" shirt="#d2694f" legs="#5b4a64" head="tudung" hair="#a8c4d8" />
      <Person x={262} y={302} s={1.02} skin="#b77d55" shirt="#4f86a8" legs="#2f3b45" head="short" hair="#3b3b3b" />
      <Person x={330} y={306} s={1.12} skin="#c8925f" shirt="#1d1d26" legs="#1d1d26" head="cap" arms="out" />
      <g transform="translate(374 220) rotate(-12)">
        <rect x="-8" y="-14" width="16" height="26" rx="3" fill="#20262b" />
        <rect x="-6" y="-11" width="12" height="18" rx="1.5" fill="#7fd0ff" />
        <path d="M12 -10 q5 4 0 8 M16 -13 q8 7 0 14" fill="none" stroke="#e2574c" strokeWidth="2" strokeLinecap="round" className="buzz" />
      </g>
      {Array.from({ length: 28 }, (_, i) => (
        <rect key={i} x={(i * 97) % 600 + 20} y={(i * 53) % 150 + 10} width="6" height="3" rx="1"
          fill={['#e2574c', '#f0a020', '#4aa3df', '#5fae6b'][i % 4]} transform={`rotate(${i * 37} ${(i * 97) % 600 + 23} ${(i * 53) % 150 + 11})`} />
      ))}
    </>
  );
}

function Office({ color, short }: { color: string; short: string }) {
  return (
    <>
      <rect width="640" height="320" fill="#efe3cf" />
      <rect y="238" width="640" height="82" fill="#c9a77f" />
      <rect x="60" y="48" width="150" height="104" fill="#b7dbe8" stroke="#fff" strokeWidth="8" />
      <path d="M135 48 V152 M60 100 H210" stroke="#fff" strokeWidth="5" />
      <rect x="250" y="36" width="200" height="64" rx="6" fill={color} />
      <text x="350" y="78" textAnchor="middle" fill="#fff" fontSize="30" fontWeight="700">{short}</text>
      <rect x="480" y="70" width="110" height="90" fill="#b98a5a" />
      {[[490, 80, '#fff8d6'], [530, 86, '#ffe0e0'], [500, 120, '#dff0ff'], [548, 124, '#fff']].map(([x, y, f]) => (
        <rect key={`${x}${y}`} x={x as number} y={y as number} width="32" height="26" fill={f as string} transform={`rotate(${((x as number) % 7) - 3} ${x} ${y})`} />
      ))}
      <rect x="70" y="200" width="230" height="16" fill="#8a5a36" />
      <rect x="82" y="216" width="10" height="56" fill="#73492b" />
      <rect x="278" y="216" width="10" height="56" fill="#73492b" />
      <rect x="110" y="180" width="54" height="20" fill="#f5f5f5" />
      <rect x="196" y="170" width="40" height="30" rx="4" fill="#2c3a44" />
      <Person x={430} y={300} s={1.5} skin="#b17652" shirt="#3d5f8f" legs="#2a3440" head="short" hair="#1f1a17" arms="crossed" mood="doubt" />
    </>
  );
}

function Flood() {
  return (
    <>
      <rect width="640" height="320" fill="url(#dusk)" />
      {[40, 170, 300, 430, 560].map((x, i) => (
        <g key={x}>
          <rect x={x - 50} y={118 + (i % 2) * 6} width="110" height="110" fill={['#e7d6bb', '#d9c7e0', '#cfe0cf', '#e8cdbf', '#d4dbe6'][i]} />
          <path d={`M${x - 58} ${122 + (i % 2) * 6} L${x + 5} ${80 + (i % 2) * 6} L${x + 68} ${122 + (i % 2) * 6} Z`} fill="#9b4f3d" />
          <rect x={x - 30} y={150} width="26" height="26" fill="#ffe8a8" opacity="0.85" />
          <rect x={x + 14} y={168} width="24" height="56" fill="#7a5a44" />
        </g>
      ))}
      <rect y="216" width="640" height="104" fill="#6d7a80" />
      <path d="M0 236 Q40 228 80 236 T160 236 T240 236 T320 236 T400 236 T480 236 T560 236 T640 236 V320 H0 Z" fill="#6fa6c9" opacity="0.92" className="water" />
      <path d="M0 252 Q50 244 100 252 T200 252 T300 252 T400 252 T500 252 T600 252 T700 252" fill="none" stroke="#d7ecf7" strokeWidth="2" opacity="0.7" />
      <g transform="translate(88 266)">
        <rect x="-30" y="-6" width="60" height="12" fill="#3b4246" />
        {[-22, -12, -2, 8, 18].map((x) => <rect key={x} x={x} y="-4" width="4" height="8" fill="#20262a" />)}
        <path d="M-26 -8 q6 -6 12 0 q6 -7 13 0 q6 -6 12 0" fill="#6b8e3a" />
      </g>
      <Person x={440} y={306} s={1.35} skin="#c08a60" shirt="#9b6aa8" legs="#7a4f8a" head="tudung" hair="#7a4f8a" arms="out" />
      <g transform="translate(500 186) rotate(28)">
        <rect x="-3" y="0" width="6" height="92" rx="2" fill="#8a5a36" />
        <path d="M-14 90 H14 L10 118 Q0 124 -10 118 Z" fill="#9aa3a8" />
      </g>
      <g className="rain" stroke="#cfe3f2" strokeWidth="1.6" opacity="0.65">
        {Array.from({ length: 60 }, (_, i) => {
          const x = (i * 71) % 660 - 10, y = (i * 37) % 300;
          return <path key={i} d={`M${x} ${y} l-6 16`} />;
        })}
      </g>
    </>
  );
}

function Tape({ playing }: { playing: boolean }) {
  return (
    <>
      <rect width="640" height="320" fill="#2b2a3a" />
      <ellipse cx="200" cy="60" rx="220" ry="160" fill="#f5c76b" opacity="0.18" />
      <rect y="230" width="640" height="90" fill="#5a3d2b" />
      <rect y="226" width="640" height="8" fill="#6d4c35" />
      <g transform="translate(80 120)">
        <rect width="72" height="92" fill="#e9dcc2" stroke="#a88d63" strokeWidth="5" />
        <rect x="9" y="9" width="54" height="74" fill="#cdb48c" />
        <Person x={36} y={86} s={0.58} skin="#8c6c4c" shirt="#4a3a2a" legs="#4a3a2a" head="songkok" hair="#2c2218" face={false} />
        <path d="M36 92 L30 116 M36 92 L42 116" stroke="#6d4c35" strokeWidth="3" />
      </g>
      <g transform="translate(320 150)">
        <rect x="-150" y="-10" width="300" height="86" rx="10" fill="#7a6a58" />
        <rect x="-150" y="-10" width="300" height="20" rx="6" fill="#8d7c69" />
        <rect x="-38" y="40" width="76" height="22" rx="4" fill="#2b2a2a" />
        {[-20, 0, 20].map((x) => <circle key={x} cx={x} cy="51" r="5" fill="#c9b79b" />)}
        <path d="M-80 -40 L80 -40" stroke="#4b3a2c" strokeWidth="2" />
        {[-80, 80].map((cx) => (
          <g key={cx} transform={`translate(${cx} -40)`}>
            <g className={playing ? 'reel spin' : 'reel'}>
              <circle r="44" fill="#3b3330" />
              <circle r="30" fill="#5b4a3f" />
              <circle r="8" fill="#c9b79b" />
              {[0, 120, 240].map((a) => <path key={a} d="M0 -10 L-7 -26 L7 -26 Z" fill="#2b2523" transform={`rotate(${a})`} />)}
            </g>
          </g>
        ))}
      </g>
      <Person x={560} y={300} s={1.2} skin="#c08a60" shirt="#9b6aa8" legs="#7a4f8a" head="tudung" hair="#7a4f8a" />
    </>
  );
}

export function StoryArt({ art, color, short, playing = false }: { art: Art; color: string; short: string; playing?: boolean }) {
  return (
    <svg viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" className={`story-svg ${art}`} role="img" aria-label={ART_LABEL[art]}>
      <defs>
        <linearGradient id="day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fd3f2" /><stop offset="1" stopColor="#e6f4fb" /></linearGradient>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a5a72" /><stop offset="1" stopColor="#8b97a8" /></linearGradient>
        <pattern id="wood" width="80" height="12" patternUnits="userSpaceOnUse"><path d="M0 6 Q20 2 40 6 T80 6" stroke="#2a1f18" strokeWidth="2" fill="none" /></pattern>
        <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="#5b4630" /><circle cx="4" cy="4" r="0.5" fill="#fff" /></pattern>
      </defs>
      {art === 'photo' && <Photo />}
      {art === 'graduation' && <Graduation />}
      {art === 'office' && <Office color={color} short={short} />}
      {art === 'flood' && <Flood />}
      {art === 'tape' && <Tape playing={playing} />}
    </svg>
  );
}

const ART_LABEL: Record<Art, string> = {
  photo: 'An old sepia photo of a delegation in London, one figure circled in red and labelled Tok Harun',
  graduation: 'A graduate in a gown and mortarboard with family, holding a buzzing phone',
  office: 'The party branch office, where Zul stands with his arms crossed',
  flood: 'A flooded street at dusk in the rain. Mak Som holds out a shovel',
  tape: 'A reel-to-reel tape recorder at night, next to an old framed photo of Tok Harun',
};
