import type { EssenceId, GlyphDef, GlyphKind } from '../types';

export const KIND_LABEL: Record<GlyphKind, string> = {
  verb: 'Verbs',
  essence: 'Essences',
  shaping: 'Shaping',
};

export const KIND_BLURB: Record<GlyphKind, string> = {
  verb: 'What the magic does.',
  essence: 'What the magic is made of.',
  shaping: 'How the spell behaves.',
};

/**
 * The 24 glyphs of the Glyph Catalog (AwarUS, Arcane and Magic, §8.8).
 * Cost is the circle-1 base cost; everything else follows the Scaling Rule.
 */
export const GLYPHS: GlyphDef[] = [
  // ---------------------------------------------------------------- Verbs ---
  {
    id: 'conjure',
    name: 'Conjure',
    kind: 'verb',
    cost: 2,
    color: '#4A3C22',
    circle1: 'Manifests the paired essence; if offensive, deals 1d4 of its damage type.',
    lore: 'The first word of making: essence is called out of the Weave and given form.',
  },
  {
    id: 'bind',
    name: 'Bind',
    kind: 'verb',
    cost: 2,
    color: '#4A3C22',
    circle1: 'Restrains or commands a target or element — opposed test against the relevant attribute at value 4.',
    lore: 'A word of law. What is named must obey.',
  },
  {
    id: 'warp',
    name: 'Warp',
    kind: 'verb',
    cost: 2,
    color: '#4A3C22',
    circle1: 'Changes state or form; 1d4 indirect damage if harmful.',
    lore: 'Nothing is fixed. The warp asks the world to remember it was something else.',
  },
  {
    id: 'mend',
    name: 'Mend',
    kind: 'verb',
    cost: 2,
    color: '#4A3C22',
    circle1: 'Restores 2 HP (with Flesh) or repairs an object.',
    lore: 'The word that remembers how a thing was whole.',
  },
  {
    id: 'ward',
    name: 'Ward',
    kind: 'verb',
    cost: 2,
    color: '#4A3C22',
    circle1: 'Absorbs PI 1 of the paired essence.',
    lore: 'A circle within a circle, turning harm aside.',
  },
  {
    id: 'move',
    name: 'Move',
    kind: 'verb',
    cost: 1,
    color: '#4A3C22',
    circle1: 'Shoves or lifts up to 25 kg (pure force if used without an essence).',
    lore: 'The hand that is not there.',
  },
  {
    id: 'sense',
    name: 'Sense',
    kind: 'verb',
    cost: 1,
    color: '#4A3C22',
    circle1: 'Perceives through the essence up to 2 m, no roll needed.',
    lore: 'An eye opened in the element itself.',
  },
  // Essences are appended below.
];

GLYPHS.push(
  // ------------------------------------------------------------- Essences ---
  {
    id: 'fire',
    name: 'Fire',
    kind: 'essence',
    cost: 1,
    essence: 'fire',
    color: '#B5433A',
    circle1: '1d4 fire damage, light.',
    lore: 'Heat, hunger and the first light.',
  },
  {
    id: 'water',
    name: 'Water',
    kind: 'essence',
    cost: 1,
    essence: 'water',
    color: '#2F7D8C',
    circle1: '1d4 impact damage, wet, suffocation.',
    lore: 'The patient tide and the held breath.',
  },
  {
    id: 'air',
    name: 'Air',
    kind: 'essence',
    cost: 1,
    essence: 'air',
    color: '#8A8F5C',
    circle1: '1d4 cutting damage, sound.',
    lore: 'The edge of the wind and the voice of thunder.',
  },
  {
    id: 'earth',
    name: 'Earth',
    kind: 'essence',
    cost: 1,
    essence: 'earth',
    color: '#7A5C3A',
    circle1: '1d4 physical damage, stone.',
    lore: 'Weight, patience and the bones of the world.',
  },
  {
    id: 'flesh',
    name: 'Flesh',
    kind: 'essence',
    cost: 1,
    essence: 'flesh',
    color: '#9C5A6B',
    circle1: 'No damage alone — healing, mind and body.',
    lore: 'The living clay that remembers its shape.',
  },
  {
    id: 'spirit',
    name: 'Spirit',
    kind: 'essence',
    cost: 1,
    essence: 'spirit',
    color: '#6B6A9C',
    circle1: 'No damage alone — ethereal and decay.',
    lore: 'What lingers when the breath is gone.',
  },
  {
    id: 'weave',
    name: 'Weave',
    kind: 'essence',
    cost: 2,
    essence: 'weave',
    color: '#7D5A9C',
    circle1: '1d4 psychic damage, magic and portals.',
    lore: 'The threads beneath everything — the caster’s own craft.',
  },
);

GLYPHS.push(
  // -------------------------------------------------------------- Shaping ---
  {
    id: 'reach',
    name: 'Reach',
    kind: 'shaping',
    cost: 1,
    color: '#5A5140',
    circle1: 'Range of 2 m (about 6.6 ft).',
    lore: 'Let the circle touch what your hand cannot.',
  },
  {
    id: 'spread',
    name: 'Spread',
    kind: 'shaping',
    cost: 2,
    color: '#5A5140',
    circle1: '1 m radius burst.',
    lore: 'Widen the word into a ring.',
  },
  {
    id: 'chain',
    name: 'Chain',
    kind: 'shaping',
    cost: 1,
    color: '#5A5140',
    circle1: '+1 target.',
    lore: 'One word, many ears.',
  },
  {
    id: 'linger',
    name: 'Linger',
    kind: 'shaping',
    cost: 1,
    color: '#5A5140',
    circle1: 'Lasts 2 rounds.',
    lore: 'Bid the magic stay.',
  },
  {
    id: 'amplify',
    name: 'Amplify',
    kind: 'shaping',
    cost: 2,
    color: '#5A5140',
    circle1: 'One glyph counts as 1 circle higher, for effect only.',
    lore: 'Press the circle deeper without paying its depth.',
  },
  {
    id: 'pierce',
    name: 'Pierce',
    kind: 'shaping',
    cost: 2,
    color: '#5A5140',
    circle1: 'Reduces the target’s Protection by 1.',
    lore: 'Slip between the plates.',
  },
  {
    id: 'anchor',
    name: 'Anchor',
    kind: 'shaping',
    cost: 2,
    color: '#5A5140',
    circle1: 'No concentration needed to keep the spell active.',
    lore: 'Nail the weave in place.',
  },
  {
    id: 'delay',
    name: 'Delay',
    kind: 'shaping',
    cost: 1,
    color: '#5A5140',
    circle1: 'The spell is held and triggers on a named condition.',
    lore: 'A word waiting on its cue.',
  },
  {
    id: 'hasten',
    name: 'Hasten',
    kind: 'shaping',
    cost: 2,
    color: '#5A5140',
    circle1: '−1 cast action (minimum 1).',
    lore: 'Cut the time short.',
  },
  {
    id: 'veil',
    name: 'Veil',
    kind: 'shaping',
    cost: 2,
    color: '#5A5140',
    circle1: 'No visible or audible sign of casting.',
    lore: 'The weave draws no attention.',
  },
);

export const GLYPH_MAP: Record<string, GlyphDef> = Object.fromEntries(
  GLYPHS.map((g) => [g.id, g]),
);

export const ESSENCE_LABEL: Record<EssenceId, string> = {
  fire: 'Fire',
  water: 'Water',
  air: 'Air',
  earth: 'Earth',
  flesh: 'Flesh',
  spirit: 'Spirit',
  weave: 'Weave',
};

/** Damage type granted by each essence at circle 1, or null for no damage alone. */
export const ESSENCE_DAMAGE: Record<EssenceId, { type: string; label: string } | null> = {
  fire: { type: 'fire', label: 'Fire damage' },
  water: { type: 'impact', label: 'Impact damage' },
  air: { type: 'cutting', label: 'Cutting damage' },
  earth: { type: 'physical', label: 'Physical damage' },
  flesh: null,
  spirit: null,
  weave: { type: 'psychic', label: 'Psychic damage' },
};

/** A one-line descriptor of what each essence contributes. */
export const ESSENCE_TRAITS: Record<EssenceId, string> = {
  fire: 'light',
  water: 'wet, suffocation',
  air: 'sound',
  earth: 'stone',
  flesh: 'healing, mind & body',
  spirit: 'ethereal, decay',
  weave: 'magic & portals',
};

export const ESSENCE_ORDER: EssenceId[] = [
  'fire',
  'water',
  'air',
  'earth',
  'flesh',
  'spirit',
  'weave',
];
