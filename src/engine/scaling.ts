/** Circles and the Scaling Rule (AwarUS, Arcane and Magic, §8.3). */

/** Effect multiplier for a glyph placed in circle n: 1, 3, 6, 10, 15, 21… */
export const effectMult = (circle: number): number => (circle * (circle + 1)) / 2;

/** MP cost of a glyph placed in circle n. */
export const costOf = (baseCost: number, circle: number): number => baseCost * circle;

export const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const roman = (n: number): string => ROMAN[n] ?? String(n);

export const d4 = (n: number): string => `${n}d4`;

/** 1 -> "a", 2 -> "2", used for compact sentences. */
export const plural = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
