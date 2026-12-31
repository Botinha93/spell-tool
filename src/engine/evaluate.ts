import {
  ESSENCE_DAMAGE,
  ESSENCE_LABEL,
  ESSENCE_ORDER,
  ESSENCE_TRAITS,
  GLYPH_MAP,
} from '../data/glyphs';
import type {
  BreakdownRow,
  CastingMath,
  CasterState,
  DamageBlock,
  EffectLine,
  EssenceId,
  Evaluation,
  FusionInfo,
  GlyphDef,
  Issue,
  PlacedGlyph,
} from '../types';
import { costOf, d4, effectMult, roman } from './scaling';

interface FusionContext {
  conjure: boolean;
  bind: boolean;
  mend: boolean;
}

interface FusionRule {
  name: string;
  damageType: string | null;
  note: string;
  resolve?: (ctx: FusionContext) => { name: string; damageType: string | null; note?: string };
}

const pairKey = (a: EssenceId, b: EssenceId): string => [a, b].sort().join('|');

/**
 * Compound Essences (Arcane and Magic, Paths of Magic): two Essence glyphs fuse
 * into a combined element. A few pairs resolve differently by verb — Earth +
 * Water is Mud when binding and Acid when conjuring; Water + Flesh is Vitality
 * when mending and Poison otherwise (compare Mire, Acid Spray, Healing Spring
 * and Poison Cloud in the printed spell list).
 */
const FUSIONS: Record<string, FusionRule> = {
  [pairKey('water', 'air')]: {
    name: 'Ice',
    damageType: 'ice',
    note: 'Frozen water that cuts and slows.',
  },
  [pairKey('earth', 'fire')]: {
    name: 'Lava',
    damageType: 'lava',
    note: 'Molten stone that keeps burning.',
  },
  [pairKey('air', 'fire')]: {
    name: 'Electricity',
    damageType: 'lightning',
    note: 'Charged air that leaps and pierces.',
  },
  [pairKey('air', 'weave')]: {
    name: 'Electricity',
    damageType: 'lightning',
    note: 'Charged air that leaps and pierces.',
  },
  [pairKey('fire', 'weave')]: {
    name: 'Electricity',
    damageType: 'lightning',
    note: 'Charged air that leaps and pierces.',
  },
  [pairKey('earth', 'water')]: {
    name: 'Acid',
    damageType: 'acid',
    note: 'Caustic water that eats through armour.',
    resolve: (ctx) =>
      ctx.bind && !ctx.conjure
        ? { name: 'Mud', damageType: 'physical', note: 'Ground that grabs and holds.' }
        : { name: 'Acid', damageType: 'acid' },
  },
  [pairKey('fire', 'water')]: {
    name: 'Steam',
    damageType: 'fire',
    note: 'Scalding vapour that hides the field.',
  },
  [pairKey('flesh', 'water')]: {
    name: 'Poison',
    damageType: 'poison',
    note: 'Toxins carried by water.',
    resolve: (ctx) =>
      ctx.mend
        ? { name: 'Vitality', damageType: null, note: 'Living water that mends over time.' }
        : { name: 'Poison', damageType: 'poison', note: 'Toxins carried by water.' },
  },
  [pairKey('earth', 'flesh')]: {
    name: 'Poison',
    damageType: 'poison',
    note: 'Toxins carried by earth.',
  },
  [pairKey('earth', 'weave')]: {
    name: 'Magnetism',
    damageType: 'force',
    note: 'Stone that pulls and repels.',
  },
  [pairKey('flesh', 'spirit')]: {
    name: 'Animals',
    damageType: null,
    note: 'The living and the lingering, bound together.',
  },
};

/** Flavour notes when a verb works with a particular essence. */
const COMBO_NOTES: { verb: string; essence: EssenceId; text: string }[] = [
  { verb: 'conjure', essence: 'fire', text: 'Sheds light.' },
  { verb: 'bind', essence: 'water', text: 'Suffocates while the spell is active — the target tests against it every round.' },
  { verb: 'bind', essence: 'spirit', text: 'Commands a spirit or holds the dead in place.' },
  { verb: 'bind', essence: 'flesh', text: 'A resisting target opposes the spell with MIND.' },
  { verb: 'sense', essence: 'spirit', text: 'Sees and hears the ethereal and the dead.' },
  { verb: 'sense', essence: 'weave', text: 'Reads active magic and its general nature.' },
  { verb: 'move', essence: 'air', text: 'Wind carries the target.' },
  { verb: 'ward', essence: 'spirit', text: 'Guards against ethereal and decay damage.' },
  { verb: 'warp', essence: 'spirit', text: 'Forces an otherworldly creature back to where it came from.' },
  { verb: 'warp', essence: 'weave', text: 'Unravels an active magical effect.' },
];

interface Item extends PlacedGlyph {
  def: GlyphDef;
}

export function evaluateSpell(placed: PlacedGlyph[], caster: CasterState, options: Record<string,string> = {}): Evaluation {
  const items: Item[] = placed
    .filter((p) => Boolean(GLYPH_MAP[p.id]))
    .map((p) => ({ ...p, def: GLYPH_MAP[p.id] }));

  const byId = (id: string): Item[] => items.filter((i) => i.id === id);
  const has = (id: string): boolean => items.some((i) => i.id === id);
  const multiplier=(g:Item,n=g.circle)=>options.baseStack&&items.some(x=>x.id===g.id&&x.circle===g.circle&&x.uid<g.uid)?1:effectMult(n);
  const multSum = (id: string): number =>
    byId(id).reduce((sum, g) => sum + multiplier(g), 0);

  const verbs = items.filter((i) => i.def.kind === 'verb');
  const essences = items.filter((i) => i.def.kind === 'essence');
  const shaping = items.filter((i) => i.def.kind === 'shaping');

  const glyphCount = items.length;
  const shift=(options.maxed?2:0)+(options.extend?1:0);
  const price=(i:Item)=>Math.max(1,costOf(i.def.cost,i.circle+shift)-Number(options['discount'+i.id]||0));
  const discount=options.affinity&&has(options.affinity)?1:0;
  const extra=-(options.transmute&&has('warp')?1:0)+Number(!!options.range)+2*Number(!!options.silent)-discount;
  const totalCost = items.length?Math.max(1,items.reduce((s,i)=>s+price(i),0)+extra):0;
  const maxCircle = items.reduce((m, i) => Math.max(m, i.circle), 0);

  const hasVerb = verbs.length > 0;
  const hasEssence = essences.length > 0;
  const hasConjure = has('conjure');
  const hasWarp = has('warp');
  const hasBind = has('bind');
  const hasMend = has('mend');
  const pureForce = hasVerb && !hasEssence && has('move');

  // ------------------------------------------------------------- Amplify ---
  // "One glyph counts as 1 circle higher, for effect only." Read literally,
  // the Scaling Rule would turn a circle-5 Amplify into +15 circles (Inferno at
  // 210d4); here Amplify adds its own circle number, so circle n adds n
  // effective circles. The tool says so in the effect line so the table can
  // rule otherwise.
  const amplifyBonus = byId('amplify').reduce((sum, g) => sum + g.circle, 0);

  const damagingEssences = essences.filter((e) => Boolean(ESSENCE_DAMAGE[e.def.essence!]));
  let primaryUid: number | null = null;
  if (amplifyBonus > 0) {
    const pool = hasConjure && damagingEssences.length > 0
      ? damagingEssences
      : items.filter((i) => i.def.kind !== 'shaping');
    if (pool.length > 0) {
      primaryUid = pool.reduce((best, it) => (it.circle > best.circle ? it : best), pool[0]).uid;
    }
  }
  const ampFor = (uid: number): number => (uid === primaryUid ? amplifyBonus : 0);
  const effCircle = (item: Item): number => item.circle + ampFor(item.uid);

  // -------------------------------------------------------------- Fusions ---
  const ctx: FusionContext = { conjure: hasConjure, bind: hasBind, mend: hasMend };
  const distinctEssences = ESSENCE_ORDER.filter((id) => essences.some((e) => e.def.essence === id));

  const fusions: FusionInfo[] = [];
  const fusionIndex = new Map<string, FusionInfo>();

  for (let i = 0; i < distinctEssences.length; i += 1) {
    for (let j = i + 1; j < distinctEssences.length; j += 1) {
      const a = distinctEssences[i];
      const b = distinctEssences[j];
      const rule = FUSIONS[pairKey(a, b)];
      if (!rule) continue;
      const key=pairKey(a,b);
      const choices:Record<string,string[]>={'earth|water':['Acid','Mud','Poison'],'fire|water':['Smoke','Steam'],'flesh|water':['Poison','Vitality']};
      const choice=options.fusion;
      const resolved = choices[key]?.includes(choice)
        ? {name:choice,damageType:({Mud:'physical',Acid:'acid',Steam:'fire',Poison:'poison'} as Record<string,string>)[choice]??null,note:'Chosen sub-path'}
        : rule.resolve ? rule.resolve(ctx) : rule;
      const existing = fusionIndex.get(resolved.name);
      if (existing) {
        if (!existing.parts.includes(a)) existing.parts.push(a);
        if (!existing.parts.includes(b)) existing.parts.push(b);
      } else {
        const info: FusionInfo = {
          name: resolved.name,
          parts: [a, b],
          damageType: resolved.damageType,
          note: resolved.note ?? rule.note,
        };
        fusionIndex.set(info.name, info);
        fusions.push(info);
      }
    }
  }
  const fusedIds = new Set<EssenceId>(fusions.flatMap((f) => f.parts));

  // -------------------------------------------------------------- Damage ---
  const damage: DamageBlock[] = [];

  const circleDetail = (copies: Item[]): string =>
    copies
      .map((c) => {
        const amp = ampFor(c.uid);
        return `circle ${roman(c.circle)} (×${multiplier(c)})${amp ? ` · Amplify +${amp}` : ''}`;
      })
      .join(', ');

  if (hasConjure && essences.length > 0) {
    // Fused elements work at the higher circle of the two glyphs.
    for (const fusion of fusions) {
      if (!fusion.damageType) continue;
      const involved = essences.filter((e) => fusion.parts.includes(e.def.essence!));
      const top = involved.reduce((m, e) => Math.max(m, effCircle(e)), 0);
      damage.push({
        label: `${fusion.name} damage`,
        dice: effectMult(top),
        type: fusion.damageType,
        detail: `${fusion.parts.map((p) => ESSENCE_LABEL[p]).join(' + ')} fused — works at the higher circle (${roman(top)})`,
      });
    }

    // Essences that did not fuse with anything deal their own damage; copies
    // of the same essence add their dice together.
    const lone = essences.filter((e) => !fusedIds.has(e.def.essence!));
    const pooled = new Map<EssenceId, { dice: number; copies: Item[] }>();
    for (const e of lone) {
      const id = e.def.essence!;
      if (!ESSENCE_DAMAGE[id]) continue;
      const entry = pooled.get(id) ?? { dice: 0, copies: [] };
      entry.dice += multiplier(e,effCircle(e));
      entry.copies.push(e);
      pooled.set(id, entry);
    }
    for (const [id, entry] of pooled) {
      const info = ESSENCE_DAMAGE[id]!;
      damage.push({
        label: info.label,
        dice: entry.dice,
        type: info.type,
        detail: `${ESSENCE_LABEL[id]} — ${circleDetail(entry.copies)}`,
      });
    }
  }

  // -------------------------------------------------------------- Effects ---
  const effects: EffectLine[] = [];

  const chainAdds = multSum('chain');
  effects.push({
    label: 'Targets',
    value: `${1 + chainAdds}`,
    detail: chainAdds > 0 ? `Chain adds ${chainAdds}` : undefined,
    tone: chainAdds > 0 ? 'magic' : 'default',
  });

  const reach = (options.range?4:2) * multSum('reach');
  effects.push({
    label: 'Range',
    value: reach > 0 ? `${reach} m` : 'Touch',
    detail: reach > 0 ? 'Reach — 2 m per step' : undefined,
    tone: reach > 0 ? 'magic' : 'default',
  });

  const spread = multSum('spread');
  if (spread > 0) {
    effects.push({
      label: 'Area',
      value: `${spread} m radius`,
      detail: 'Spread — 1 m radius per step',
      tone: 'magic',
    });
  }

  const lingerSteps = multSum('linger')*(options.extend?2:1);
  const anchor = has('anchor');
  const delay = has('delay');
  const durationDetails: string[] = [];
  if (lingerSteps > 0) durationDetails.push(`Linger — ${lingerSteps * 2} rounds`);
  if (anchor) durationDetails.push('Anchor — no concentration');
  if (delay) durationDetails.push('Delay — triggers on a named condition');
  if (durationDetails.length > 0) {
    effects.push({
      label: 'Duration',
      value: lingerSteps > 0 ? `${lingerSteps * 2} rounds` : delay ? 'Held' : 'Sustained',
      detail: durationDetails.join(' · '),
      tone: 'magic',
    });
  } else {
    effects.push({ label: 'Duration', value: 'Instant' });
  }

  const ward = multSum('ward');
  if (ward > 0) {
    const warded = distinctEssences.length === 1
      ? `${ESSENCE_LABEL[distinctEssences[0]].toLowerCase()} essence`
      : 'the paired essence';
    effects.push({
      label: 'Protection',
      value: `Absorbs PI ${ward}`,
      detail: `Ward — absorbs ${ward} Protection Index of ${warded}`,
      tone: 'good',
    });
  }

  const mend = multSum('mend');
  if (mend > 0) {
    if (essences.some((e) => e.def.essence === 'flesh')) {
      effects.push({
        label: 'Healing',
        value: `Restores ${mend * 2} HP`,
        detail: 'Mend with Flesh — 2 HP per step',
        tone: 'good',
      });
    } else {
      effects.push({
        label: 'Repair',
        value: 'Repairs an object',
        detail: 'Mend without Flesh restores no HP',
        tone: 'good',
      });
    }
  }

  const bind = multSum('bind');
  if (bind > 0) {
    effects.push({
      label: 'Binding',
      value: `Opposed value ${bind * 4}`,
      detail: 'Bind — restrains or commands, 4 per step',
      tone: 'magic',
    });
  }

  const move = multSum('move');
  if (move > 0) {
    effects.push({
      label: 'Force',
      value: `Shoves or lifts ${move * 25} kg`,
      detail: pureForce ? 'Pure force — no Essence needed' : 'Move — 25 kg per step',
      tone: pureForce ? 'magic' : 'default',
    });
  }

  const sense = multSum('sense');
  if (sense > 0) {
    effects.push({
      label: 'Perception',
      value: `Through the essence up to ${sense * 2} m`,
      detail: 'Sense — no roll needed',
      tone: 'magic',
    });
  }

  const pierce = multSum('pierce')+Number(!!options.mental&&has('weave'));
  if (pierce > 0) {
    effects.push({
      label: 'Armour piercing',
      value: `−${pierce} Protection`,
      detail: 'Pierce reduces the target’s Protection',
      tone: 'danger',
    });
  }

  // Warp's own indirect damage (when there is no Conjure to carry the essence)
  if (hasWarp && !hasConjure) {
    const warpSteps = multSum('warp');
    effects.push({
      label: 'Indirect harm',
      value: `${d4(warpSteps)} indirect`,
      detail: 'Warp — only if the change is harmful',
      tone: 'danger',
    });
  }

  if (amplifyBonus > 0 && primaryUid !== null) {
    const target = items.find((i) => i.uid === primaryUid)!;
    effects.push({
      label: 'Amplified',
      value: `+${amplifyBonus} effective circles`,
      detail: `${target.def.name} counts as circle ${roman(target.circle + amplifyBonus)} for effect only — ${byId('amplify')
        .map((g) => `Amplify in circle ${roman(g.circle)} adds ${g.circle}`)
        .join(', ')}`,
      tone: 'magic',
    });
  }

  if (has('veil')) {
    effects.push({
      label: 'Subtlety',
      value: 'No visible or audible sign',
      detail: 'Veil — the casting cannot be noticed',
      tone: 'magic',
    });
  }

  const essenceSet = new Set(distinctEssences);
  for (const combo of COMBO_NOTES) {
    if (has(combo.verb) && essenceSet.has(combo.essence)) {
      effects.push({ label: 'Note', value: combo.text, tone: 'default' });
    }
  }

  if (distinctEssences.length > 0) {
    effects.push({
      label: 'Essence',
      value: distinctEssences.map((id) => ESSENCE_LABEL[id]).join(' + '),
      detail: distinctEssences
        .map((id) => `${ESSENCE_LABEL[id]} — ${ESSENCE_TRAITS[id]}`)
        .join(' · '),
      tone: 'default',
    });
  }

  // ------------------------------------------------------------- Casting ---
  const shapingCount = shaping.length;
  const hastenReduction = multSum('hasten');
  const baseActions = 1 + shapingCount;
  const afterHasten = Math.max(1, baseActions - hastenReduction);

  let modeActions = 0;
  let modeNote = '';
  if (caster.mode === 'improvised') {
    modeActions = 1;
    modeNote = 'Improvised casting takes one extra action.';
  } else if (caster.mode === 'ritual') {
    const over = Math.max(0, glyphCount - caster.sigilCapacity);
    modeActions = over;
    modeNote = over > 0
      ? `Ritual adds ${over} extra action${over === 1 ? '' : 's'} for the glyphs over your Sigil Capacity.`
      : 'A ritual adds nothing while the spell fits your Sigil Capacity.';
  } else {
    modeNote = 'Attuned spells cast at normal speed.';
  }

  const actions = afterHasten + modeActions;
  const casting: CastingMath = {
    mode: caster.mode,
    baseActions,
    shapingCount,
    hastenReduction,
    modeActions,
    modeNote,
  };

  if (hastenReduction > 0) {
    effects.push({
      label: 'Swiftness',
      value: `−${Math.min(hastenReduction, baseActions - 1)} cast actions (minimum 1)`,
      detail: 'Hasten — cuts the casting time',
      tone: 'magic',
    });
  }

  // -------------------------------------------------------------- Issues ---
  const issues: Issue[] = [];

  if (glyphCount === 0) {
    issues.push({
      severity: 'note',
      text: 'An empty circle. Pick glyphs from the palette to begin weaving.',
    });
  } else {
    if (!hasVerb) {
      issues.push({
        severity: 'error',
        text: 'Every spell needs at least one Verb — a glyph that says what the magic does.',
      });
    }
    if (!hasEssence && !pureForce) {
      issues.push({
        severity: 'error',
        text: 'Every spell needs at least one Essence. Only pure force — Move with no Essence — skips it.',
      });
    }
    if (hasConjure && !hasEssence) {
      issues.push({
        severity: 'error',
        text: 'Conjure needs an Essence to manifest. Pair it with an Essence glyph.',
      });
    }
    if (hasMend && !essences.some((e) => e.def.essence === 'flesh')) {
      issues.push({
        severity: 'note',
        text: 'Mend without Flesh repairs an object instead of healing.',
      });
    }
    if (hasWarp && !hasConjure && essences.length === 0) {
      issues.push({
        severity: 'warn',
        text: 'Warp without Conjure only changes a target that already exists — add an Essence.',
      });
    }
  }

  if (glyphCount > caster.sigilCapacity) {
    const over = glyphCount - caster.sigilCapacity;
    if (caster.mode === 'ritual') {
      issues.push({
        severity: 'note',
        text: `Uses ${glyphCount} glyphs against a Sigil Capacity of ${caster.sigilCapacity}: the ritual adds ${over} extra action${over === 1 ? '' : 's'}.`,
      });
    } else {
      issues.push({
        severity: 'error',
        text: `Uses ${glyphCount} glyphs but your Sigil Capacity is ${caster.sigilCapacity}. Raise FP or cast it as a ritual.`,
      });
    }
  }

  if (totalCost > caster.mpPool) {
    issues.push({
      severity: 'error',
      text: `Costs ${totalCost} MP but your pool holds ${caster.mpPool} MP. Deeper circles or fewer glyphs are needed.`,
    });
  }

  for (const flag of ['anchor', 'delay', 'veil']) {
    if (byId(flag).length > 1) {
      issues.push({
        severity: 'warn',
        text: `${GLYPH_MAP[flag].name} is a flag: one copy is enough, extra copies only cost MP.`,
      });
    }
  }

  if(options.environment)damage.push({label:'Favorable environment',dice:1,type:damage[0]?.type||'bonus',detail:'Active condition'});
  if(options.radiant)for(const hit of damage){hit.type='radiant';hit.label='Radiant damage'}
  if(shift||extra||options.range||discount)effects.push({label:'Price adjustments',value:'+'+shift+' circles per glyph',detail:'Range +'+Number(!!options.range)+' · Silent +'+2*Number(!!options.silent)+' · Affinity −'+discount});
  if(options.silent)effects.push({label:'Veil',value:'No visible or audible casting'});
  if(options.maxed)effects.push({label:'Maxed',value:'Full dice results'});
  const valid = glyphCount > 0 && issues.every((i) => i.severity !== 'error');

  // ----------------------------------------------------------- Breakdown ---
  const kindOrder: Record<string, number> = { verb: 0, essence: 1, shaping: 2 };
  const breakdown: BreakdownRow[] = items
    .slice()
    .sort((a, b) => kindOrder[a.def.kind] - kindOrder[b.def.kind] || b.circle - a.circle || a.uid - b.uid)
    .map((i) => ({
      uid: i.uid,
      id: i.id,
      name: i.def.name,
      kind: i.def.kind,
      color: i.def.color,
      circle: i.circle,
      baseCost: i.def.cost,
      cost: price(i),
      multiplier: multiplier(i),
      amplified: ampFor(i.uid),
    }));

  // -------------------------------------------------------- School & aura ---
  let school = distinctEssences.map((id) => ESSENCE_LABEL[id]).join(' + ');
  if (fusions.length > 0) school += ` → ${fusions.map((f) => f.name).join(' / ')}`;
  if (school === '' && pureForce) school = 'Pure force';
  if (school === '') school = 'Unformed';

  const primaryEssence = essences.slice().sort((a, b) => effCircle(b) - effCircle(a))[0];
  const aura = primaryEssence ? primaryEssence.def.color : pureForce ? '#9fc6d8' : '#b9a6ff';

  return {
    items,
    glyphCount,
    maxed:!!options.maxed,
    totalCost,
    maxCircle,
    actions,
    casting,
    hasVerb,
    hasEssence,
    pureForce,
    damage,
    effects,
    fusion: fusions[0] ?? null,
    fusions,
    issues,
    valid,
    breakdown,
    school,
    aura,
    verbIds: verbs.map((v) => v.id),
    essenceIds: distinctEssences,
    shapingIds: shaping.map((s) => s.id),
  };
}
