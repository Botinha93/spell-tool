import { glyphUrl } from '../assets/glyphs';
import { GLYPH_MAP } from '../data/glyphs';
import { effectMult, roman } from '../engine/scaling';
import type { Evaluation, PlacedGlyph } from '../types';
import type { AppState } from './state';

export const GEO = { size: 720, center: 360, maxRadius: 336, rings: 7, width: 48, first: 1 };

export const ringMid = (n: number): number => (n-GEO.first+0.5) * GEO.width;

/** Which circle (1-7) lies under a pointer event, or null when outside the disc. */
export function circleAtPoint(clientX: number, clientY: number, svg: SVGSVGElement): number | null {
  const rect = svg.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const scale = Math.min(rect.width, rect.height) / GEO.size;
  const offsetX = rect.left + (rect.width - GEO.size * scale) / 2;
  const offsetY = rect.top + (rect.height - GEO.size * scale) / 2;
  const x = (clientX - offsetX) / scale - GEO.center;
  const y = (clientY - offsetY) / scale - GEO.center;
  const dist = Math.hypot(x, y);
  if (dist > GEO.maxRadius) return null;
  return GEO.first-1+Math.min(7, Math.max(1, Math.ceil(dist / GEO.width) || 1));
}

interface Token {
  placed: PlacedGlyph;
  x: number;
  y: number;
  r: number;
  /** Label offset along x, pointing back towards the vertical centre line. */
  labelX: number;
  anchor: 'start' | 'end';
}

function tokensFor(placed: PlacedGlyph[], circle: number): Token[] {
  const here = placed.filter((p) => p.circle === circle);
  if (here.length === 0) return [];
  const mid = ringMid(circle);
  const r = Math.max(8.5, Math.min(17, (2 * Math.PI * mid) / (here.length * 2.6)));
  return here.map((placed_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / here.length;
    const x = GEO.center + mid * Math.cos(angle);
    const y = GEO.center + mid * Math.sin(angle);
    // Labels sit beside the token and point inwards, so they never spill past
    // the rim of the disc or stack on top of the next ring.
    const toRight = x <= GEO.center;
    return {
      placed: placed_,
      x,
      y,
      r,
      labelX: (toRight ? 1 : -1) * (r + 7),
      anchor: toRight ? 'start' : 'end',
    };
  });
}

function tokenMarkup(token: Token, state: AppState, ev: Evaluation): string {
  const def = GLYPH_MAP[token.placed.id];
  if (!def) return '';
  const selected = state.selectedUid === token.placed.uid;
  const amp = ev.breakdown.find((b) => b.uid === token.placed.uid)?.amplified ?? 0;
  const showName = token.r >= 12.5;
  const price = def.cost * token.placed.circle;
  return `
    <g class="token${selected ? ' is-selected' : ''}" data-uid="${token.placed.uid}"
       data-tip="${def.id}" data-tip-circle="${token.placed.circle}"
       aria-label="${def.name} · circle ${roman(token.placed.circle)} · ${price} MP · ×${effectMult(token.placed.circle)} effect"
       transform="translate(${token.x.toFixed(1)} ${token.y.toFixed(1)})">
      <circle class="token-halo" r="${(token.r + 7).toFixed(1)}"></circle>
      <circle class="token-disc" r="${token.r.toFixed(1)}" style="stroke:${def.color}"></circle>
      <image href="${glyphUrl(def.id)}" x="${(-token.r * 0.78).toFixed(1)}" y="${(-token.r * 0.78).toFixed(1)}"
             width="${(token.r * 1.56).toFixed(1)}" height="${(token.r * 1.56).toFixed(1)}"></image>
      ${amp > 0 ? `<text class="token-amp" y="${(-token.r - 6).toFixed(1)}" text-anchor="middle">+${amp}</text>` : ''}
      ${showName
        ? `<text class="token-name" x="${token.labelX.toFixed(1)}" y="1" text-anchor="${token.anchor}">${def.name}</text>
           <text class="token-cost" x="${token.labelX.toFixed(1)}" y="13" text-anchor="${token.anchor}">${price} MP</text>`
        : ''}
    </g>`;
}

/** The concentric-circle canvas: the heart of the tool. */
export function renderCircle(ev: Evaluation, state: AppState): string {
  const bands: string[] = [];
  const lines: string[] = [];
  const numerals: string[] = [];

  for (let n = GEO.first; n <= GEO.rings; n += 1) {
    const mid = ringMid(n);
    const active = state.activeCircle === n;
    bands.push(
      `<circle class="band${active ? ' is-active' : ''}" data-ring="${n}" cx="${GEO.center}" cy="${GEO.center}"
               r="${mid}" stroke-width="${GEO.width}"></circle>`,
    );
    lines.push(
      `<circle class="ring-line" cx="${GEO.center}" cy="${GEO.center}" r="${(n-GEO.first+1) * GEO.width}"></circle>`,
    );
    const a = -Math.PI / 4;
    numerals.push(
      `<text class="ring-num${active ? ' is-active' : ''}" data-ring="${n}"
             x="${(GEO.center + mid * Math.cos(a)).toFixed(1)}" y="${(GEO.center + mid * Math.sin(a) + 4).toFixed(1)}"
             text-anchor="middle">${roman(n)}</text>`,
    );
  }

  const tokens: string[] = [];
  for (let n = GEO.first; n <= GEO.rings; n += 1) {
    for (const token of tokensFor(state.placed, n)) tokens.push(tokenMarkup(token, state, ev));
  }

  const filled = state.placed.length > 0;

  return `
  <svg class="circle-svg" viewBox="0 0 ${GEO.size} ${GEO.size}" role="img"
       aria-label="Concentric circles of the spell: ${state.placed.length} glyphs placed">
    <defs>
      <radialGradient id="discShade" cx="50%" cy="42%" r="62%">
        <stop offset="0%" stop-color="#1d3b44"></stop>
        <stop offset="70%" stop-color="#152e35"></stop>
        <stop offset="100%" stop-color="#0d1f25"></stop>
      </radialGradient>
      <radialGradient id="auraGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${ev.aura}" stop-opacity="0.55"></stop>
        <stop offset="100%" stop-color="${ev.aura}" stop-opacity="0"></stop>
      </radialGradient>
    </defs>
    <circle cx="${GEO.center}" cy="${GEO.center}" r="${GEO.maxRadius}" fill="url(#discShade)"></circle>
    <circle cx="${GEO.center}" cy="${GEO.center}" r="${GEO.maxRadius}" fill="url(#auraGlow)"
            class="aura${filled ? '' : ' is-idle'}"></circle>
    ${bands.join('\n    ')}
    ${lines.join('\n    ')}
    ${numerals.join('\n    ')}
    <circle class="centre-mark" cx="${GEO.center}" cy="${GEO.center}" r="3"></circle>
    ${tokens.join('')}
    ${filled ? '' : `<text class="empty-hint" x="${GEO.center}" y="${GEO.center + 4}" text-anchor="middle">Click a glyph to weave it</text>`}
  </svg>`;
}
