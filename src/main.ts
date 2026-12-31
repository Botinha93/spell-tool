import {navigation} from './ui/navigation';
import {magic} from './engine/casting';
import {button,companion,play,printSheet} from './ui/companion';
import {readRoster,saveRoster,rosterBar,download,readHero} from './ui/roster';
import { installRules } from './ui/rules';
let chapter = 0;
let turnActions: number | undefined;
import './style.css';
import './design.css';
import { animateSpell } from './ui/spellMotion';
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
import { blankCharacter, renderCharacter, type CharacterState } from './ui/character';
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
let activeView: 'spell' | 'character' = new URLSearchParams(location.search).has('character')?'character':'spell';
let character: CharacterState = (() => { try { return { ...blankCharacter(), ...JSON.parse(localStorage.getItem('awarus.character.v1') ?? '{}') }; } catch { return blankCharacter(); } })();

const roster=readRoster(character);
character=roster.heroes[roster.active];
let sandbox:AppState['caster']|undefined;
const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('#app not found');
const app: HTMLDivElement = root;
installRules(app);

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
  const circle = clampInt(Number(anchor.getAttribute('data-tip-circle') ?? 1), 1, Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)));
  if (!Object.hasOwn(GLYPH_MAP,id)) return;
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

const evaluate = (): Evaluation => sandbox?magic(character,state).ev:evaluateSpell(state.placed, state.caster);

function topbar(): string {
  const rankOptions = sandbox?'<option>Linked character</option>':CASTER_RANKS.map(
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
        <p>${sandbox?'Character spellbook':'Spell sandbox'}</p>
      </div>
    </div>

    <div class="bar-controls">
      <label class="field">
        <span>${sandbox?'Source':'Magical Powers'}</span>
        <select data-act="rank">${rankOptions}</select>
      </label>
      <label class="field field-narrow">
        <span>${sandbox&&character.picks.deity?'Faith pool':'MP pool'}</span>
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

      <button class="btn" data-act="library">Spell library</button>
      <button class="btn" data-act="save">Save</button>
      <button class="btn" data-act="copy">Copy text</button>
      <button class="btn btn-quiet" data-act="clear">Clear</button>
    </div>
  </header>`;
}

function picker(): string {
  const counts = new Map<number, number>();
  for (const p of state.placed) counts.set(p.circle, (counts.get(p.circle) ?? 0) + 1);
  const buttons = Array.from({ length: 7 }, (_, i) => {
    const n = i + GEO.first;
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
      <div class="game game-row">${button('inward','−7')}<label>Circle<input type="number" min="1" id="jump-circle" value="${state.activeCircle}"></label>${button('outward','+7')}</div>
      <span class="picker-hint">Click a ring on the disc to choose where the next glyph lands.</span>
    </div>`;
}

function render(): void {
  if (activeView === 'character') {
    const opened=Array.from(app.querySelectorAll('.char-group'),group=>group.hasAttribute('open'));
    app.innerHTML = `<div class="app">${navigation('character')}${rosterBar(roster)}${renderCharacter(character,chapter).replace('</main>',()=>companion(character,chapter)+'</main>')}</div>`;
    app.querySelectorAll<HTMLDetailsElement>('.char-group').forEach((group,i)=>group.open=opened[i]??false);
    const active=app.querySelector<HTMLElement>('.chapters [aria-pressed=true]');
    if(active?.parentElement)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-12;
    persistCharacter();
    return;
  }
  GEO.first=1+Math.floor((state.activeCircle-1)/7)*7;
  GEO.rings=GEO.first+6;
  const linked=sandbox?magic(character,state):undefined;
  if(linked)state.caster=linked.caster;
  turnActions=linked?.actions;
  const ev = linked?.ev??evaluate();
  hideTip();
  app.innerHTML = `
    <div class="app">
      ${navigation('spell')}
      ${topbar()}
      <nav class="quick" aria-label="Spell sections"><a href="#disc">Circle</a><a href="#palette">Glyphs</a><a href="#sheet">Results · ${ev.totalCost} ${linked?.unit||'MP'}</a></nav>
      <main class="layout">
        <aside id="palette" class="panel panel-palette" aria-label="Glyph palette">${renderPalette(state,linked?.known)}</aside>
        <section id="disc" class="stage">
          <div class="plate-title">The spell circle</div>
          <div class="circle-wrap">${renderCircle(ev, state)}<canvas class="spell-motion" width="720" height="720" aria-hidden="true"></canvas></div>
          ${ev.items.length ? '<button class="btn" data-act="preview">Preview spell</button>' : ''}
          ${picker()}
        </section>
        <aside class="panel panel-sheet" id="sheet" aria-label="Effect sheet">${linked?.panel||''}${renderSheet(ev, state, turnActions)}</aside>
      </main>
    </div>
    ${state.libraryOpen ? renderLibrary(state, libraryQuery) : ''}`;
  if(linked){
    app.querySelectorAll<HTMLInputElement | HTMLSelectElement>('.bar-controls input,[data-act="rank"]').forEach(el=>el.disabled=true);
    if(linked.pact)app.querySelectorAll<HTMLElement>('.bar-controls .field-narrow').forEach(field=>field.style.display='none');
    const mode=app.querySelector<HTMLSelectElement>('[data-act="mode"]');
    if(mode)mode.disabled=linked.unit!=='MP'||!!character.picks.kitAlchemist;
  }
  animateSpell(ev);
  persist({...state,caster:sandbox??state.caster});
}

function persistCharacter(){
 roster.heroes[roster.active]=character;
 try{saveRoster(roster)}catch{toast('Browser storage unavailable. Export a copy before leaving.')}
}
function unlink(){
 if(sandbox)state.caster=sandbox;
 sandbox=undefined;turnActions=undefined;
}
function switchHero(i:number){
 unlink();roster.active=i;character=roster.heroes[i];chapter=0;render();
}
function game(id:string){
 try{
  const [op,arg]=id.split(':');
  if(op==='inward'||op==='outward')return setActiveCircle(state.activeCircle+(op==='inward'?-7:7));
  if(op==='sandbox'){unlink();render();return}
  if(op==='new'||op==='duplicate'){
   roster.heroes.push(op==='new'?blankCharacter():{...structuredClone(character),name:character.name+' (copy)'});
   return switchHero(roster.heroes.length-1);
  }
  if(op==='export')return download(character);
  if(op==='print')return printSheet(character);
  const result=activeView==='character'?play(character,id):magic(character,state).action(op,arg);
  if(['grant','slot'].includes(op)){state.selectedUid=null;state.activeCircle=state.placed[0]?.circle||1}
  persistCharacter();render();if(result)toast(result);
 }catch(e){toast(e instanceof Error?e.message:'Cannot perform that action.')}
}
app.addEventListener('change',async e=>{
 const el=e.target;
 if(!(el instanceof HTMLSelectElement||el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement))return;
 if(el.id==='jump-circle')return setActiveCircle(Number(el.value));
 if(el.id==='roster')return switchHero(Number(el.value));
 if(el.id==='import-hero'&&el instanceof HTMLInputElement&&el.files?.[0]){
  try{
   const hero=await readHero(el.files[0]);
   renderCharacter(hero,0);companion(hero,0);
   roster.heroes.push(hero);switchHero(roster.heroes.length-1);
  }catch{toast('Unable to import this character file.')}
  return;
 }
 const key=el.dataset.field;
 if(!key)return;
 const p=character.picks;
 if(el.type==='number'&&key!=='bonus'&&Number(el.value)<0)el.value='0';
 if(key==='kind')delete p.purchase;
 if(key==='test')delete p.target;
 if(key==='deity'&&p.deity&&(p.kitCleric||character.campaign?.purchases.some(v=>v.kind==='Kit'&&v.name==='Cleric'))){toast('A cleric keeps the chosen deity.');render();return}
 p[key]=el instanceof HTMLInputElement&&el.type==='checkbox'?(el.checked?'1':''):el.value;
 persistCharacter();
 if(el instanceof HTMLSelectElement||el.type==='checkbox')render();
 else if(el.type==='number'&&activeView==='character'&&['blood','faithBase','Slowed','Quickened','Clumsy','income'].includes(key))render();
});
/* ------------------------------------------------------------------ actions */

function placeGlyph(id: string, circle: number): void {
  if (!Object.hasOwn(GLYPH_MAP,id)||sandbox&&!magic(character,state).known(id)) return;
  const uid = state.nextUid;
  state.nextUid += 1;
  state.placed = [...state.placed, { uid, id, circle: clampInt(circle, 1, Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER))) }];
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
  const target = clampInt(circle, 1, Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)));
  const current = state.placed.find((p) => p.uid === uid);
  if (!current || current.circle === target) return;
  state.activeCircle=target;
  state.placed = state.placed.map((p) => (p.uid === uid ? { ...p, circle: target } : p));
  render();
}

function nudgeGlyph(uid: number, delta: number): void {
  const current = state.placed.find((p) => p.uid === uid);
  if (!current) return;
  moveGlyph(uid, current.circle + delta);
}

function setActiveCircle(circle: number): void {
  state.activeCircle = clampInt(circle, 1, Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)));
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
  if(!sandbox) state.caster = { ...state.caster, ...entry.caster };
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
  if (panel) panel.innerHTML = renderSheet(evaluate(), state, turnActions);
  persist({...state,caster:sandbox??state.caster});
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

  const gameButton=target.closest<HTMLElement>('[data-game]');
  if(gameButton)return game(gameButton.dataset.game!);
  const tab=target.closest<HTMLElement>('[data-chapter]');
  if(tab){chapter=Number(tab.dataset.chapter);render();return}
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
      case 'preview':
        return animateSpell(evaluate(), true);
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
      case 'view-character':
        activeView = 'character';
        return render();
      case 'view-spell':
        if(activeView==='spell')return;
        unlink();
        activeView = 'spell';
        return render();
      case 'use-character': {
        sandbox??={...state.caster};
        activeView='spell';
        return render();
      }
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
  if (el.dataset.char) {
    updateCharacterField(el);
    return;
  }
  switch (el.dataset.act) {
    case 'rank':
      turnActions=undefined;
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
  if ((el instanceof HTMLInputElement || el instanceof HTMLSelectElement) && el.dataset.char && el instanceof HTMLInputElement) {
    updateCharacterField(el, false);
    return;
  }
  if (!(el instanceof HTMLInputElement)) return;
  switch (el.dataset.act) {
    case 'name':
      state.name = el.value;
      persist({...state,caster:sandbox??state.caster});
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

function updateCharacterField(el: HTMLInputElement | HTMLSelectElement, rerender = true): void {
  const kind = el.dataset.char;
  const key = el.dataset.key ?? '';
  if (kind === 'name') character.name = el.value;
  else if (kind === 'budget') character.budget = Math.max(0, Number(el.value) || 0);
  else if (kind === 'ancestry') {
    character.ancestry = el.value;
    delete character.picks.parent;
    delete character.picks.tribe;
  } else if(kind==='pick'){
    if(key==='parent')delete character.picks.tribe;
    if(key==='level'){
      if(character.campaign?.purchases.length){toast('Use Advancement after spending XP.');render();return}
      character.level=Number(el.value)||1;
    }
    character.picks[key]=el.type==='number'?String(Math.max(0,Number(el.value)||0)):el.value;
  }
  else if (kind === 'attribute' && key in character.attributes) character.attributes[key as keyof CharacterState['attributes']] = Math.max(3, Math.min(17, Math.round(Number(el.value)) || 3));
  else if (kind === 'skill') {
    const investment = Math.max(0, Math.min(Number(el.dataset.cap ?? 100), Math.round(Number(el.value)) || 0));
    character.skills[key] = investment > 0 && investment < 10 ? 10 : investment;
  }
  else if (kind === 'augments') {
    const otherLevels = Object.entries(character.augments).reduce((sum, [name, level]) => sum + (name === key ? 0 : level), 0);
    if (otherLevels+Number(el.value)>5) toast('Only five augment levels are available at creation.');
    else character.augments[key]=Number(el.value);
  }
  else if (kind === 'detriments') {
    const otherLevels = Object.entries(character.detriments).reduce((sum, [name, level]) => sum + (name === key ? 0 : level), 0);
    if (otherLevels+Number(el.value)>3) toast('Only three detriment levels are available at creation.');
    else character.detriments[key]=Number(el.value);
  }
  persistCharacter();
  if (rerender) { turnActions=undefined; render(); }
}

app.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('[data-char="roll-coins"]')) {
    character.coinRoll = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1).reduce((a, b) => a + b, 0);
    persistCharacter();
    render();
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

if (new URLSearchParams(location.search).has('encounters')) {
  document.title='Encounters · AwarUS';
  const host=document.createElement('div');
  app.replaceWith(host);
  void import('./ui/encounters').then(({encounters})=>encounters(host));
} else render();
