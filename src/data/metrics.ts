export type MetricId =
  | 'happiness' | 'corruption' | 'unemployment' | 'gdpGrowth'
  | 'inflation' | 'cohesion' | 'debt' | 'ringgit';

export interface MetricDef {
  id: MetricId;
  /** Everyday word shown on screen. */
  label: string;
  /** The official or technical term, shown on tap. */
  official: string;
  malay: string;
  unit: '%' | 'score' | 'RM/USD';
  min: number;
  max: number;
  /** Is a higher value good for the player? */
  higherIsBetter: boolean;
  /** Value at which a crisis can trigger. */
  danger: number;
  dangerEvent: string;
  unlockLevel: number;
  explainer: string;
}

export const METRICS: MetricDef[] = [
  {
    id: 'happiness', label: 'Happiness', official: 'Public satisfaction (game score)', malay: 'Kebahagiaan Rakyat', unit: 'score',
    min: 0, max: 100, higherIsBetter: true, danger: 35, dangerEvent: 'Mass protests',
    unlockLevel: 1,
    explainer: 'Game score. Drives votes, protests and how much the enemy can exploit grievances.',
  },
  {
    id: 'corruption', label: 'Corruption', official: 'Corruption risk (game score)', malay: 'Rasuah', unit: 'score',
    min: 0, max: 100, higherIsBetter: false, danger: 70, dangerEvent: 'Mass reform rally',
    unlockLevel: 2,
    explainer:
      'Game score: higher is worse. In the real world, Transparency International\'s CPI uses the opposite scale (higher = cleaner).',
  },
  {
    id: 'unemployment', label: 'Jobs', official: 'Unemployment rate', malay: 'Pengangguran', unit: '%',
    min: 0, max: 15, higherIsBetter: false, danger: 6, dangerEvent: 'Youth jobs crisis',
    unlockLevel: 4,
    explainer: 'Share of the labour force without work. Reported monthly by DOSM.',
  },
  {
    id: 'gdpGrowth', label: 'Economy', official: 'GDP growth (real, yearly)', malay: 'Pertumbuhan KDNK', unit: '%',
    min: -5, max: 10, higherIsBetter: true, danger: 0, dangerEvent: 'Recession',
    unlockLevel: 5,
    explainer: 'Yearly growth of the state economy. Two quarters of contraction = technical recession.',
  },
  {
    id: 'inflation', label: 'Prices', official: 'Inflation (consumer price index, CPI)', malay: 'Inflasi', unit: '%',
    min: 0, max: 10, higherIsBetter: false, danger: 5, dangerEvent: 'Cost-of-living crisis',
    unlockLevel: 5,
    explainer: 'Rise in consumer prices (CPI). Bank Negara sets interest rates to manage it.',
  },
  {
    id: 'cohesion', label: 'Social cohesion', official: 'Social cohesion (game score)', malay: 'Perpaduan', unit: 'score',
    min: 0, max: 100, higherIsBetter: true, danger: 30, dangerEvent: 'Communal unrest',
    unlockLevel: 6,
    explainer: 'How well communities trust each other. The enemy\'s main target.',
  },
  {
    id: 'debt', label: 'Debt', official: 'Federal government debt-to-GDP ratio', malay: 'Hutang/KDNK', unit: '%',
    min: 0, max: 100, higherIsBetter: false, danger: 65, dangerEvent: 'Credit downgrade',
    unlockLevel: 7,
    explainer: 'Federal government debt as a share of GDP. A statutory ceiling limits it.',
  },
  {
    id: 'ringgit', label: 'Ringgit', official: 'Exchange rate, ringgit per US dollar', malay: 'Nilai Ringgit', unit: 'RM/USD',
    min: 3, max: 6, higherIsBetter: false, danger: 5, dangerEvent: 'Currency crisis',
    unlockLevel: 9,
    explainer: 'Ringgit per US dollar. Only the Federal Government and Bank Negara can move it.',
  },
];
