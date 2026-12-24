// Shared mock content so every design direction shows the same game moment:
// Pakat Harap governs Selangor, Year 1, December. All numbers are illustrative.
import { P } from './geo';

export const PLAYER = {
  party: 'Pakat Harap',
  short: 'PH',
  role: 'Menteri Besar',
  state: 'Selangor',
  hq: 3,
  hqTitle: 'State HQ',
  date: 'Year 1 · December',
  ge: '4y 7m',
  color: '#d64533',
};

export const RESOURCES = {
  treasury: { value: 186, cap: 300, label: 'State Treasury', malay: 'Perbendaharaan' },
  capital: { value: 42, cap: 100, label: 'Political Capital', malay: 'Modal Politik' },
  contractors: { value: 1, cap: 2, label: 'Contractors', malay: 'Kontraktor' },
  uncollected: 9.6,
};

export interface Metric {
  id: string;
  label: string;
  malay: string;
  value: number;
  unit: string;
  danger: number;
  higherIsBetter: boolean;
  min: number;
  max: number;
  trend: number[];
  dangerEvent: string;
}

export const METRICS: Metric[] = [
  { id: 'happiness', label: 'Rakyat Happiness', malay: 'Kebahagiaan', value: 62, unit: '', danger: 35, higherIsBetter: true, min: 0, max: 100, trend: [55, 57, 56, 59, 61, 60, 63, 62], dangerEvent: 'Mass protests' },
  { id: 'corruption', label: 'Corruption', malay: 'Rasuah', value: 31, unit: '', danger: 70, higherIsBetter: false, min: 0, max: 100, trend: [36, 35, 35, 33, 34, 32, 31, 31], dangerEvent: 'Reform rally' },
  { id: 'unemployment', label: 'Unemployment', malay: 'Pengangguran', value: 3.1, unit: '%', danger: 6, higherIsBetter: false, min: 0, max: 10, trend: [3.5, 3.4, 3.4, 3.3, 3.2, 3.2, 3.1, 3.1], dangerEvent: 'Jobs crisis' },
  { id: 'gdp', label: 'GDP Growth', malay: 'KDNK', value: 5.4, unit: '%', danger: 0, higherIsBetter: true, min: -5, max: 10, trend: [4.6, 4.9, 5.0, 5.2, 5.1, 5.3, 5.5, 5.4], dangerEvent: 'Recession' },
];

export const LOCKED_METRICS = [
  { label: 'Inflation', level: 4 },
  { label: 'Social Cohesion', level: 6 },
  { label: 'Debt-to-GDP', level: 7 },
];

/** Your support per district (%), and PPK influence (%). Mock numbers. */
export const DISTRICT_STATS: Record<string, { support: number; ppk: number }> = {
  'sabak-bernam': { support: 38, ppk: 29 },
  'kuala-selangor': { support: 47, ppk: 21 },
  'hulu-selangor': { support: 41, ppk: 24 },
  gombak: { support: 58, ppk: 17 },
  petaling: { support: 66, ppk: 12 },
  klang: { support: 52, ppk: 38 },
  'hulu-langat': { support: 57, ppk: 15 },
  'kuala-langat': { support: 44, ppk: 33 },
  sepang: { support: 49, ppk: 19 },
};

export const PPK = { name: 'Parti Perkauman & Keagamaan', short: 'PPK', total: 24 };

export const PPK_HOTSPOTS = [
  { id: 'klang', label: 'Klang', at: P(101.43, 3.035), value: 38, r: 70 },
  { id: 'jenjarom', label: 'Kuala Langat', at: P(101.50, 2.86), value: 33, r: 58 },
  { id: 'sabak', label: 'Sabak Bernam', at: P(101.02, 3.70), value: 29, r: 50 },
];

export type SiteKind =
  | 'port' | 'airport' | 'industrial' | 'water' | 'housing' | 'datacentre' | 'paddy' | 'council' | 'pond';

export interface Site {
  id: string;
  kind: SiteKind;
  name: string;
  at: [number, number];
  status: 'built' | 'building' | 'federal';
  note: string;
}

// Real places, so the map teaches geography as you build.
export const SITES: Site[] = [
  { id: 'port', kind: 'port', name: 'Port Klang', at: P(101.33, 2.99), status: 'federal', note: "Malaysia's busiest port (federal)" },
  { id: 'klia', kind: 'airport', name: 'KLIA', at: P(101.71, 2.745), status: 'federal', note: 'National airport (federal)' },
  { id: 'industrial', kind: 'industrial', name: 'Bukit Raja Industrial Park', at: P(101.47, 3.09), status: 'built', note: '+GDP, +jobs' },
  { id: 'water', kind: 'water', name: 'Sungai Selangor Water Plant', at: P(101.43, 3.40), status: 'built', note: 'Supplies the Klang Valley' },
  { id: 'housing', kind: 'housing', name: 'Rumah Mampu Milik Semenyih', at: P(101.83, 2.975), status: 'built', note: '+Happiness' },
  { id: 'datacentre', kind: 'datacentre', name: 'Cyberjaya Data Centres', at: P(101.64, 2.905), status: 'built', note: '+GDP, uses water and power' },
  { id: 'paddy', kind: 'paddy', name: 'Sekinchan Paddy Fields', at: P(101.13, 3.53), status: 'built', note: 'Rice bowl of Selangor' },
  { id: 'council', kind: 'council', name: 'Shah Alam City Council', at: P(101.505, 3.085), status: 'built', note: 'Fixes roads and drains' },
  { id: 'pond', kind: 'pond', name: 'Flood Retention Pond', at: P(101.545, 3.012), status: 'building', note: '3h 19m left' },
];

export type ProblemKind = 'pothole' | 'dumpsite' | 'pollution' | 'flood';

export const PROBLEMS: { id: string; kind: ProblemKind; label: string; at: [number, number]; detail: string }[] = [
  { id: 'flood', kind: 'flood', label: 'Flash flood', at: P(101.555, 3.03), detail: 'Taman Sri Muda · 1,200 evacuated' },
  { id: 'potholes', kind: 'pothole', label: 'Potholes ×6', at: P(101.455, 3.06), detail: 'Klang · 14 of 20 fixed' },
  { id: 'dumpsite', kind: 'dumpsite', label: 'Illegal dumpsite', at: P(101.515, 2.885), detail: 'Jenjarom · plastic waste' },
  { id: 'pollution', kind: 'pollution', label: 'River pollution', at: P(101.55, 3.365), detail: 'Sungai Selangor · water cuts' },
];

export const RAID = { title: 'Fake news in Klang', detail: 'Viral video claims a surau will be demolished. It is false.', timer: '1h 45m' };

export const EVENT = {
  kind: 'Disaster',
  title: 'Banjir Kilat in Taman Sri Muda',
  body:
    'Heavy rain overwhelmed the drains in Shah Alam overnight. 1,200 residents have moved to relief centres (PPS). This is the same neighbourhood that flooded badly in December 2021.',
  choices: [
    { label: 'Send state emergency aid now', cost: 'RM 8m' },
    { label: 'Wait for federal NADMA funds', cost: 'Free' },
    { label: 'Fast-track the retention pond', cost: '5 PC' },
  ],
  lesson: 'Drainage and flood mitigation are on the Concurrent List: state and federal governments share them.',
};

export const QUESTS = [
  { type: 'Main story', title: 'Chapter 3: The First Budget', desc: 'Finish 3 flood-mitigation projects before tabling the Selangor budget.', progress: 2, goal: 3 },
  { type: 'Side quest', title: 'Lubang Jalan', desc: 'Fix 20 potholes with the local councils.', progress: 14, goal: 20 },
  { type: 'Season', title: 'Musim Tengkujuh', desc: 'Get through monsoon season without a major flood.', progress: 1, goal: 4 },
];

export const FEED = [
  { time: '08:42', tone: 'raid', text: 'PPK video claims a surau in Klang will be demolished. 400k views.' },
  { time: '07:15', tone: 'alert', text: 'Flash flood in Taman Sri Muda. 1,200 residents at relief centres.' },
  { time: '06:30', tone: 'warn', text: 'Odour pollution in Sungai Selangor. 2 water plants paused.' },
  { time: 'Yday', tone: 'warn', text: 'Illegal plastic waste dumpsite reported near Jenjarom.' },
  { time: 'Yday', tone: 'good', text: 'Klang council fixed 6 potholes. Lubang Jalan quest 14/20.' },
  { time: 'Mon', tone: 'info', text: 'DOSM: Selangor unemployment holds at 3.1%.' },
];

export const OVERLAYS = ['Support', 'PPK influence', 'Flood risk', 'Income', 'Infrastructure'];

export const ACTIONS = [
  { id: 'build', label: 'Bina', en: 'Build' },
  { id: 'policy', label: 'Dasar', en: 'Policy' },
  { id: 'hq', label: 'Party HQ', en: 'Upgrade' },
  { id: 'coalition', label: 'Gabungan', en: 'Coalition', locked: 4 },
  { id: 'campaign', label: 'Kempen', en: 'Campaign', locked: 6 },
  { id: 'inbox', label: 'Peti Masuk', en: 'Inbox', badge: 3 },
];

export const fmtMetric = (m: Metric) => (m.unit === '%' ? `${m.value.toFixed(1)}%` : `${m.value}`);
export const metricOk = (m: Metric) => {
  const span = m.max - m.min;
  const dist = m.higherIsBetter ? m.value - m.danger : m.danger - m.value;
  return dist <= 0 ? 'bad' : dist < span * 0.15 ? 'warn' : 'good';
};
