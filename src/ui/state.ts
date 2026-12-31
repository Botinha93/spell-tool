import { CASTER_RANKS, MAX_FP, MAX_MP } from '../data/casters';
import type { CastMode, CasterState, PlacedGlyph, PresetSpell, SavedSpell } from '../types';

export interface AppState {
  name: string;
  placed: PlacedGlyph[];
  caster: CasterState;
  /** Circle that receives the next glyph from the palette. */
  activeCircle: number;
  selectedUid: number | null;
  libraryOpen: boolean;
  saved: SavedSpell[];
  nextUid: number;
}

const STORAGE_KEY = 'awarus.spell-tool.v1';

export const BASE_CASTER: CasterState = {
  rank: 3,
  mpPool: 16,
  sigilCapacity: 5,
  mode: 'attuned',
};

export function defaultState(): AppState {
  return {
    name: '',
    placed: [],
    caster: { ...BASE_CASTER },
    activeCircle: 2,
    selectedUid: null,
    libraryOpen: false,
    saved: [],
    nextUid: 1,
  };
}

export function casterForRank(rank: number): CasterState {
  const entry = CASTER_RANKS.find((r) => r.rank === rank);
  if (!entry) return { ...BASE_CASTER };
  return { rank: entry.rank, mpPool: entry.mp, sigilCapacity: entry.fp, mode: 'attuned' };
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Place the glyphs of a preset spell on the circle, in printed order. */
export function placedFromPreset(preset: PresetSpell, nextUid: number): PlacedGlyph[] {
  return preset.glyphs.map(([id, circle], i) => ({ uid: nextUid + i, id, circle }));
}

export function persist(state: AppState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: state.name,
        placed: state.placed,
        caster: state.caster,
        activeCircle: state.activeCircle,
        saved: state.saved,
        nextUid: state.nextUid,
      }),
    );
  } catch {
    /* storage can be unavailable (private mode, quota) — the tool still works */
  }
}

const MODES: CastMode[] = ['attuned', 'improvised', 'ritual'];

export function loadState(): AppState {
  const fallback = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const data = JSON.parse(raw) as Partial<AppState>;
    const caster: CasterState = {
      rank: clampInt(Number(data.caster?.rank ?? BASE_CASTER.rank), 0, 5),
      mpPool: clampInt(Number(data.caster?.mpPool ?? BASE_CASTER.mpPool), 0, MAX_MP),
      sigilCapacity: clampInt(Number(data.caster?.sigilCapacity ?? BASE_CASTER.sigilCapacity), 0, MAX_FP),
      mode: MODES.includes(data.caster?.mode as CastMode) ? (data.caster!.mode as CastMode) : 'attuned',
    };
    const placed = Array.isArray(data.placed)
      ? data.placed
          .filter((p) => p && typeof p.id === 'string' && typeof p.circle === 'number')
          .map((p, i) => ({ uid: i + 1, id: p.id, circle: clampInt(p.circle, 1, Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER))) }))
      : [];
    return {
      name: typeof data.name === 'string' ? data.name : '',
      placed,
      caster,
      activeCircle: clampInt(Number(data.activeCircle ?? 2), 1, Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER))),
      selectedUid: null,
      libraryOpen: false,
      saved: Array.isArray(data.saved) ? (data.saved as SavedSpell[]) : [],
      nextUid: placed.length + 1,
    };
  } catch {
    return fallback;
  }
}
