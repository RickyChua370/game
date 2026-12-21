import type { MetricId } from './metrics';

export type EventKind = 'disaster' | 'temptation' | 'raid' | 'opportunity';

export interface Effects {
  treasury?: number; // RM juta
  capital?: number; // Political Capital
  ppk?: number; // enemy influence, percentage points
  metrics?: Partial<Record<MetricId, number>>;
}

export interface EventChoice {
  label: string;
  /** Shown before choosing: what it costs up front. */
  cost?: { treasury?: number; capital?: number };
  /** Revealed after choosing, with the reason. */
  effects: Effects;
  outcome: string;
}

export interface GameEvent {
  id: string;
  kind: EventKind;
  title: string;
  /** {home} = home state, {town} = home town, {town2} = second town. */
  body: string;
  choices: EventChoice[];
  didYouKnow: string;
}

export const EVENTS: Record<string, GameEvent> = {
  'flash-flood': {
    id: 'flash-flood', kind: 'disaster',
    title: 'Banjir Kilat in {town}',
    body:
      'Heavy rain overwhelmed the drains in {town} overnight. 1,200 residents have moved to temporary relief centres (PPS). Cameras are already filming.',
    choices: [
      {
        label: 'Send state emergency aid now',
        cost: { treasury: 8 },
        effects: { treasury: -8, metrics: { happiness: 4 } },
        outcome:
          'Aid arrived within hours. Victims noticed, and so did the press. Fast relief buys trust, but it does not stop the next flood.',
      },
      {
        label: 'Wait for federal NADMA funds',
        effects: { capital: -3, metrics: { happiness: -6 }, ppk: 2 },
        outcome:
          'Federal money came, but four days later. PPK pages blamed "your people" for the delay. Waiting saves state money and costs you trust.',
      },
    ],
    didYouKnow:
      'NADMA (National Disaster Management Agency) coordinates disaster response at the federal level. States run their own relief operations and drainage works too.',
  },
  'developer-gift': {
    id: 'developer-gift', kind: 'temptation',
    title: 'A Generous Developer',
    body:
      'A property developer wants fast approval to convert forest reserve land near {town2}. His company has offered a RM 15 juta "contribution" to your party\'s welfare fund.',
    choices: [
      {
        label: 'Accept the contribution',
        effects: { treasury: 15, metrics: { corruption: 9, happiness: -2 }, ppk: 3 },
        outcome:
          'The money is in. So is a whistleblower\'s screenshot. Corruption rises, and PPK now has a story to spread.',
      },
      {
        label: 'Report it to SPRM (MACC)',
        effects: { capital: 4, metrics: { corruption: -3, gdpGrowth: -0.1 } },
        outcome:
          'SPRM opened an investigation. The developer moved his project to another state, so a little growth went with him. Your clean image got stronger.',
      },
    ],
    didYouKnow:
      'Land and forests are State List matters, so state governments approve land conversions. That makes land approval one of the biggest corruption risks at state level.',
  },
  'ppk-fake-news': {
    id: 'ppk-fake-news', kind: 'raid',
    title: 'PPK Raid: Fake News in {town2}',
    body:
      'PPK is spreading a viral video claiming your government will demolish a place of worship in {town2}. It is false, but it has 400,000 views and is climbing.',
    choices: [
      {
        label: 'Deploy fact-check unit',
        cost: { treasury: 3 },
        effects: { treasury: -3, ppk: -4, metrics: { happiness: 1 } },
        outcome:
          'Your unit posted the original planning documents within the hour. The video lost momentum. Quick, factual responses are your best defence.',
      },
      {
        label: 'Hold an interfaith town hall',
        cost: { capital: 6 },
        effects: { capital: -6, ppk: -6, metrics: { happiness: 3 } },
        outcome:
          'Community leaders from every faith stood with you on stage. Slower than a fact-check, but trust built face to face lasts longer.',
      },
      {
        label: 'Ignore it',
        effects: { ppk: 5, metrics: { happiness: -4 } },
        outcome:
          'The video kept spreading. Ignored rumours become "facts" for people who never see a correction.',
      },
    ],
    didYouKnow:
      'Race, religion and royalty (the "3R") are the most legally sensitive topics in Malaysian politics. Inflaming them can be prosecuted under the Sedition Act 1948.',
  },
};
