import { glyphUrl } from '../assets/glyphs';
import { GLYPH_MAP } from '../data/glyphs';
import { glyphScale } from '../engine/describe';
import { roman } from '../engine/scaling';
import type { GlyphKind } from '../types';
import { escapeHtml } from './palette';

const KIND_WORD: Record<GlyphKind, string> = {
  verb: 'Verb',
  essence: 'Essence',
  shaping: 'Shaping',
};

/**
 * The hover card for one glyph in one circle: what the circle buys, what the
 * catalog says at circle I, and the flavour line underneath.
 */
export function renderGlyphTip(id: string, circle: number): string {
  const def = GLYPH_MAP[id];
  if (!def) return '';
  const scale = glyphScale(def, circle);
  return `
    <div class="tip-head" style="--glyph-colour:${def.color}">
      <img class="tip-art" src="${glyphUrl(def.id)}" alt="">
      <span class="tip-title">
        <b class="tip-name">${escapeHtml(def.name)}</b>
        <span class="tip-kind">${KIND_WORD[def.kind]} · circle ${roman(circle)}</span>
      </span>
      <span class="tip-cost">${scale.cost} MP<em>${def.cost} × ${circle}</em></span>
    </div>
    ${scale.at
      ? `<p class="tip-at"><b>In circle ${roman(circle)}</b> ${escapeHtml(scale.at)} <em>×${scale.mult}</em></p>`
      : ''}
    <p class="tip-base"><b>Circle I</b> ${escapeHtml(def.circle1)}</p>
    <p class="tip-lore">${escapeHtml(def.lore)}</p>`;
}
