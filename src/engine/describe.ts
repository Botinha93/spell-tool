/**
 * Prose for the Weave Forge: what a single glyph does at a given circle, and
 * what a whole weave reads like once it is put into words.
 *
 * Everything here is derived from the Evaluation — no state, no DOM — so the
 * same text can feed the sheet, the library cards, the hover cards and the
 * copied spell card. Numbers follow the same Scaling Rule as the engine:
 * effect multiplier n(n+1)/2, MP cost base × circle.
 */
import { ESSENCE_DAMAGE, ESSENCE_LABEL } from '../data/glyphs';
import type { Evaluation, GlyphDef } from '../types';
import { d4, effectMult, plural, roman } from './scaling';

/* ------------------------------------------------------------------ wording */

function listJoin(parts: string[]): string {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

const lowerFirst = (text: string): string => (text ? text[0].toLowerCase() + text.slice(1) : text);
const stripPeriod = (text: string): string => text.replace(/\.\s*$/, '');

/* ------------------------------------------------------ one glyph, one circle */

export interface GlyphScale {
  /** What the glyph does in this circle, e.g. "3d4 fire damage". Null for flags. */
  at: string | null;
  /** MP cost in this circle: base cost × circle. */
  cost: number;
  /** Effect multiplier for this circle. */
  mult: number;
}

/** The scaled effect of a single glyph placed in `circle`. */
export function glyphEffectAt(def: GlyphDef, circle: number): string | null {
  const m = effectMult(circle);
  switch (def.id) {
    case 'conjure':
      return `Deals ${d4(m)} with the paired essence`;
    case 'bind':
      return `Opposed value ${m * 4}`;
    case 'warp':
      return `${d4(m)} indirect damage if harmful`;
    case 'mend':
      return `Restores ${m * 2} HP with Flesh`;
    case 'ward':
      return `Absorbs PI ${m}`;
    case 'move':
      return `Shoves or lifts ${m * 25} kg`;
    case 'sense':
      return `Perceives up to ${m * 2} m through the essence`;
    case 'reach':
      return `Range ${m * 2} m`;
    case 'spread':
      return `${m} m radius`;
    case 'chain':
      return `+${plural(m, 'target')}`;
    case 'linger':
      return `Lasts ${plural(m * 2, 'round')}`;
    case 'amplify':
      return `+${plural(circle, 'effective circle')}`;
    case 'pierce':
      return `−${m} Protection`;
    case 'hasten':
      return `−${plural(m, 'cast action')} (minimum 1)`;
    default:
      break;
  }
  if (def.kind === 'essence' && def.essence) {
    const damage = ESSENCE_DAMAGE[def.essence];
    if (damage) return `${d4(m)} ${damage.type} damage`;
  }
  return null;
}

export function glyphScale(def: GlyphDef, circle: number): GlyphScale {
  return { at: glyphEffectAt(def, circle), cost: def.cost * circle, mult: effectMult(circle) };
}

/* ------------------------------------------------------------ the whole weave */

/** One verb phrase per Verb, each taking the essence word (or "it" for a second verb). */
const VERB_PHRASE: Record<string, (essence: string) => string> = {
  conjure: (e) => `conjures ${e}`,
  bind: (e) => `binds the target with ${e}`,
  warp: (e) => `reshapes the target with ${e}`,
  mend: (e) => `mends with ${e}`,
  ward: (e) => `wraps the target in a ward of ${e}`,
  move: (e) => `moves the target with ${e}`,
  sense: (e) => `looks through ${e}`,
};

/** The weave, sentence by sentence. An empty circle gives a single nudge. */
export function spellSentences(ev: Evaluation): string[] {
  if (ev.glyphCount === 0) {
    return ['An empty circle. Pick glyphs from the palette and the weave will write itself.'];
  }

  const out: string[] = [];
  const steps = (id: string): number =>
    ev.breakdown.filter((row) => row.id === id).reduce((sum, row) => sum + row.multiplier, 0);
  const has = (id: string): boolean => ev.breakdown.some((row) => row.id === id);

  /* ---- what the spell is made of */
  const essenceWord = ev.fusions.length > 0
    ? ev.fusions[0].name.toLowerCase()
    : ev.essenceIds.length > 0
      ? listJoin(ev.essenceIds.map((id) => ESSENCE_LABEL[id].toLowerCase()))
      : ev.pureForce
        ? 'pure force'
        : 'raw magic';

  const verbIds = [...new Set(ev.verbIds)];
  const phrases = verbIds
    .map((id, i) => {
      const phrase = VERB_PHRASE[id];
      return phrase ? phrase(i === 0 ? essenceWord : 'it') : '';
    })
    .filter(Boolean);
  if (phrases.length === 0) phrases.push(`weaves ${essenceWord}`);

  /* ---- where it goes and who it touches */
  const targets = 1 + steps('chain');
  const spread = steps('spread');
  const reach = parseFloat(ev.effects.find(e=>e.label==='Range')?.value||'0')||0;
  const senseOnly = verbIds.length === 1 && verbIds[0] === 'sense';
  const reachBits: string[] = [];
  if (targets > 1) reachBits.push(`shared between ${targets} targets`);
  if (spread > 0) reachBits.push(`bursting across a ${spread} m radius`);
  if (reach > 0 && !senseOnly) reachBits.push(`reaching up to ${reach} m`);
  if (reachBits.length === 0 && !senseOnly) reachBits.push('at a touch');

  out.push(`The caster ${listJoin(phrases)}${reachBits.length > 0 ? `, ${listJoin(reachBits)}` : ''}.`);

  /* ---- compound essences */
  for (const fusion of ev.fusions) {
    out.push(`The essences fuse into ${fusion.name} — ${lowerFirst(stripPeriod(fusion.note))}.`);
  }

  /* ---- damage */
  if (ev.damage.length > 0) {
    const parts = ev.damage.map((d) => `${ev.maxed?d.dice*4:d.dice+'d4'} ${d.type} damage`);
    const each = targets > 1 ? ' to each target' : '';
    out.push(`It deals ${listJoin(parts)}${each}.`);
  }

  /* ---- what else it does */
  const ward = steps('ward');
  if (ward > 0) out.push(`It absorbs PI ${ward} of ${essenceWord} damage.`);

  const mend = steps('mend');
  if (mend > 0) {
    out.push(ev.essenceIds.includes('flesh')
      ? `It restores ${mend * 2} HP.`
      : 'It repairs an object rather than healing a body.');
  }

  const bind = steps('bind');
  if (bind > 0) out.push(`A resisting target opposes the weave at value ${bind * 4}.`);

  const move = steps('move');
  if (move > 0) out.push(`It shoves or lifts up to ${move * 25} kg.`);

  const sense = steps('sense');
  if (sense > 0) out.push(`It perceives through the essence up to ${sense * 2} m away, with no roll.`);

  const pierce = steps('pierce');
  if (pierce > 0) out.push(`It cuts through ${plural(pierce, 'point')} of Protection.`);

  if (has('warp') && !has('conjure')) {
    out.push(`A harmful change deals ${d4(steps('warp'))} indirect damage.`);
  }

  /* ---- how long it lasts */
  const linger = parseFloat(ev.effects.find(e=>e.label==='Duration')?.value||'0')/2;
  if (linger > 0) out.push(`The weave lasts ${plural(linger * 2, 'round')}.`);
  if (has('delay')) out.push('It waits, and triggers when the condition named at casting is met.');
  if (has('anchor')) out.push('It holds without concentration.');

  /* ---- shaping flags */
  if (has('veil')||ev.effects.some(e=>e.label==='Veil')) out.push('It leaves no visible or audible sign.');
  if (ev.casting.hastenReduction > 0) out.push('Hasten shortens the casting time.');

  const amplified = ev.breakdown.filter((row) => row.amplified > 0);
  if (amplified.length > 0) {
    const row = amplified[0];
    out.push(`Amplify lifts ${row.name} to circle ${roman(row.circle + row.amplified)}, for effect only.`);
  }

  /* ---- the price */
  const cost = `Casting it takes ${plural(ev.actions, 'action')} and draws ${ev.totalCost} MP.`;
  if (ev.casting.mode === 'improvised') {
    out.push(`${cost} Improvised magic costs one action more than an attuned weave.`);
  } else if (ev.casting.mode === 'ritual' && ev.casting.modeActions > 0) {
    out.push(`${cost} As a ritual, the ${plural(ev.casting.modeActions, 'glyph')} beyond Sigil Capacity add ${plural(ev.casting.modeActions, 'action')}.`);
  } else {
    out.push(cost);
  }

  return out;
}

/** The full paragraph shown in the sheet and the copied spell card. */
export function describeSpell(ev: Evaluation): string {
  return spellSentences(ev).join(' ');
}

/** Opening sentence plus the damage line, for tight spaces such as library cards. */
export function describeSpellShort(ev: Evaluation): string {
  const sentences = spellSentences(ev);
  if (sentences.length <= 1) return sentences.join(' ');
  const damage = sentences.find((s) => s.startsWith('It deals'));
  return damage ? `${sentences[0]} ${damage}` : sentences[0];
}
