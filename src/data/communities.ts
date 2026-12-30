// Communities. Community changes the great-grandfather's name, the rival's suggested name and how
// characters look. It never changes stats, voters, choices or difficulty. The father is always
// "Father" in English and "Ayah" in Bahasa Malaysia.
//
// Names are PLACEHOLDERS: have someone from each community check them,
// and check that no name matches a real public figure, before release.

export type Community = 'malay' | 'chinese' | 'indian' | 'iban' | 'kadazan';
export type Gender = 'm' | 'f';

export interface CommunityInfo {
  id: Community;
  label: string;
  /** The group shown in character creation. Other Bumiputera expands to Iban and Kadazan-Dusun. */
  group: 'malay' | 'chinese' | 'indian' | 'bumiputera';
  /** The great-grandfather who recorded the tape. Every great-grandfather took part in the 1962-63 Malaysia talks. */
  gg: string;
  /** The rival's suggested name. The player can change it when the rival first appears. The rival is always a man. */
  rival: string;
  /** Base tones for the art. */
  skin: string;
  hair: string;
}

export const COMMUNITIES: Record<Community, CommunityInfo> = {
  malay: {
    id: 'malay', label: 'Malay', group: 'malay',
    gg: 'Tok Harun', rival: 'Danial',
    skin: '#b87f52', hair: '#241a14',
  },
  chinese: {
    id: 'chinese', label: 'Chinese', group: 'chinese',
    gg: 'Soon Huat', rival: 'Jun Wei',
    skin: '#dda877', hair: '#1d1712',
  },
  indian: {
    id: 'indian', label: 'Indian', group: 'indian',
    gg: 'Siva', rival: 'Arvind',
    skin: '#96603a', hair: '#171310',
  },
  iban: {
    id: 'iban', label: 'Iban', group: 'bumiputera',
    gg: 'Renggi', rival: 'Dennis',
    skin: '#a9743f', hair: '#1c1410',
  },
  kadazan: {
    id: 'kadazan', label: 'Kadazan-Dusun', group: 'bumiputera',
    gg: 'Jaimin', rival: 'Ryan',
    skin: '#b07a4a', hair: '#20180f',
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
