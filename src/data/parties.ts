// The five fictional parties. The player picks one as the party Dad founded and may rename it.
// The other four are computer-run. Check every name and logo against the official party
// register (ROS) before release.

export type PartyId = 'jambatan' | 'tunas' | 'akar' | 'pelita' | 'benteng';

export interface Party {
  id: PartyId;
  name: string;
  /** One letter on the logo. */
  short: string;
  color: string;
  colorDark: string;
  /** What the party stands for. */
  standsFor: string;
}

export const PARTIES: Record<PartyId, Party> = {
  jambatan: {
    id: 'jambatan', name: 'Parti Jambatan', short: 'J', color: '#e2672e', colorDark: '#a03f12',
    standsFor: 'Unity and fairness between communities and regions',
  },
  tunas: {
    id: 'tunas', name: 'Parti Tunas', short: 'T', color: '#37a05c', colorDark: '#1f6b3a',
    standsFor: 'Young people, jobs and new industries',
  },
  akar: {
    id: 'akar', name: 'Parti Akar', short: 'A', color: '#d9a428', colorDark: '#8f6a12',
    standsFor: 'Villages, farmers and local services',
  },
  pelita: {
    id: 'pelita', name: 'Parti Pelita', short: 'P', color: '#2f7fc4', colorDark: '#1c5286',
    standsFor: 'Education and clean government',
  },
  benteng: {
    id: 'benteng', name: 'Parti Benteng', short: 'B', color: '#5a6b8c', colorDark: '#39445c',
    standsFor: 'Stability, security and careful spending',
  },
};

export const PARTY_LIST = Object.values(PARTIES);

/** The main enemy. Fully fictional and tied to no community; it stirs every community against the others. */
export const PPK = {
  name: 'Parti Perkauman & Keagamaan',
  short: 'PPK',
  color: '#3a1d4a',
  accent: '#ff3d6e',
};
