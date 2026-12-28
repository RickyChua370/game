// Line icons on a 24×24 grid. Stroke uses currentColor so each style can tint them.
const G: Record<string, string[]> = {
  port: ['M12 3v15', 'M8 6h8', 'M5 13a7 7 0 0014 0', 'M5 13H3', 'M19 13h2', 'M12 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3'],
  airport: ['M2 13l20-6-4 7-6 1-3 5-1-5-4-1z'],
  industrial: ['M3 20V10l5 3V10l5 3V10l5 3V5h3v15z', 'M7 17h2', 'M12 17h2'],
  water: ['M12 3c-3 5-6 8-6 11a6 6 0 0012 0c0-3-3-6-6-11z', 'M9 15a3 3 0 003 3'],
  oil: ['M12 3c-3 5-6 8-6 11a6 6 0 0012 0c0-3-3-6-6-11z', 'M10 12.5a2.2 3.2 0 000 3.5'],
  briefcase: ['M3 8h18v12H3z', 'M9 8V5h6v3', 'M3 13h18'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  housing: ['M3 11l9-7 9 7', 'M5 10v10h14V10', 'M10 20v-5h4v5'],
  datacentre: ['M4 4h16v5H4z', 'M4 10h16v5H4z', 'M4 16h16v4H4z', 'M7 6.5h1', 'M7 12.5h1', 'M7 18h1'],
  paddy: ['M12 21V9', 'M12 13c-3 0-5-2-5-5 3 0 5 2 5 5z', 'M12 11c3 0 5-2 5-5-3 0-5 2-5 5z', 'M12 17c-3 0-5-2-5-4 3 0 5 1 5 4z', 'M12 15c3 0 5-2 5-4-3 0-5 1-5 4z'],
  council: ['M3 9l9-5 9 5z', 'M5 9v9', 'M9.5 9v9', 'M14.5 9v9', 'M19 9v9', 'M3 20h18'],
  pond: ['M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0', 'M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0', 'M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0'],
  pothole: ['M12 3l10 18H2z', 'M12 10v5', 'M12 18h.01'],
  dumpsite: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 14h10l1-14', 'M10 11v6', 'M14 11v6'],
  pollution: ['M12 3c-3 5-6 8-6 11a6 6 0 0012 0c0-3-3-6-6-11z', 'M9.5 12.5l5 5', 'M14.5 12.5l-5 5'],
  flood: ['M3 10l9-6 9 6', 'M6 9v4', 'M18 9v4', 'M2 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0', 'M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0'],
  megaphone: ['M3 10v4h3l9 5V5L6 10z', 'M18 9a4 4 0 010 6'],
  crane: ['M6 21V4', 'M3 4h17', 'M17 4v6', 'M15 10h4v3h-4z', 'M3 21h6'],
  coin: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5', 'M12 6v2', 'M12 16v2'],
  star: ['M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.4l-5.6 2.9 1.1-6.2L3 9.7l6.2-.9z'],
  hardhat: ['M4 16a8 8 0 0116 0', 'M2 16h20v3H2z', 'M10 8V5h4v3'],
  build: ['M14 6l4 4', 'M3 21l9-9', 'M12 3l9 9-3 3-9-9z'],
  policy: ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h7', 'M9 16h7'],
  hq: ['M3 10l9-7 9 7', 'M5 10v11h14V10', 'M10 21v-6h4v6'],
  coalition: ['M2 12l5-4 5 3 5-3 5 4-6 6-4-3-4 3z'],
  campaign: ['M4 11h16v10H4z', 'M8 3h8v9H8z', 'M10 7l1.5 1.5L14 6'],
  inbox: ['M3 5h18v14H3z', 'M3 6l9 7 9-7'],
  lock: ['M7 11V8a5 5 0 0110 0v3', 'M5 11h14v10H5z'],
  pin: ['M12 22s7-7 7-12a7 7 0 00-14 0c0 5 7 12 7 12z', 'M12 12a2 2 0 100-4 2 2 0 000 4z'],
  layers: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5', 'M3 17l9 5 9-5'],
  rain: ['M7 15a4 4 0 010-8 5 5 0 019.6-1A4 4 0 1117 15z', 'M8 18l-1 3', 'M12 18l-1 3', 'M16 18l-1 3'],
  flag: ['M5 21V4', 'M5 4h13l-2.5 4.5L18 13H5'],
  chevron: ['M9 6l6 6-6 6'],
  drain: ['M4 8h16v9H4z', 'M8 8v9', 'M12 8v9', 'M16 8v9'],
  clock: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M12 7.5V12l3 2'],
  pause: ['M8 5v14', 'M16 5v14'],
  play: ['M7 4.5l12 7.5-12 7.5z'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  info: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M12 11v5.5', 'M12 7.6h.01'],
  report: ['M6 3h9l4 4v14H6z', 'M14 3v5h5', 'M9.5 13h6', 'M9.5 17h6'],
  people: ['M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z', 'M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5', 'M16 4.5a3 3 0 010 6', 'M18 14.5c1.9.6 3.1 2.4 3.5 5.5'],
  heart: ['M12 20s-7.5-4.6-8.8-9.5C2.4 7.4 4.3 4.5 7.4 4.5c1.9 0 3.4 1.1 4.6 2.8 1.2-1.7 2.7-2.8 4.6-2.8 3.1 0 5 2.9 4.2 6C19.5 15.4 12 20 12 20z'],
  alert: ['M12 3l10 18H2z', 'M12 10v5', 'M12 18h.01'],
  tree: ['M12 21v-8', 'M12 15l-3-2.5', 'M12 3a6 6 0 016 6 4.5 4.5 0 01-4.5 4.5h-3A4.5 4.5 0 016 9a6 6 0 016-6z', 'M8 21h8'],
  mosquito: ['M12 7v10', 'M12 3v4', 'M12 9c-3-3-7-3-8-1s3 3 8 1', 'M12 9c3-3 7-3 8-1s-3 3-8 1', 'M12 13l-4 3', 'M12 13l4 3', 'M12 16l-3 5', 'M12 16l3 5'],
  grass: ['M3 21h18', 'M5 21c0-4-1-7-2-9', 'M9 21c0-6 1-10 3-14', 'M14 21c0-5 0-9-2-12', 'M18 21c0-4 1-7 3-9'],
  lamp: ['M7 21V5a2 2 0 012-2h5', 'M13 3h5l-1 3h-3z', 'M15.5 9v2', 'M4 21h6'],
  school: ['M2 10l10-6 10 6', 'M5 9v11h14V9', 'M10 20v-5h4v5', 'M8 12h1', 'M15 12h1'],
  fire: ['M12 21a6 6 0 006-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 006 6z', 'M12 21a2.5 2.5 0 002.5-2.5c0-2-2.5-3.5-2.5-3.5s-2.5 1.5-2.5 3.5A2.5 2.5 0 0012 21z'],
  arrowUp: ['M12 19V5', 'M6 11l6-6 6 6'],
  arrowDown: ['M12 5v14', 'M6 13l6 6 6-6'],
};

export type GlyphName = keyof typeof G | string;

export function Glyph({ name, size = 18, stroke = 1.8, className, style }: {
  name: GlyphName; size?: number; stroke?: number; className?: string; style?: React.CSSProperties;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden>
      {(G[name] ?? G.pin).map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

/** Same icon, but as an SVG <g> for use inside a map. Centered on (0,0). */
export function GlyphG({ name, size = 18, stroke = 1.8, color = 'currentColor' }: {
  name: GlyphName; size?: number; stroke?: number; color?: string;
}) {
  const s = size / 24;
  return (
    <g transform={`translate(${-size / 2} ${-size / 2}) scale(${s})`} fill="none" stroke={color}
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {(G[name] ?? G.pin).map((d, i) => <path key={i} d={d} />)}
    </g>
  );
}
