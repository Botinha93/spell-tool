/**
 * Sanity check: recompute the MP of every printed preset spell with the engine
 * and compare it to the value printed in the book (Arcane and Magic, Spell List).
 * Run with:  npx esbuild scripts/check-presets.ts --bundle --format=esm --platform=node --outfile=/tmp/check.mjs && node /tmp/check.mjs
 */
import { PRESET_SPELLS } from '../src/data/presets';
import { evaluateSpell } from '../src/engine/evaluate';
import type { CasterState, PlacedGlyph } from '../src/types';

const caster: CasterState = {
  rank: 5,
  mpPool: 99,
  sigilCapacity: 12,
  mode: 'attuned',
};

let failures = 0;

for (const preset of PRESET_SPELLS) {
  const placed: PlacedGlyph[] = preset.glyphs.map(([id, circle], i) => ({ uid: i + 1, id, circle }));
  const ev = evaluateSpell(placed, caster);
  const ok = ev.totalCost === preset.bookMp;
  if (!ok) failures += 1;
  const dice = ev.damage.map((d) => `${d.dice}d4 ${d.type}`).join(' + ') || '—';
  const flag = ok ? 'ok ' : 'BAD';
  const schoolOk = preset.school.includes('+') === ev.school.includes('+');
  console.log(
    `${flag} ${preset.name.padEnd(18)} book ${String(preset.bookMp).padStart(2)} mp · calc ${String(ev.totalCost).padStart(2)} mp · ` +
      `dice ${dice.padEnd(30)} · school ${ev.school.padEnd(30)} · glyphs ${ev.glyphCount}/12 · actions ${ev.actions}` +
      `${schoolOk ? '' : `  (printed school: ${preset.school})`}`,
  );
}

// A few spot checks of the rules themselves.
const fireBolt = PRESET_SPELLS.find((p) => p.id === 'fire-bolt')!;
const fb = evaluateSpell(
  fireBolt.glyphs.map(([id, circle], i) => ({ uid: i + 1, id, circle })),
  caster,
);
console.assert(fb.totalCost === 7, 'Fire Bolt is 7 MP');
console.assert(fb.actions === 2, 'Fire Bolt takes 2 actions');
console.assert(fb.damage[0]?.dice === 3, 'Fire Bolt deals 3d4');

const stacked = evaluateSpell(
  [
    { uid: 1, id: 'conjure', circle: 1 },
    { uid: 2, id: 'fire', circle: 1 },
    { uid: 3, id: 'conjure', circle: 1 },
    { uid: 4, id: 'fire', circle: 1 },
  ],
  caster,
);
console.assert(stacked.totalCost === 6, 'Stacked circle-1 fire costs 6 MP');
console.assert(stacked.damage[0]?.dice === 2, 'Stacked circle-1 fire deals 2d4');

const empty = evaluateSpell([], caster);
console.assert(!empty.valid, 'An empty spell is not valid');

const noVerb = evaluateSpell([{ uid: 1, id: 'fire', circle: 1 }], caster);
console.assert(!noVerb.valid, 'A spell without a Verb is not valid');

const force = evaluateSpell([{ uid: 1, id: 'move', circle: 2 }], caster);
console.assert(force.valid && force.pureForce, 'Pure force needs no Essence');

console.log(failures === 0 ? '\nAll preset MP values match the book.' : `\n${failures} preset(s) do not match.`);
process.exit(failures === 0 ? 0 : 1);
