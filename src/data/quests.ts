import type { Effects } from './events';

export interface Quest {
  id: string;
  type: 'main' | 'side' | 'season';
  title: string;
  description: string;
  progress: number;
  goal: number;
  reward: string;
  /** Applied when the player claims a finished mission. */
  effects: Effects;
  claimed?: boolean;
}

// Prototype quest log for a Level 3 player. {home} is replaced with the home state.
export const QUESTS: Quest[] = [
  {
    id: 'ch3', type: 'main',
    title: 'Chapter 3: The First Budget',
    description: 'Finish 3 flood-mitigation projects before tabling the {home} state budget.',
    progress: 2, goal: 3, reward: 'RM 50m · Unlocks Chapter 4',
    effects: { treasury: 50 },
  },
  {
    id: 'potholes', type: 'side',
    title: 'Lubang Jalan',
    description: 'Fix 20 potholes with the local councils.',
    progress: 14, goal: 20, reward: '+5 Political Capital',
    effects: { capital: 5 },
  },
  {
    id: 'housing', type: 'side',
    title: 'Rumah Untuk Semua',
    description: 'House 500 families through the affordable housing scheme.',
    progress: 120, goal: 500, reward: '+3 Happiness',
    effects: { metrics: { happiness: 3 } },
  },
  {
    id: 'monsoon', type: 'season',
    title: 'Musim Tengkujuh',
    description: 'Get through monsoon season without a major flood disaster.',
    progress: 1, goal: 4, reward: 'Season badge · RM 30m',
    effects: { treasury: 30 },
  },
];

export const HEADLINES = [
  'PMB rally planned in Ipoh this weekend, police monitoring',
  'DOSM: national unemployment holds steady',
  'Met Department warns of continuous heavy rain on east coast',
  'Bank Negara keeps OPR unchanged',
  'Sabah, Sarawak press for MA63 revenue share',
  'SEA Games bid: federal panel shortlists venues',
];
