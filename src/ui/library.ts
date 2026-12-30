import { PRESET_SPELLS } from '../data/presets';
import { GLYPH_MAP } from '../data/glyphs';
import { describeSpellShort } from '../engine/describe';
import { evaluateSpell } from '../engine/evaluate';
import { roman } from '../engine/scaling';
import type { PresetSpell, SavedSpell } from '../types';
import type { AppState } from './state';
import { escapeHtml } from './palette';

function glyphList(preset: PresetSpell): string {
  return preset.glyphs
    .map(([id, circle]) => `${GLYPH_MAP[id]?.name ?? id} ${roman(circle)}`)
    .join(' · ');
}

function presetCard(preset: PresetSpell): string {
  return `
    <button class="preset" data-preset="${preset.id}">
      <span class="preset-top">
        <b class="preset-name">${escapeHtml(preset.name)}</b>
        <span class="preset-mp">${preset.bookMp} MP</span>
      </span>
      <span class="preset-school">${escapeHtml(preset.school)}</span>
      <span class="preset-glyphs">${escapeHtml(glyphList(preset))}</span>
      <span class="preset-effect">${escapeHtml(preset.effect)}</span>
    </button>`;
}

function matches(preset: PresetSpell, query: string): boolean {
  if (query === '') return true;
  const haystack = `${preset.name} ${preset.school} ${preset.effect} ${glyphList(preset)}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function savedCard(saved: SavedSpell): string {
  const glyphs = saved.placed
    .map((p) => `${GLYPH_MAP[p.id]?.name ?? p.id} ${roman(p.circle)}`)
    .join(' · ');
  const ev = evaluateSpell(saved.placed, { rank: 0, ...saved.caster });
  const prose = describeSpellShort(ev);
  return `
    <div class="preset preset-saved">
      <button class="preset-body" data-saved="${saved.id}">
        <span class="preset-top">
          <b class="preset-name">${escapeHtml(saved.name || 'Unnamed weave')}</b>
          <span class="preset-mp">${saved.caster.mpPool} MP pool</span>
        </span>
        <span class="preset-glyphs">${escapeHtml(glyphs || 'no glyphs')}</span>
        <span class="preset-effect">${escapeHtml(prose)}</span>
      </button>
      <button class="preset-delete" data-delete-saved="${saved.id}" title="Delete saved weave">✕</button>
    </div>`;
}

/** The list inside the library dialog; re-rendered on every search keystroke. */
export function renderLibraryList(state: AppState, query: string): string {
  const found = PRESET_SPELLS.filter((p) => matches(p, query));
  const savedSection = state.saved.length > 0 && query === ''
    ? `<h4 class="sheet-title">Your saved weaves</h4>
       <div class="preset-grid">${state.saved.map(savedCard).join('')}</div>`
    : '';
  return `
    ${savedSection}
    <h4 class="sheet-title">The printed spell list <em>${found.length} of ${PRESET_SPELLS.length}</em></h4>
    <div class="preset-grid">${found.map(presetCard).join('') || '<p class="rows-empty">No spell matches that search.</p>'}</div>`;
}

export function renderLibrary(state: AppState, query: string): string {
  return `
    <div class="library-scrim" data-act="library-close">
      <div class="library" role="dialog" aria-label="Spell library" data-stop="1">
        <header class="library-head">
          <div>
            <h2>Spell Library</h2>
            <p>All ${PRESET_SPELLS.length} spells printed in Arcane &amp; Magic. Load one to see how it is built.</p>
          </div>
          <button class="library-close" data-act="library-close" title="Close">✕</button>
        </header>
        <input class="library-search" data-act="library-search" value="${escapeHtml(query)}"
               placeholder="Search by name, school, glyph or effect…" aria-label="Search spells">
        <div class="library-list" id="library-list">${renderLibraryList(state, query)}</div>
      </div>
    </div>`;
}
