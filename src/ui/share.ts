import { describeSpell } from '../engine/describe';
import { roman } from '../engine/scaling';
import type { Evaluation } from '../types';
import type { AppState } from './state';

/** A plain-text spell card, ready for a character sheet, chat or forum post. */
export function spellText(ev: Evaluation, state: AppState): string {
  const title = state.name.trim() || 'Unnamed weave';
  const mode = state.caster.mode === 'attuned'
    ? 'Attuned'
    : state.caster.mode === 'improvised'
      ? 'Improvised'
      : 'Ritual';

  const glyphs = ev.breakdown
    .map((r) => `${r.name} (circle ${roman(r.circle)}, ${r.cost} MP)`)
    .join(', ');

  const lines: string[] = [];
  lines.push(`${title} — ${ev.school}`);
  lines.push(`${ev.totalCost} MP of ${state.caster.mpPool} · ${ev.glyphCount} of ${state.caster.sigilCapacity} sigils · ${ev.actions} action${ev.actions === 1 ? '' : 's'} (${mode})`);
  lines.push('');
  lines.push(`Glyphs: ${glyphs || 'none'}`);
  lines.push('');
  lines.push(describeSpell(ev));
  if (ev.damage.length > 0) {
    lines.push('');
    lines.push('Damage:');
    for (const d of ev.damage) lines.push(`  • ${ev.maxed?d.dice*4:d.dice+'d4'} ${d.label} — ${d.detail}`);
  }
  if (ev.fusions.length > 0) {
    lines.push('');
    lines.push(`Compound essence: ${ev.fusions.map((f) => `${f.name} (${f.note})`).join('; ')}`);
  }
  lines.push('');
  lines.push('Effects:');
  for (const e of ev.effects) {
    lines.push(`  • ${e.label}: ${e.value}${e.detail ? ` — ${e.detail}` : ''}`);
  }
  if (ev.issues.length > 0) {
    lines.push('');
    lines.push('Rules check:');
    for (const i of ev.issues) lines.push(`  • [${i.severity}] ${i.text}`);
  }
  lines.push('');
  lines.push('Built with Weave Forge — AwarUS arcane spell builder.');
  const card=lines.join('\n');
  return ev.resource==='Faith'?card.replace(/\bMP\b/g,'Faith'):ev.resource==='uses'?card.replace(/^0 MP of .*$/m,'Pact • one use'):card;
}
