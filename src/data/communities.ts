// Communities. Community changes names, looks, family terms and the great-grandfather's
// history. It never changes stats, voters, choices or difficulty.
//
// Names and family terms are PLACEHOLDERS: have someone from each community check them,
// and check that no name matches a real public figure, before release.

export type Community = 'malay' | 'chinese' | 'indian' | 'iban' | 'kadazan';
export type Gender = 'm' | 'f';

export interface CommunityInfo {
  id: Community;
  label: string;
  /** The group shown in character creation. Other Bumiputera expands to Iban and Kadazan-Dusun. */
  group: 'malay' | 'chinese' | 'indian' | 'bumiputera';
  /** The great-grandfather who recorded the tape. */
  gg: string;
  /** What the player calls their father. */
  dad: string;
  /** Rival names by gender. */
  rival: Record<Gender, string>;
  /**
   * london: the great-grandfather took part in the 1956 London talks.
   * borneo: he took part in the 1962-63 talks that formed Malaysia, not the London talks.
   */
  history: 'london' | 'borneo';
  /** Base tones for the art. */
  skin: string;
  hair: string;
}

export const COMMUNITIES: Record<Community, CommunityInfo> = {
  malay: {
    id: 'malay', label: 'Malay', group: 'malay',
    gg: 'Tok Harun', dad: 'Ayah', rival: { m: 'Danial', f: 'Dania' },
    history: 'london', skin: '#b87f52', hair: '#241a14',
  },
  chinese: {
    id: 'chinese', label: 'Chinese', group: 'chinese',
    gg: 'Tai Gong Chong Wen', dad: 'Ba', rival: { m: 'Jun Wei', f: 'Jia Hui' },
    history: 'london', skin: '#dda877', hair: '#1d1712',
  },
  indian: {
    id: 'indian', label: 'Indian', group: 'indian',
    gg: 'Kollu Thatha Selvam', dad: 'Appa', rival: { m: 'Arvind', f: 'Priya' },
    history: 'london', skin: '#96603a', hair: '#171310',
  },
  iban: {
    id: 'iban', label: 'Iban', group: 'bumiputera',
    gg: 'Renggi', dad: 'Apai', rival: { m: 'Dennis', f: 'Stella' },
    history: 'borneo', skin: '#a9743f', hair: '#1c1410',
  },
  kadazan: {
    id: 'kadazan', label: 'Kadazan-Dusun', group: 'bumiputera',
    gg: 'Jaimin', dad: 'Tama', rival: { m: 'Ryan', f: 'Cindy' },
    history: 'borneo', skin: '#b07a4a', hair: '#20180f',
  },
};

export const COMMUNITY_LIST = Object.values(COMMUNITIES);

/** Character creation shows four groups; Other Bumiputera expands to the specific identities. */
export const COMMUNITY_GROUPS: { id: CommunityInfo['group']; label: string; options: Community[] }[] = [
  { id: 'malay', label: 'Malay', options: ['malay'] },
  { id: 'chinese', label: 'Chinese', options: ['chinese'] },
  { id: 'indian', label: 'Indian', options: ['indian'] },
  { id: 'bumiputera', label: 'Other Bumiputera', options: ['iban', 'kadazan'] },
];
