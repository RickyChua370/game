// Vision 2050: Tok Harun's five hopes, turned into goals. Starting numbers, to tune in playtesting.
import type { MetricId } from './metrics';
import type { Text, VisionId } from './story';

export type { VisionId };

export const VISION = {
  /** A goal is fulfilled when its score stays at this level or more... */
  threshold: 80,
  /** ...for this many quarters in a row. */
  holdQuarters: 4,
  /** Goal 5 also needs every region at regionMin or more, with at most maxGap between the best and worst. */
  regionMin: 60,
  maxGap: 15,
};

export interface Measure {
  label: string;
  /** Level at which the player starts to see this number. */
  unlockLevel: number;
  /**
   * How a game metric turns into a 0 to 100 score: `best` scores 100, `worst` scores 0, straight line between.
   * Leave out for measures the game does not simulate yet.
   */
  metric?: { id: MetricId; best: number; worst: number };
}

export interface VisionGoal {
  id: VisionId;
  n: number;
  title: Text;
  /** The great-grandfather's line, also in SPEECH. */
  line: Text;
  /** Borneo recordings change the last goal's line. */
  lineBorneo?: Text;
  measures: Measure[];
  /** Goal 5 only: the regional rule above also applies. */
  regional?: boolean;
}

export const VISION_GOALS: VisionGoal[] = [
  {
    id: 'family', n: 1, title: { en: 'No family left behind, young or old', ms: 'Tiada keluarga yang ketinggalan, muda atau tua' },
    line: { en: 'No one too poor, or too old, to matter.', ms: 'Tiada sesiapa terlalu miskin, atau terlalu tua, untuk dihargai.' },
    measures: [
      { label: 'Poverty', unlockLevel: 3 },
      { label: 'Cost of living', unlockLevel: 5, metric: { id: 'inflation', best: 2, worst: 8 } },
      { label: 'Elderly care', unlockLevel: 8 },
    ],
  },
  {
    id: 'home', n: 2, title: { en: 'A safe home, rain or shine', ms: 'Rumah yang selamat, hujan atau panas' },
    line: { en: 'When the rain comes, let our people sleep.', ms: 'Apabila hujan turun, biarlah rakyat kita tidur lena.' },
    measures: [
      { label: 'Clean water', unlockLevel: 3 },
      { label: 'Housing', unlockLevel: 3 },
      { label: 'Flood safety', unlockLevel: 3 },
      { label: 'Forests', unlockLevel: 10 },
    ],
  },
  {
    id: 'future', n: 3, title: { en: 'Every child learns, every youth has a future here', ms: 'Setiap anak belajar, setiap belia ada masa depan di sini' },
    line: { en: 'Our children should not have to leave to rise.', ms: 'Anak-anak kita tidak perlu merantau untuk berjaya.' },
    measures: [
      { label: 'Education', unlockLevel: 8 },
      { label: 'Jobs', unlockLevel: 4, metric: { id: 'unemployment', best: 2, worst: 10 } },
      { label: 'Income', unlockLevel: 3 },
    ],
  },
  {
    id: 'trust', n: 4, title: { en: 'A government people can trust', ms: 'Kerajaan yang dipercayai rakyat' },
    line: { en: 'No one should have to pay a bribe to be served.', ms: 'Tiada sesiapa patut membayar rasuah untuk mendapat layanan.' },
    measures: [
      { label: 'Corruption', unlockLevel: 2, metric: { id: 'corruption', best: 0, worst: 100 } },
      { label: 'Debt', unlockLevel: 7, metric: { id: 'debt', best: 40, worst: 90 } },
      { label: 'Public services', unlockLevel: 8 },
    ],
  },
  {
    id: 'union', n: 5, title: { en: 'One Malaysia, equal partners', ms: 'Satu Malaysia, rakan yang setara' },
    line: { en: 'Sabah and Sarawak are not the far side of us.', ms: 'Sabah dan Sarawak bukan pelengkap di hujung negara.' },
    lineBorneo: { en: 'Do not let Sabah and Sarawak become the far side of us.', ms: 'Jangan biarkan Sabah dan Sarawak menjadi pelengkap di hujung negara.' },
    measures: [
      { label: 'Social cohesion', unlockLevel: 6, metric: { id: 'cohesion', best: 100, worst: 0 } },
      { label: 'Gap between regions', unlockLevel: 4 },
    ],
    regional: true,
  },
];
