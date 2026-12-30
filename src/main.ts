import './style.css';
import { glyphUrl } from './assets/glyphs';
import { MAX_FP, MAX_MP, CASTER_RANKS } from './data/casters';
import { GLYPH_MAP } from './data/glyphs';
import { PRESET_MAP } from './data/presets';
import { evaluateSpell } from './engine/evaluate';
import { roman } from './engine/scaling';
import type { CastMode, Evaluation, SavedSpell } from './types';
import { circleAtPoint, GEO, renderCircle } from './ui/canvas';
import { renderLibrary, renderLibraryList } from './ui/library';
import { renderPalette } from './ui/palette';
import { renderSheet } from './ui/sheet';
import { spellText } from './ui/share';
import { renderGlyphTip } from './ui/tooltip';
import {
  clampInt,
  casterForRank,
  loadState,
  persist,
  placedFromPreset,
  type AppState,
} from './ui/state';

let state: AppState = loadState();
let libraryQuery = '';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('#app not found');
const app: HTMLDivElement = root;

const toastHost = document.createElement('div');
toastHost.className = 'toast-host';
document.body.appendChild(toastHost);

function toast(message: string): void {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  toastHost.appendChild(node);
  window.setTimeout(() => node.classList.add('is-out'), 2200);
  window.setTimeout(() => node.remove(), 2600);
}

/* ------------------------------------------------------- glyph hover cards */

/**
 * One floating card for every glyph on screen: the palette, the tokens on the
 * disc and the rows of the cost breakdown all carry `data-tip` /
 * `data-tip-circle`, and the card is filled from those two attributes. The
 * host lives on <body> so it survives the innerHTML re-render of the app.
 */
const tipHost = document.createElement('div');
tipHost.className = 'glyph-tip';
tipHost.id = 'glyph-tip';
tipHost.setAttribute('role', 'tooltip');
document.body.appendChild(tipHost);

let tipAnchor: Element | null = null;
let tipKey = '';

function placeTip(anchor: Element): void {
  const r = anchor.getBoundingClientRect();
  const pad = 10;
  const w = tipHost.offsetWidth;
  const h = tipHost.offsetHeight;
  let left = r.right + pad;
  if (left + w > window.innerWidth - pad) left = r.left - w - pad;
  if (left < pad) left = Math.max(pad, Math.min(window.innerWidth - w - pad, r.left));
  const top = Math.max(pad, Math.min(r.top + r.height / 2 - h / 2, window.innerHeight - h - pad));
  tipHost.style.left = `${Math.round(left)}px`;
  tipHost.style.top = `${Math.round(top)}px`;
}

function showTip(anchor: Element): void {
  if (drag) return;
  const id = anchor.getAttribute('data-tip') ?? '';
  const circle = clampInt(Number(anchor.getAttribute('data-tip-circle') ?? 1), 1, GEO.rings);
  if (!GLYPH_MAP[id]) return;
  const key = `${id}:${circle}`;
  if (tipAnchor !== anchor || tipKey !== key) {
    tipHost.innerHTML = renderGlyphTip(id, circle);
    if (tipAnchor && tipAnchor !== anchor) tipAnchor.removeAttribute('aria-describedby');
    tipAnchor = anchor;
    tipKey = key;
    anchor.setAttribute('aria-describedby', 'glyph-tip');
  }
  tipHost.classList.add('is-on');
  placeTip(anchor);
}

function hideTip(): void {
  if (!tipAnchor) return;
  tipAnchor.removeAttribute('aria-describedby');
  tipAnchor = null;
  tipKey = '';
  tipHost.classList.remove('is-on');
}

function tipTarget(node: EventTarget | null): Element | null {
  return node instanceof Element ? node.closest('[data-tip]') : null;
}

const evaluate = (): Evaluation => evaluateSpell(state.placed, state.caster);

function topbar(): string {
  const rankOptions = CASTER_RANKS.map(
    (r) => `<option value="${r.rank}"${state.caster.rank === r.rank ? ' selected' : ''}>${r.label} — ${r.mp} MP / ${r.fp} FP</option>`,
  ).join('');
  const modes: [CastMode, string][] = [
    ['attuned', 'Attuned'],
    ['improvised', 'Improvised (+1 action)'],
    ['ritual', 'Ritual'],
  ];
  const modeOptions = modes
    .map(([value, label]) => `<option value="${value}"${state.caster.mode === value ? ' selected' : ''}>${label}</option>`)
    .join('');

  return `
  <header class="topbar">
    <div class="brand">
      <img class="brand-mark" src="${glyphUrl('weave')}" alt="">
      <div class="brand-text">
        <h1>Weave Forge</h1>
        <p>AwarUS · Arcane &amp; Magic spell builder</p>
      </div>
    </div>

    <div class="bar-controls">
      <label class="field">
        <span>Magical Powers</span>
        <select data-act="rank">${rankOptions}</select>
      </label>
      <label class="field field-narrow">
        <span>MP pool</span>
        <input type="number" data-act="mp" min="0" max="${MAX_MP}" value="${state.caster.mpPool}">
      </label>
      <label class="field field-narrow">
        <span>FP · sigils</span>
        <input type="number" data-act="fp" min="0" max="${MAX_FP}" value="${state.caster.sigilCapacity}">
      </label>
      <label class="field">
        <span>Casting</span>
        <select data-act="mode">${modeOptions}</select>
      </label>
    </div>

    <div class="bar-actions">
      <button class="btn" data-act="library">Library</button>
      <button class="btn" data-act="save">Save</button>
      <button class="btn" data-act="copy">Copy text</button>
      <button class="btn btn-quiet" data-act="clear">Clear</button>
    </div>
  </header>`;
}

function picker(): string {
  const counts = new Map<number, number>();
  for (const p of state.placed) counts.set(p.circle, (counts.get(p.circle) ?? 0) + 1);
  const buttons = Array.from({ length: GEO.rings }, (_, i) => {
    const n = i + 1;
    const count = counts.get(n) ?? 0;
    return `<button class="ring-btn${state.activeCircle === n ? ' is-active' : ''}" data-ring="${n}"
              title="Write into circle ${roman(n)} — cost ×${n}, effect ×${(n * (n + 1)) / 2}">
              <b>${roman(n)}</b>${count > 0 ? `<i>${count}</i>` : ''}
            </button>`;
  }).join('');
  return `
    <div class="picker">
      <span class="picker-label">Writing circle</span>
      <div class="ring-btns">${buttons}</div>
      <span class="picker-hint">Click a ring on the disc to choose where the next glyph lands.</span>
    </div>`;
}

function render(): void {
  const ev = evaluate();
  hideTip();
  app.innerHTML = `
    <div class="app">
      ${topbar()}
      <main class="layout">
        <aside class="panel panel-palette" aria-label="Glyph palette">${renderPalette(state)}</aside>
        <section class="stage">
          <div class="circle-wrap">${renderCircle(ev, state)}</div>
          ${picker()}
        </section>
        <aside class="panel panel-sheet" id="sheet" aria-label="Effect sheet">${renderSheet(ev, state)}</aside>
      </main>
    </div>
    ${state.libraryOpen ? renderLibrary(state, libraryQuery) : ''}`;
  persist(state);
}

/* ------------------------------------------------------------------ actions */

function placeGlyph(id: string, circle: number): void {
  if (!GLYPH_MAP[id]) return;
  const uid = state.nextUid;
  state.nextUid += 1;
  state.placed = [...state.placed, { uid, id, circle: clampInt(circle, 1, GEO.rings) }];
  state.activeCircle = circle;
  state.selectedUid = uid;
  render();
}

function removeGlyph(uid: number): void {
  state.placed = state.placed.filter((p) => p.uid !== uid);
  if (state.selectedUid === uid) state.selectedUid = null;
  render();
}

function moveGlyph(uid: number, circle: number): void {
  const target = clampInt(circle, 1, GEO.rings);
  const current = state.placed.find((p) => p.uid === uid);
  if (!current || current.circle === target) return;
  state.placed = state.placed.map((p) => (p.uid === uid ? { ...p, circle: target } : p));
  render();
}

function nudgeGlyph(uid: number, delta: number): void {
  const current = state.placed.find((p) => p.uid === uid);
  if (!current) return;
  moveGlyph(uid, current.circle + delta);
}

function setActiveCircle(circle: number): void {
  state.activeCircle = clampInt(circle, 1, GEO.rings);
  render();
}

function loadPreset(presetId: string): void {
  const preset = PRESET_MAP[presetId];
  if (!preset) return;
  state.placed = placedFromPreset(preset, state.nextUid);
  state.nextUid += preset.glyphs.length;
  state.name = preset.name;
  state.selectedUid = null;
  state.libraryOpen = false;
  libraryQuery = '';
  render();
  toast(`Loaded ${preset.name} — ${preset.bookMp} MP`);
}

function saveCurrent(): void {
  if (state.placed.length === 0) {
    toast('Nothing to save yet — place a glyph first.');
    return;
  }
  const id = `s${Date.now().toString(36)}`;
  const entry: SavedSpell = {
    id,
    name: state.name.trim() || 'Unnamed weave',
    placed: state.placed.map((p) => ({ ...p })),
    caster: {
      mpPool: state.caster.mpPool,
      sigilCapacity: state.caster.sigilCapacity,
      mode: state.caster.mode,
    },
    savedAt: Date.now(),
  };
  state.saved = [entry, ...state.saved].slice(0, 24);
  render();
  toast(`Saved “${entry.name}” to this browser.`);
}

function loadSaved(id: string): void {
  const entry = state.saved.find((s) => s.id === id);
  if (!entry) return;
  state.placed = entry.placed.map((p, i) => ({ uid: i + 1, id: p.id, circle: p.circle }));
  state.nextUid = state.placed.length + 1;
  state.name = entry.name;
  state.caster = { ...state.caster, ...entry.caster };
  state.selectedUid = null;
  state.libraryOpen = false;
  libraryQuery = '';
  render();
  toast(`Loaded “${entry.name}”.`);
}

function deleteSaved(id: string): void {
  state.saved = state.saved.filter((s) => s.id !== id);
  render();
}

function clearAll(): void {
  state.placed = [];
  state.name = '';
  state.selectedUid = null;
  render();
  toast('Cleared the circle.');
}

async function copyText(): Promise<void> {
  const text = spellText(evaluate(), state);
  try {
    await navigator.clipboard.writeText(text);
    toast('Spell text copied to the clipboard.');
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.appendChild(box);
    box.select();
    document.execCommand('copy');
    box.remove();
    toast('Spell text copied to the clipboard.');
  }
}

/* ------------------------------------------------------------------- events */

function refreshSheet(): void {
  const panel = document.getElementById('sheet');
  if (panel) panel.innerHTML = renderSheet(evaluate(), state);
  persist(state);
}

function highlightRing(ring: number | null): void {
  const bands = document.querySelectorAll<SVGCircleElement>('.band');
  bands.forEach((band) => {
    band.classList.toggle('is-drop', ring !== null && Number(band.dataset.ring) === ring);
  });
}

function clearRingHighlight(): void {
  highlightRing(null);
}

let justDragged = false;

app.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element) || !target.isConnected) return;

  const presetBtn = target.closest<HTMLElement>('[data-preset]');
  if (presetBtn) return loadPreset(presetBtn.dataset.preset ?? '');
  const savedBtn = target.closest<HTMLElement>('[data-saved]');
  if (savedBtn) return loadSaved(savedBtn.dataset.saved ?? '');
  const delBtn = target.closest<HTMLElement>('[data-delete-saved]');
  if (delBtn) return deleteSaved(delBtn.dataset.deleteSaved ?? '');

  const actEl = target.closest<HTMLElement>('[data-act]');
  if (actEl) {
    const act = actEl.dataset.act;
    const uid = Number(actEl.dataset.uid ?? 0);
    switch (act) {
      case 'library-close':
        if (target === actEl || actEl.classList.contains('library-close')) {
          state.libraryOpen = false;
          render();
        }
        return;
      case 'library':
        state.libraryOpen = true;
        libraryQuery = '';
        render();
        document.querySelector<HTMLInputElement>('[data-act="library-search"]')?.focus();
        return;
      case 'save':
        return saveCurrent();
      case 'copy':
        void copyText();
        return;
      case 'clear':
        return clearAll();
      case 'select':
        state.selectedUid = uid;
        return render();
      case 'up':
        return nudgeGlyph(uid, 1);
      case 'down':
        return nudgeGlyph(uid, -1);
      case 'remove':
        return removeGlyph(uid);
      default:
        break;
    }
  }

  const glyphBtn = target.closest<HTMLElement>('[data-glyph]');
  if (glyphBtn) return placeGlyph(glyphBtn.dataset.glyph ?? '', state.activeCircle);

  if (justDragged) return;

  const token = target.closest<SVGGElement>('.token');
  if (token) {
    const uid = Number(token.dataset.uid ?? 0);
    if (uid) {
      state.selectedUid = uid;
      render();
    }
    return;
  }

  const ringEl = target.closest<SVGElement | HTMLElement>('[data-ring]');
  if (ringEl) return setActiveCircle(Number(ringEl.dataset.ring));

  const svg = target.closest<SVGSVGElement>('svg.circle-svg');
  if (svg) {
    const ring = circleAtPoint(event.clientX, event.clientY, svg);
    if (ring) return setActiveCircle(ring);
    if (state.selectedUid !== null) {
      state.selectedUid = null;
      render();
    }
  }
});

app.addEventListener('dblclick', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const token = target.closest<SVGGElement>('.token');
  if (!token) return;
  const uid = Number(token.dataset.uid ?? 0);
  if (uid) removeGlyph(uid);
});

app.addEventListener('change', (event) => {
  const el = event.target;
  if (!(el instanceof HTMLInputElement) && !(el instanceof HTMLSelectElement)) return;
  switch (el.dataset.act) {
    case 'rank':
      state.caster = { ...casterForRank(Number(el.value)), mode: state.caster.mode };
      render();
      break;
    case 'mp':
      state.caster = { ...state.caster, mpPool: clampInt(Number(el.value), 0, MAX_MP) };
      render();
      break;
    case 'fp':
      state.caster = { ...state.caster, sigilCapacity: clampInt(Number(el.value), 0, MAX_FP) };
      render();
      break;
    case 'mode':
      state.caster = { ...state.caster, mode: el.value as CastMode };
      render();
      break;
    default:
      break;
  }
});

app.addEventListener('input', (event) => {
  const el = event.target;
  if (!(el instanceof HTMLInputElement)) return;
  switch (el.dataset.act) {
    case 'name':
      state.name = el.value;
      persist(state);
      break;
    case 'mp':
      state.caster = { ...state.caster, mpPool: clampInt(Number(el.value), 0, MAX_MP) };
      refreshSheet();
      break;
    case 'fp':
      state.caster = { ...state.caster, sigilCapacity: clampInt(Number(el.value), 0, MAX_FP) };
      refreshSheet();
      break;
    case 'library-search': {
      libraryQuery = el.value;
      const list = document.getElementById('library-list');
      if (list) list.innerHTML = renderLibraryList(state, libraryQuery);
      break;
    }
    default:
      break;
  }
});

/* drag a glyph out of the palette */

app.addEventListener('dragstart', (event) => {
  const target = event.target;
  if (!(target instanceof Element) || !(event instanceof DragEvent) || !event.dataTransfer) return;
  const button = target.closest<HTMLElement>('[data-glyph]');
  if (!button) return;
  event.dataTransfer.setData('text/plain', button.dataset.glyph ?? '');
  event.dataTransfer.effectAllowed = 'copy';
});

app.addEventListener('dragover', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const svg = target.closest<SVGSVGElement>('svg.circle-svg');
  if (!svg) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  highlightRing(circleAtPoint(event.clientX, event.clientY, svg));
});

app.addEventListener('dragleave', (event) => {
  const target = event.target;
  if (target instanceof Element && target.closest('svg.circle-svg')) clearRingHighlight();
});

app.addEventListener('drop', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const svg = target.closest<SVGSVGElement>('svg.circle-svg');
  if (!svg) return;
  event.preventDefault();
  clearRingHighlight();
  const id = event.dataTransfer?.getData('text/plain') ?? '';
  const ring = circleAtPoint(event.clientX, event.clientY, svg);
  if (id && ring) placeGlyph(id, ring);
});

app.addEventListener('dragend', () => clearRingHighlight());

/* hover and focus cards */

app.addEventListener('pointerover', (event) => {
  const anchor = tipTarget(event.target);
  if (anchor) showTip(anchor);
});

app.addEventListener('pointerout', (event) => {
  const anchor = tipTarget(event.target);
  if (!anchor) return;
  const next = event.relatedTarget;
  if (next instanceof Node && anchor.contains(next)) return;
  if (tipAnchor === anchor) hideTip();
});

app.addEventListener('focusin', (event) => {
  const anchor = tipTarget(event.target);
  if (anchor) showTip(anchor);
});

app.addEventListener('focusout', (event) => {
  const anchor = tipTarget(event.target);
  if (anchor && tipAnchor === anchor) hideTip();
});

window.addEventListener('scroll', hideTip, true);

/* drag a placed glyph between rings */

interface DragState {
  uid: number;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  ring: number | null;
  svg: SVGSVGElement;
}

let drag: DragState | null = null;

app.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  hideTip();
  const target = event.target;
  if (!(target instanceof Element)) return;
  const token = target.closest<SVGGElement>('.token');
  if (!token) return;
  const svg = token.closest<SVGSVGElement>('svg.circle-svg');
  const uid = Number(token.dataset.uid ?? 0);
  if (!svg || !uid) return;
  drag = {
    uid,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
    ring: null,
    svg,
  };
  try {
    svg.setPointerCapture(event.pointerId);
  } catch {
    /* capture is a nicety; the drag still works without it */
  }
});

app.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) drag.moved = true;
  if (!drag.moved) return;
  drag.ring = circleAtPoint(event.clientX, event.clientY, drag.svg);
  highlightRing(drag.ring);
});

function endDrag(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.pointerId) return;
  const current = drag;
  drag = null;
  clearRingHighlight();
  try {
    current.svg.releasePointerCapture(event.pointerId);
  } catch {
    /* nothing to release */
  }
  if (current.moved) {
    justDragged = true;
    window.setTimeout(() => {
      justDragged = false;
    }, 50);
    if (current.ring) moveGlyph(current.uid, current.ring);
    else {
      state.selectedUid = current.uid;
      render();
    }
  } else {
    state.selectedUid = current.uid;
    render();
  }
}

app.addEventListener('pointerup', endDrag);
app.addEventListener('pointercancel', endDrag);

/* keyboard */

document.addEventListener('keydown', (event) => {
  const target = event.target;
  const typing =
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement;

  if (event.key === 'Escape') {
    if (state.libraryOpen) {
      state.libraryOpen = false;
      render();
      return;
    }
    if (!typing && state.selectedUid !== null) {
      state.selectedUid = null;
      render();
    }
    return;
  }

  if (typing || state.libraryOpen || state.selectedUid === null) return;

  if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
    event.preventDefault();
    nudgeGlyph(state.selectedUid, 1);
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
    event.preventDefault();
    nudgeGlyph(state.selectedUid, -1);
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    removeGlyph(state.selectedUid);
  }
});

/* ---------------------------------------------------------------------- init */

if (state.placed.length === 0 && state.name === '' && state.saved.length === 0) {
  const seed = PRESET_MAP['fire-bolt'];
  if (seed) {
    state.placed = placedFromPreset(seed, 1);
    state.nextUid = state.placed.length + 1;
    state.name = seed.name;
    state.activeCircle = 2;
  }
}

render();
