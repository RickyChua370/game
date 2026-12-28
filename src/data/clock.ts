// The world clock: one tick is one quarter (3 months).
export const CLOCK = {
  /** Real seconds per quarter at 1× speed. Add ?tick=N to the URL to change it while testing. */
  tickSeconds: 45,
  speeds: [1, 2, 4] as const,
  startYear: 2026,
};

export type Speed = (typeof CLOCK.speeds)[number];

const MONTHS = ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'];

/** Quarter 0 is Jan–Mar of the start year. */
export function quarterName(q: number) {
  const year = CLOCK.startYear + Math.floor(q / 4);
  const n = (q % 4) + 1;
  return { year, n, months: MONTHS[q % 4], short: `Q${n} ${year}`, long: `${MONTHS[q % 4]} ${year}` };
}
