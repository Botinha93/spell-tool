import { glyphUrl } from '../assets/glyphs';
import { GLYPHS, KIND_BLURB, KIND_LABEL } from '../data/glyphs';
import { roman } from '../engine/scaling';
import type { GlyphKind } from '../types';
import type { AppState } from './state';

const ORDER: GlyphKind[] = ['verb', 'essence', 'shaping'];

function button(glyph: (typeof GLYPHS)[number], state: AppState): string {
  const price = glyph.cost * state.activeCircle;
  const tip = `${glyph.name} — base cost ${glyph.cost} MP, so ${price} MP in circle ${roman(state.activeCircle)}.\nCircle I: ${glyph.circle1}\n${glyph.lore}`;
  return `
    <button class="glyph-btn" data-glyph="${glyph.id}" draggable="true" title="${escapeAttr(tip)}"
            style="--glyph-colour:${glyph.color}">
      <img class="glyph-btn-art" src="${glyphUrl(glyph.id)}" alt="" draggable="false">
      <span class="glyph-btn-text">
        <span class="glyph-btn-name">${glyph.name}</span>
        <span class="glyph-btn-cost">${glyph.cost} MP × ${roman(state.activeCircle)} = ${price}</span>
      </span>
    </button>`;
}

export function escapeAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function renderPalette(state: AppState): string {
  const groups = ORDER.map((kind) => {
    const items = GLYPHS.filter((g) => g.kind === kind);
    return `
      <section class="palette-group">
        <header class="palette-head">
          <h3>${KIND_LABEL[kind]}</h3>
          <p>${KIND_BLURB[kind]}</p>
        </header>
        <div class="glyph-grid">${items.map((g) => button(g, state)).join('')}</div>
      </section>`;
  }).join('');

  return `
    <div class="palette-hint">
      <span>Click a glyph to add it to <strong>circle ${roman(state.activeCircle)}</strong>, or drag it onto any ring.</span>
    </div>
    ${groups}`;
}
