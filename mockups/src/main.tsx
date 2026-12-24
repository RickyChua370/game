import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import '../fonts/fonts.css';
import './base.css';
import { Combined } from './styles/Combined';
import { Diorama } from './styles/Diorama';
import { Editorial } from './styles/Editorial';
import { Nusantara } from './styles/Nusantara';
import { Planning } from './styles/Planning';
import { Situation } from './styles/Situation';

interface StyleDef {
  id: string;
  n: string;
  name: string;
  pitch: string;
  palette: string[];
  fonts: string;
  refs: string;
  Comp: ComponentType;
}

export const STYLES: StyleDef[] = [
  { id: 'situation', n: '1', name: 'Situation Room', pitch: 'Dark, data-dense operations centre. Every number is visible at a glance.', palette: ['#0B1220', '#16223A', '#3DD6D0', '#F2A93B', '#E5484D'], fonts: 'Inter · JetBrains Mono', refs: 'Plague Inc, Democracy 4', Comp: Situation },
  { id: 'planning', n: '2', name: 'Planning Office', pitch: "Warm paper map with real terrain contours, ink and planner's notes.", palette: ['#F3EDE1', '#1F2A36', '#8A9A5B', '#C46A3A', '#3D6F8E'], fonts: 'Fraunces · Inter · Caveat', refs: 'Mini Metro, Pentiment', Comp: Planning },
  { id: 'editorial', n: '3', name: 'Editorial / Broadsheet', pitch: 'Your state as a newspaper front page. Sober and credible.', palette: ['#F5F1E8', '#111111', '#6B6B6B', '#C8102E', '#D9D2C3'], fonts: 'Playfair Display · Source Serif 4 · Inter', refs: 'Suzerain, Papers Please', Comp: Editorial },
  { id: 'diorama', n: '4', name: 'Diorama', pitch: 'A living miniature of Selangor with real hills. Watch it grow.', palette: ['#9FD3D6', '#E9DCB8', '#7FAE6E', '#F7F1E6', '#E2574C'], fonts: 'Outfit', refs: 'Islanders, Townscaper, Mini Motorways', Comp: Diorama },
  { id: 'nusantara', n: '5', name: 'Nusantara Civic', pitch: 'Modern and clearly Malaysian: songket gold, deep teal, padi green.', palette: ['#0E4D5C', '#C9A227', '#B5452F', '#6F8F3E', '#F6F1E7'], fonts: 'Plus Jakarta Sans', refs: 'Malaysian civic and brand design', Comp: Nusantara },
  { id: 'combined', n: '6', name: 'Combined (recommended)', pitch: 'Planning Office map with diorama buildings, editorial event cards, clean data panels and Nusantara accents.', palette: ['#F3EDE1', '#0E3B47', '#C9A227', '#C46A3A', '#7FAE6E'], fonts: 'Fraunces · Plus Jakarta Sans', refs: 'All five', Comp: Combined },
];

const params = new URLSearchParams(location.search);
const current = STYLES.find((s) => s.id === params.get('style'));
const clean = params.has('clean');

function Gallery() {
  return (
    <div className="gallery">
      <header>
        <h1>Malaysia 2050 · Design directions</h1>
        <p>
          Six visual directions for the same game moment: Pakat Harap governs Selangor in Year 1, a flash flood hits
          Taman Sri Muda, and PPK is spreading fake news in Klang. The map uses real terrain, districts, highways and rail.
          All game numbers are mock data.
        </p>
      </header>
      <div className="cards">
        {STYLES.map((s) => (
          <a key={s.id} className="card" href={`?style=${s.id}`}>
            <img src={`./thumbs/${s.id}.jpg`} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} />
            <div className="card-body">
              <div className="card-n">Direction {s.n}</div>
              <h2>{s.name}</h2>
              <p>{s.pitch}</p>
              <div className="swatches">{s.palette.map((c) => <i key={c} style={{ background: c }} title={c} />)}</div>
              <small>{s.fonts} · Like {s.refs}</small>
            </div>
          </a>
        ))}
      </div>
      <footer>
        Map data: OpenStreetMap contributors (ODbL), geoBoundaries (ODbL, CC BY 3.0), terrain from AWS Terrain Tiles (SRTM).
        All parties are fictional parodies.
      </footer>
    </div>
  );
}

function Switcher() {
  if (clean || !current) return null;
  return (
    <nav className="switcher">
      <span className="sw-label">Design</span>
      {STYLES.map((s) => (
        <a key={s.id} href={`?style=${s.id}`} className={s.id === current.id ? 'on' : ''}>{s.n}. {s.name.replace(' (recommended)', '')}</a>
      ))}
      <a href="./" className="sw-all">All</a>
    </nav>
  );
}

const Comp = current?.Comp ?? Gallery;
if (current && !clean) document.documentElement.classList.add('has-switcher');
document.title = current ? `${current.name} · Malaysia 2050` : document.title;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Comp />
    <Switcher />
  </StrictMode>,
);
