import { describeSpell } from '../engine/describe';
import { roman } from '../engine/scaling';
import type { BreakdownRow, Evaluation } from '../types';
import type { AppState } from './state';
import { escapeHtml } from './palette';

function mpMeter(ev: Evaluation, state: AppState): string {
  const pool = Math.max(1, state.caster.mpPool);
  const pct = Math.min(100, (ev.totalCost / pool) * 100);
  const over = ev.totalCost > state.caster.mpPool;
  const left = state.caster.mpPool - ev.totalCost;
  return `
    <div class="meter${over ? ' is-over' : ''}">
      <div class="meter-head">
        <span class="meter-label">Magic Points</span>
        <span class="meter-value">${ev.totalCost} <em>/ ${state.caster.mpPool} MP</em></span>
      </div>
      <div class="meter-track"><span class="meter-fill" style="width:${pct.toFixed(1)}%"></span></div>
      <p class="meter-foot">${over
        ? `Over the pool by ${Math.abs(left)} MP.`
        : ev.glyphCount === 0
          ? 'Nothing woven yet.'
          : `${left} MP left after one cast.`}</p>
    </div>`;
}

function sigilMeter(ev: Evaluation, state: AppState): string {
  const cap = state.caster.sigilCapacity;
  const over = ev.glyphCount > cap;
  const pips = Array.from({ length: Math.min(120,Math.max(cap, ev.glyphCount)) }, (_, i) => {
    const filled = i < ev.glyphCount;
    const beyond = i >= cap;
    return `<span class="pip${filled ? ' is-filled' : ''}${beyond ? ' is-beyond' : ''}"></span>`;
  }).join('');
  return `
    <div class="meter${over && state.caster.mode !== 'ritual' ? ' is-over' : ''}">
      <div class="meter-head">
        <span class="meter-label">Sigil Capacity <em>(FP)</em></span>
        <span class="meter-value">${ev.glyphCount} <em>/ ${cap} glyphs</em></span>
      </div>
      <div class="pips">${pips}</div>
      <p class="meter-foot">${over
        ? state.caster.mode === 'ritual'
          ? `${ev.glyphCount - cap} glyph${ev.glyphCount - cap === 1 ? '' : 's'} over capacity — the ritual covers it with extra actions.`
          : `${ev.glyphCount - cap} glyph${ev.glyphCount - cap === 1 ? '' : 's'} over capacity. Cast it as a ritual.`
        : 'One glyph per point of Focus.'}</p>
    </div>`;
}

function actionMeter(ev: Evaluation, turn?:number): string {
  const c = ev.casting;
  const parts = [`1 base`, c.shapingCount > 0 ? `+ ${c.shapingCount} Shaping` : ''];
  if (c.hastenReduction > 0) parts.push(`− ${c.hastenReduction} Hasten`);
  if (c.modeActions > 0) parts.push(`+ ${c.modeActions} casting mode`);
  return `
    <div class="meter meter-actions">
      <div class="meter-head">
        <span class="meter-label">Casting time</span>
        <span class="meter-value">${ev.actions} <em>action${ev.actions === 1 ? '' : 's'}</em></span>
      </div>
      ${turn&&ev.glyphCount?`<p class="meter-foot">${turn} actions per turn · ${ev.actions<=turn?(turn-ev.actions)+' left after casting':(ev.actions-turn)+' more than one turn allows'}</p>`:''}
      <p class="meter-foot">${parts.filter(Boolean).join(' ')} · ${escapeHtml(c.modeNote)}</p>
    </div>`;
}

function damageBlock(ev: Evaluation): string {
  if (ev.damage.length === 0) {
    return `
      <div class="damage damage-none">
        <span class="damage-dice">—</span>
        <span class="damage-text">
          <strong>No direct damage</strong>
          <em>${ev.glyphCount === 0 ? 'Add a Verb and an Essence.' : 'This weave harms nothing on its own.'}</em>
        </span>
      </div>`;
  }
  return ev.damage
    .map(
      (d) => `
      <div class="damage">
        <span class="damage-dice">${ev.maxed?d.dice*4:d.dice+'d4'}</span>
        <span class="damage-text">
          <strong>${escapeHtml(d.label)}</strong>
          <em>${escapeHtml(d.detail)}</em>
        </span>
      </div>`,
    )
    .join('');
}

function fusionRow(ev: Evaluation): string {
  if (ev.fusions.length === 0) return '';
  return ev.fusions
    .map(
      (f) => `
      <div class="fusion">
        <span class="fusion-tag">Compound</span>
        <strong>${escapeHtml(f.name)}</strong>
        <span class="fusion-note">${escapeHtml(f.note)}</span>
      </div>`,
    )
    .join('');
}

function effectRows(ev: Evaluation): string {
  return ev.effects
    .map(
      (e) => `
      <div class="effect tone-${e.tone ?? 'default'}">
        <span class="effect-label">${escapeHtml(e.label)}</span>
        <span class="effect-value">${escapeHtml(e.value)}</span>
        ${e.detail ? `<span class="effect-detail">${escapeHtml(e.detail)}</span>` : ''}
      </div>`,
    )
    .join('');
}

function issueRows(ev: Evaluation): string {
  if (ev.issues.length === 0) {
    return `<p class="issues-ok">✓ A lawful weave — the book has no complaint.</p>`;
  }
  return ev.issues
    .map(
      (i) => `
      <div class="issue issue-${i.severity}">
        <span class="issue-badge">${i.severity === 'error' ? '✕' : i.severity === 'warn' ? '!' : 'i'}</span>
        <span>${escapeHtml(i.text)}</span>
      </div>`,
    )
    .join('');
}

function rowMarkup(row: BreakdownRow, state: AppState): string {
  const selected = state.selectedUid === row.uid;
  return `
    <li class="row${selected ? ' is-selected' : ''}" data-uid="${row.uid}" style="--glyph-colour:${row.color}"
        data-tip="${row.id}" data-tip-circle="${row.circle}">
      <button class="row-main" data-act="select" data-uid="${row.uid}">
        <span class="row-name">${escapeHtml(row.name)}</span>
        <span class="row-kind">${row.kind}</span>
      </button>
      <span class="row-circle">
        <button class="step" data-act="down" data-uid="${row.uid}" aria-label="One circle in">−</button>
        <b title="Circle">${roman(row.circle)}</b>
        <button class="step" data-act="up" data-uid="${row.uid}" aria-label="One circle out">+</button>
      </span>
      <span class="row-math">${row.baseCost} × ${row.circle} = <b>${row.cost}</b></span>
      <span class="row-mult" title="Effect multiplier">×${row.multiplier}</span>
      ${row.amplified > 0 ? `<span class="row-amp" title="Amplified">+${row.amplified}</span>` : ''}
      <button class="row-remove" data-act="remove" data-uid="${row.uid}" aria-label="Remove glyph">✕</button>
    </li>`;
}

function breakdown(ev: Evaluation, state: AppState): string {
  if (ev.breakdown.length === 0) {
    return `<p class="rows-empty">No glyphs yet. The palette on the left holds all 24.</p>`;
  }
  const total = ev.breakdown.reduce((s, r) => s + r.cost, 0);
  return `
    <ul class="rows">${ev.breakdown.map((r) => rowMarkup(r, state)).join('')}</ul>
    <p class="rows-total"><span>Total</span><b>${total} MP</b></p>`;
}

/** The right-hand effect sheet: everything the rules have to say about the weave. */
export function renderSheet(ev: Evaluation, state: AppState, turn?:number): string {
  const selected = state.placed.find((p) => p.uid === state.selectedUid);
  const selectedNote = selected
    ? `<p class="sheet-note">Selected glyph in circle ${roman(selected.circle)} — use ↑/↓ to move it between circles, Delete to remove it, or drag it across rings.</p>`
    : '';

  return `
    <div class="sheet-head">
      <input class="spell-name" data-act="name" value="${escapeHtml(state.name)}"
             placeholder="Name your weave…" maxlength="48" aria-label="Spell name">
      <div class="sheet-meta">
        <span class="chip chip-school"><i class="aura-dot" style="background:${ev.aura}"></i>${escapeHtml(ev.school)}</span>
        <span class="chip chip-state ${ev.valid ? 'is-ok' : 'is-bad'}">${ev.valid ? 'Lawful weave' : 'Not yet lawful'}</span>
      </div>
    </div>

    <div class="meters">
      ${ev.resource==='uses'?'<p>One pact use</p>':ev.resource==='Faith'?mpMeter(ev,state).replace('Magic Points','Faith Points').replaceAll(' MP',' Faith'):mpMeter(ev,state)}
      ${ev.resource==='uses'?'':sigilMeter(ev, state)}
      ${actionMeter(ev,turn)}
    </div>

    <div class="damage-wrap">${damageBlock(ev)}${fusionRow(ev)}</div>

    <h4 class="sheet-title">In words</h4>
    <p class="spell-prose">${escapeHtml(describeSpell(ev))}</p>

    <h4 class="sheet-title">The effect</h4>
    <div class="effects">${effectRows(ev)}</div>

    <h4 class="sheet-title">Rules check</h4>
    <div class="issues">${issueRows(ev)}</div>

    <h4 class="sheet-title">Cost breakdown</h4>
    ${selectedNote}
    ${breakdown(ev, state)}`;
}
