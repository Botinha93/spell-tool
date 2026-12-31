import { glyphUrl } from '../assets/glyphs';
import { GLYPHS, KIND_BLURB, KIND_LABEL } from '../data/glyphs';
import { roman } from '../engine/scaling';
import type { GlyphKind } from '../types';
import type { AppState } from './state';

const ORDER: GlyphKind[] = ['verb', 'essence', 'shaping'];

function button(glyph: (typeof GLYPHS)[number], state: AppState): string {
  const price = glyph.cost * state.activeCircle;
  return `
    <button class="glyph-btn" data-glyph="${glyph.id}" draggable="true"
            data-tip="${glyph.id}" data-tip-circle="${state.activeCircle}"
            style="--glyph-colour:${glyph.color}">
      <img class="glyph-btn-art" src="${glyphUrl(glyph.id)}" alt="" draggable="false">
      <span class="glyph-btn-text">
        <span class="glyph-btn-name">${glyph.name}</span>
        <span class="glyph-btn-cost">${glyph.cost} MP × ${roman(state.activeCircle)} = ${price}</span>
      </span>
    </button>`;
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function renderPalette(state: AppState, known?:(id:string)=>boolean): string {
  const groups = ORDER.map((kind) => {
    const items = GLYPHS.filter((g) => g.kind === kind && (!known||known(g.id)));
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
