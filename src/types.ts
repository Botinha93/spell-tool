export type GlyphKind = 'verb' | 'essence' | 'shaping';

export type EssenceId = 'fire' | 'water' | 'air' | 'earth' | 'flesh' | 'spirit' | 'weave';

export type CastMode = 'attuned' | 'improvised' | 'ritual';

export interface GlyphDef {
  id: string;
  name: string;
  kind: GlyphKind;
  /** Base MP cost at circle 1. */
  cost: number;
  /** Present on Essence glyphs only. */
  essence?: EssenceId;
  /** Accent colour inherited from the glyph medallion. */
  color: string;
  /** Circle 1 effect, straight from the Glyph Catalog. */
  circle1: string;
  /** Short flavour line. */
  lore: string;
}

export interface PlacedGlyph {
  uid: number;
  id: string;
  circle: number;
}

export interface CasterState {
  /** 1-5 matches the Magical Powers augment ranks; 0 = custom. */
  rank: number;
  mpPool: number;
  sigilCapacity: number;
  mode: CastMode;
}

export type IssueSeverity = 'error' | 'warn' | 'note';

export interface Issue {
  severity: IssueSeverity;
  text: string;
}

export type EffectTone = 'default' | 'danger' | 'good' | 'magic';

export interface EffectLine {
  label: string;
  value: string;
  detail?: string;
  tone?: EffectTone;
}

export interface DamageBlock {
  /** e.g. "Fire damage" or "Ice (cutting) damage" */
  label: string;
  dice: number;
  /** Damage type word, e.g. "fire", "ice", "lightning". */
  type: string;
  detail: string;
}

export interface FusionInfo {
  name: string;
  parts: EssenceId[];
  damageType: string | null;
  note: string;
}

export interface BreakdownRow {
  uid: number;
  id: string;
  name: string;
  kind: GlyphKind;
  color: string;
  circle: number;
  baseCost: number;
  cost: number;
  multiplier: number;
  /** Amplify bonus applied to this glyph, if it is the primary effect glyph. */
  amplified: number;
}

export interface CastingMath {
  /** Which casting mode the numbers were worked out for. */
  mode: CastMode;
  /** 1 base action + 1 per Shaping glyph. */
  baseActions: number;
  shapingCount: number;
  hastenReduction: number;
  modeActions: number;
  modeNote: string;
}

export interface Evaluation {
  maxed?:boolean;
  resource?:string;
  items: (PlacedGlyph & { def: GlyphDef })[];
  glyphCount: number;
  totalCost: number;
  maxCircle: number;
  actions: number;
  casting: CastingMath;
  hasVerb: boolean;
  hasEssence: boolean;
  pureForce: boolean;
  damage: DamageBlock[];
  effects: EffectLine[];
  fusion: FusionInfo | null;
  fusions: FusionInfo[];
  issues: Issue[];
  valid: boolean;
  breakdown: BreakdownRow[];
  school: string;
  /** Accent colour of the dominant essence for the circle aura. */
  aura: string;
  verbIds: string[];
  essenceIds: EssenceId[];
  shapingIds: string[];
}

export interface PresetSpell {
  id: string;
  name: string;
  school: string;
  bookMp: number;
  glyphs: [string, number][];
  effect: string;
}

export interface SavedSpell {
  id: string;
  name: string;
  placed: PlacedGlyph[];
  caster: Pick<CasterState, 'mpPool' | 'sigilCapacity' | 'mode'>;
  savedAt: number;
}
