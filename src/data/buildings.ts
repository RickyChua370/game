// Who can build what follows the Ninth Schedule of the Federal Constitution:
// List I (Federal), List II (State), List III (Concurrent).
export type Jurisdiction = 'state' | 'concurrent' | 'federal';

export interface BuildingDef {
  id: string;
  name: string;
  jurisdiction: Jurisdiction;
  cost: number; // RM juta
  effect: string;
  unlockLevel: number;
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'pbt', name: 'Local Council Office (PBT)', jurisdiction: 'state', cost: 20,
    effect: '+Happiness, fixes potholes and drains faster', unlockLevel: 2,
  },
  {
    id: 'water', name: 'Water Treatment Plant', jurisdiction: 'state', cost: 60,
    effect: '+Happiness, fewer water disruptions', unlockLevel: 3,
  },
  {
    id: 'housing', name: 'Affordable Housing Scheme', jurisdiction: 'state', cost: 45,
    effect: '+Happiness, −Cost of living', unlockLevel: 3,
  },
  {
    id: 'industrial', name: 'Industrial Park', jurisdiction: 'state', cost: 80,
    effect: '+GDP, −Unemployment, −Happiness nearby', unlockLevel: 3,
  },
  {
    id: 'flood', name: 'Flood Retention Pond', jurisdiction: 'concurrent', cost: 35,
    effect: 'Reduces flood event damage', unlockLevel: 3,
  },
  {
    id: 'hospital', name: 'Hospital', jurisdiction: 'federal', cost: 300,
    effect: 'Health is on the Federal List (Ministry of Health)', unlockLevel: 8,
  },
  {
    id: 'school', name: 'National School', jurisdiction: 'federal', cost: 120,
    effect: 'Education is on the Federal List (Ministry of Education)', unlockLevel: 8,
  },
];
