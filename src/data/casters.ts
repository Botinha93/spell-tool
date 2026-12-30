export interface CasterRank {
  rank: number;
  label: string;
  mp: number;
  fp: number;
  blurb: string;
}

/**
 * Magical Powers augment ranks (AwarUS, Arcane and Magic).
 * FP is the Sigil Capacity: maximum glyphs in one spell, and attuned slots.
 */
export const CASTER_RANKS: CasterRank[] = [
  {
    rank: 1,
    label: 'I · Initiate',
    mp: 6,
    fp: 2,
    blurb: 'Started studying the arcane arts very recently.',
  },
  {
    rank: 2,
    label: 'II · Apprentice',
    mp: 10,
    fp: 3,
    blurb: 'Possesses some knowledge of magic effects.',
  },
  {
    rank: 3,
    label: 'III · Mage',
    mp: 16,
    fp: 5,
    blurb: 'Has been practising the arcane arts for some time.',
  },
  {
    rank: 4,
    label: 'IV · Developed Mage',
    mp: 24,
    fp: 7,
    blurb: 'A seasoned caster with a deep reserve.',
  },
  {
    rank: 5,
    label: 'V · Archmage',
    mp: 34,
    fp: 9,
    blurb: 'Accumulated power and the freedom to draw on several Paths.',
  },
];

export const MAX_CIRCLE = 7;
export const MAX_MP = 250;
export const MAX_FP = 30;
