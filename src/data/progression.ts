export interface HqLevel {
  level: number;
  title: string;
  role: string;
  unlocks: string[];
  /** Cost to upgrade TO this level. */
  cost?: { treasury: number; capital: number; days: number };
  storageCap: number;
}

// Party HQ is the "Townhall". Putrajaya is the final tier, not the starting point.
export const HQ_LEVELS: HqLevel[] = [
  {
    level: 1, title: 'Party Branch', role: 'Ketua Cawangan',
    unlocks: ['Local complaints: potholes, drains, rubbish', 'Rakyat Happiness'],
    storageCap: 50,
  },
  {
    level: 2, title: 'Division Office', role: 'ADUN (state assemblyman)',
    unlocks: ['Corruption metric', 'First enemy raids', 'Local council (PBT) projects'],
    cost: { treasury: 40, capital: 10, days: 1 }, storageCap: 120,
  },
  {
    level: 3, title: 'State HQ', role: 'Menteri Besar / Ketua Menteri',
    unlocks: ['Govern your home state', 'State budget', 'Unemployment and GDP'],
    cost: { treasury: 100, capital: 25, days: 2 }, storageCap: 300,
  },
  {
    level: 4, title: 'Regional HQ', role: 'Party Vice-President',
    unlocks: ['First linked state', 'Inflation metric', 'Coalition talks'],
    cost: { treasury: 250, capital: 60, days: 3 }, storageCap: 600,
  },
  {
    level: 5, title: 'Coalition Council', role: 'Coalition Leader',
    unlocks: ['Second linked state', 'Choose an EXCO portfolio', 'Flood mitigation programme'],
    cost: { treasury: 500, capital: 100, days: 4 }, storageCap: 1200,
  },
  {
    level: 6, title: 'National Campaign HQ', role: 'Party President',
    unlocks: ['Contest rival states', 'Social Cohesion metric', 'By-elections'],
    cost: { treasury: 900, capital: 150, days: 5 }, storageCap: 2500,
  },
  {
    level: 7, title: 'Parliamentary Bloc', role: 'Opposition Leader / Coalition partner',
    unlocks: ['Shadow cabinet', 'Debt-to-GDP metric', 'One federal ministry as junior partner'],
    cost: { treasury: 1500, capital: 220, days: 6 }, storageCap: 5000,
  },
  {
    level: 8, title: 'Federal Ministries', role: 'Senior Minister',
    unlocks: ['Federal List portfolios: Education, Health, Defence', 'Federal grants to states'],
    cost: { treasury: 2500, capital: 300, days: 7 }, storageCap: 10000,
  },
  {
    level: 9, title: 'Putrajaya', role: 'Perdana Menteri',
    unlocks: ['Form government with 112 of 222 seats', 'Federal Budget', 'Ringgit and national oil dividends'],
    cost: { treasury: 4000, capital: 400, days: 10 }, storageCap: 25000,
  },
  {
    level: 10, title: 'Wawasan 2050', role: 'Perdana Menteri',
    unlocks: ['Megaprojects (rail, ports, energy transition)', 'Endless seasons and crises'],
    cost: { treasury: 8000, capital: 600, days: 14 }, storageCap: 60000,
  },
];
