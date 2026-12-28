// The ten levels, from the project brief. Party HQ is the "Townhall".
// Levels are earned by finishing goals, never by waiting.
export interface HqLevel {
  level: number;
  title: string;
  role: string;
  chapter: string;
  newMetrics: string[];
  newResource: string;
  lesson: string;
  /** Most money the party can hold at this level, RM million. */
  storageCap: number;
}

export const HQ_LEVELS: HqLevel[] = [
  { level: 1, title: 'Party Branch', role: 'Party Branch leader', chapter: 'Introduction', newMetrics: ['Happiness'], newResource: 'Funds, Contractors', lesson: "You can't fix everything at once", storageCap: 1 },
  { level: 2, title: 'Division Office', role: 'ADUN', chapter: 'Introduction', newMetrics: ['Corruption', 'PPK influence'], newResource: 'Political Capital', lesson: 'Shortcuts and rumours cost trust', storageCap: 120 },
  { level: 3, title: 'State HQ', role: 'Menteri Besar / Premier / Chief Minister', chapter: 'Chapter 1: First state term', newMetrics: ['Seats', 'Regional signature metric'], newResource: 'Land', lesson: 'Policies win or lose seats', storageCap: 300 },
  { level: 4, title: 'Regional HQ', role: 'Party Vice-President', chapter: 'Chapter 2: Expand', newMetrics: ['Jobs'], newResource: 'Partner support', lesson: 'You need allies', storageCap: 600 },
  { level: 5, title: 'Coalition Council', role: 'Coalition Leader', chapter: 'Chapter 2: Expand', newMetrics: ['Cost of living', 'Economy'], newResource: 'Skilled workers', lesson: 'Growth and prices pull against each other', storageCap: 1200 },
  { level: 6, title: 'National Campaign HQ', role: 'Party President', chapter: 'Chapter 2: Expand', newMetrics: ['Social cohesion'], newResource: 'Media reach', lesson: 'Winning votes can divide people', storageCap: 2500 },
  { level: 7, title: 'Parliamentary Bloc', role: 'Parliamentary leader', chapter: 'Chapter 3: Win Putrajaya', newMetrics: ['Debt'], newResource: 'Borrowing room', lesson: 'Spending today costs you later', storageCap: 5000 },
  { level: 8, title: 'Federal Ministries', role: 'Senior Minister', chapter: 'Chapter 3: Win Putrajaya', newMetrics: ['Public services'], newResource: 'Civil service', lesson: 'Federal and state powers differ', storageCap: 10000 },
  { level: 9, title: 'Putrajaya', role: 'Prime Minister', chapter: 'Chapter 3: Win Putrajaya', newMetrics: ['Ringgit'], newResource: 'Oil dividends', lesson: 'The world affects your choices', storageCap: 25000 },
  { level: 10, title: 'Wawasan 2050', role: 'Nation builder', chapter: 'Chapter 4: Transform the nation', newMetrics: ['Environment'], newResource: 'Technology', lesson: 'Think a generation ahead', storageCap: 60000 },
];
