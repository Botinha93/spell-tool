import type { PresetSpell } from '../types';

type GlyphTuple = [string, number];
type Rest = [id: string, name: string, school: string, bookMp: number, glyphs: GlyphTuple[], effect: string];

const spell = ([id, name, school, bookMp, glyphs, effect]: Rest): PresetSpell => ({
  id,
  name,
  school,
  bookMp,
  glyphs,
  effect,
});

/**
 * The printed spell list of AwarUS (Arcane and Magic, §8.8).
 * Each glyph is given at the circle printed in the book; the MP values are
 * recomputed by the Scaling Rule, so the list doubles as a worked example.
 */
export const PRESET_SPELLS: PresetSpell[] = [
  // ------------------------------------------------------------------ Fire ---
  spell(['spark', 'Spark', 'Fire', 3, [['conjure', 1], ['fire', 1]],
    'The caster throws a dart of flame by touch or a short throw, dealing 1d4 fire damage.']),
  spell(['fire-bolt', 'Fire Bolt', 'Fire', 7, [['conjure', 2], ['fire', 2], ['reach', 1]],
    'A bolt of fire hits a target up to 2 meters away, dealing 3d4 fire damage.']),
  spell(['cinder-spray', 'Cinder Spray', 'Fire', 8, [['conjure', 2], ['fire', 2], ['chain', 2]],
    'The fire splits between two targets, dealing 3d4 fire damage to each of them.']),
  spell(['fireball', 'Fireball', 'Fire', 15, [['conjure', 3], ['fire', 3], ['spread', 3]],
    'A ball of fire explodes in a burst, dealing 6d4 fire damage to everyone in the radius. Takes 2 actions to cast.']),
  spell(['wall-of-flame', 'Wall of Flame', 'Fire', 16, [['conjure', 3], ['fire', 3], ['spread', 2], ['linger', 3]],
    'Creates a burning line of fire that stays in place for several rounds.']),
  spell(['ember-ward', 'Ember Ward', 'Fire', 6, [['ward', 2], ['fire', 2]],
    'Flames cover the caster, absorbing PI 3 and burning anyone who strikes them.']),
  spell(['inferno', 'Inferno', 'Fire', 35, [['conjure', 5], ['fire', 5], ['spread', 5], ['amplify', 5]],
    'A wide area is engulfed in fire, dealing 15d4 fire damage (Amplify pushes it even higher). This spell can take most of a day’s MP.']),
  spell(['beacon', 'Beacon', 'Fire', 6, [['conjure', 1], ['fire', 1], ['linger', 3]],
    'Creates a steady light that lasts for hours, it gives off almost no heat.']),

  // ---------------------------------------------------------- Water and Ice ---
  spell(['water-jet', 'Water Jet', 'Water', 7, [['conjure', 2], ['water', 2], ['reach', 1]],
    'A jet of water hits a target for 3d4 impact damage and may push them back.']),
  spell(['frost-shard', 'Frost Shard', 'Water + Air (Ice)', 8, [['conjure', 2], ['water', 2], ['air', 2]],
    'Ice sub-path, a shard of ice deals 3d4 damage and the target is slowed by the cold and wet.']),
  spell(['drowning-grip', 'Drowning Grip', 'Water', 9, [['bind', 3], ['water', 3]],
    'Water fills the target’s lungs, the target suffocates while the spell is active. Resisting: the target makes an opposed test every round.']),
  spell(['fog-bank', 'Fog Bank', 'Water', 12, [['conjure', 2], ['water', 2], ['spread', 3]],
    'Creates a heavy fog that covers a wide area, blocking vision.']),
  spell(['frost-armor', 'Frost Armor', 'Water + Air (Ice)', 10, [['ward', 3], ['water', 2], ['air', 2]],
    'Ice sub-path, plates of ice cover the target, absorbing PI 4 and chilling anyone who attacks them.']),
  spell(['healing-spring', 'Healing Spring', 'Water + Flesh (Vitality)', 12, [['mend', 3], ['water', 2], ['flesh', 2], ['linger', 2]],
    'Vitality sub-path, heals the target over several rounds.']),
  spell(['wave', 'Wave', 'Water', 12, [['move', 3], ['water', 3], ['spread', 3]],
    'A surge of water pushes a group of creatures back and knocks them prone.']),

  // ---------------------------------------------------------- Air and Storm ---
  spell(['gust', 'Gust', 'Air', 2, [['move', 1], ['air', 1]],
    'A shove of wind that moves a light object or staggers an enemy.']),
  spell(['wind-blade', 'Wind Blade', 'Air', 7, [['conjure', 2], ['air', 2], ['reach', 1]],
    'A crescent of cutting air that deals 3d4 cutting damage at range.']),
  spell(['thunderclap', 'Thunderclap', 'Air', 10, [['conjure', 2], ['air', 2], ['spread', 2]],
    'A burst of sound that deafens and staggers nearby enemies.']),
  spell(['lightning', 'Lightning', 'Air + Fire (Electricity)', 18, [['conjure', 3], ['air', 3], ['fire', 3], ['pierce', 3]],
    'Electricity sub-path, deals 6d4 damage and ignores much of the target’s armor.']),
  spell(['feather-fall', 'Feather Fall', 'Air', 3, [['bind', 1], ['air', 1]],
    'Slows a falling creature or object until it drifts down safely.']),
  spell(['ride-the-wind', 'Ride the Wind', 'Air', 9, [['move', 3], ['air', 3], ['linger', 3]],
    'The target flies for the duration of the spell.']),

  // -------------------------------------------------------- Earth and Stone ---
  spell(['stone-fist', 'Stone Fist', 'Earth', 6, [['conjure', 2], ['earth', 2]],
    'A hammer of rock deals 3d4 physical damage in melee.']),
  spell(['stone-wall', 'Stone Wall', 'Earth', 11, [['conjure', 3], ['earth', 3], ['linger', 2]],
    'Raises a solid wall of stone that stands for the duration of the spell.']),
  spell(['tremor', 'Tremor', 'Earth', 12, [['move', 3], ['earth', 3], ['spread', 3]],
    'The ground shakes, knocking a group of creatures prone.']),
  spell(['skin-of-stone', 'Skin of Stone', 'Earth', 9, [['ward', 3], ['earth', 3]],
    'The target’s skin hardens into rock, absorbing PI 5.']),
  spell(['mire', 'Mire', 'Earth + Water (Mud)', 8, [['bind', 2], ['earth', 2], ['water', 2]],
    'Mud sub-path, the ground turns to mud, grabbing and holding anyone in the area.']),
  spell(['entomb', 'Entomb', 'Earth', 12, [['bind', 4], ['earth', 4]],
    'Stone closes around a single target and holds it in place.']),

  // -------------------------------------------------------- Flesh and Life ---
  spell(['mend-wounds', 'Mend Wounds', 'Flesh', 6, [['mend', 2], ['flesh', 2]],
    'Heals an injured ally by touch.']),
  spell(['greater-heal', 'Greater Heal', 'Flesh', 12, [['mend', 4], ['flesh', 4]],
    'A much deeper healing for a single target.']),
  spell(['cleanse', 'Cleanse', 'Flesh', 6, [['warp', 2], ['flesh', 2]],
    'Neutralizes a poison or disease.']),
  spell(['bolster', 'Bolster', 'Flesh', 8, [['bind', 2], ['flesh', 2], ['linger', 2]],
    'Raises one of the target’s Body attributes for the duration of the spell.']),
  spell(['slumber', 'Slumber', 'Flesh', 9, [['bind', 3], ['flesh', 3]],
    'The target falls into a deep sleep. Resisting: target can resist this spell by doing an opposed MIND test.']),
  spell(['beast-shape', 'Beast Shape', 'Flesh', 12, [['warp', 4], ['flesh', 4]],
    'Transforms the target into a beast form. The participant must be willing to receive the spell.']),
  spell(['regeneration', 'Regeneration', 'Flesh', 21, [['mend', 4], ['flesh', 4], ['linger', 3], ['anchor', 3]],
    'Heals the target over time without needing concentration.']),

  // ----------------------------------------------------------------- Spirit ---
  spell(['spirit-sight', 'Spirit Sight', 'Spirit', 4, [['sense', 2], ['spirit', 2]],
    'The caster can see and hear the ethereal and the dead nearby.']),
  spell(['speak-with-dead', 'Speak with Dead', 'Spirit', 9, [['bind', 3], ['spirit', 3]],
    'Compels a lingering spirit to answer the caster’s questions.']),
  spell(['dread', 'Dread', 'Spirit', 15, [['bind', 3], ['spirit', 3], ['spread', 3]],
    'Fear takes hold of everyone in the area. Resisting: targets can resist this spell by doing an opposed MIND test.']),
  spell(['ghost-mantle', 'Ghost Mantle', 'Spirit', 9, [['ward', 3], ['spirit', 3]],
    'A shroud that protects the target against ethereal and decay damage.']),
  spell(['bind-spirit', 'Bind Spirit', 'Spirit', 12, [['bind', 4], ['spirit', 4]],
    'Traps a spirit or holds an undead creature in place.']),
  spell(['banish', 'Banish', 'Spirit', 12, [['warp', 4], ['spirit', 4]],
    'Forces an otherworldly creature back to where it came from.']),

  // ------------------------------------------------------------- The Weave ---
  spell(['detect-magic', 'Detect Magic', 'Weave', 6, [['sense', 2], ['weave', 2]],
    'Reveals active magic nearby and its general nature.']),
  spell(['mind-spike', 'Mind Spike', 'Weave', 18, [['conjure', 3], ['weave', 3], ['pierce', 3]],
    'Deals 6d4 psychic damage, piercing mental defenses.']),
  spell(['mage-armor', 'Mage Armor', 'Weave', 15, [['ward', 3], ['weave', 3], ['linger', 3]],
    'A field of force that absorbs PI 5 for the duration of the spell.']),
  spell(['charm', 'Charm', 'Weave + Flesh', 15, [['bind', 3], ['weave', 3], ['flesh', 3]],
    'Changes the target’s attitude toward the caster. Resisting: target can resist this spell by doing an opposed MIND test.']),
  spell(['telekinesis', 'Telekinesis', 'Weave', 9, [['move', 3], ['weave', 3]],
    'Lifts and throws objects at a distance using only the caster’s will.']),
  spell(['dispel', 'Dispel', 'Weave', 12, [['warp', 3], ['weave', 3]],
    'Unravels an active magical effect.']),
  spell(['counterspell', 'Counterspell', 'Weave', 24, [['warp', 4], ['weave', 4], ['hasten', 4]],
    'Used as a reaction, stops a spell as it is being cast.']),
  spell(['enchant-item', 'Enchant Item', 'Weave', 21, [['warp', 3], ['weave', 3], ['anchor', 3], ['linger', 3]],
    'Binds a lasting effect to an object, must be cast as a ritual.']),
  spell(['portal', 'Portal', 'Weave', 25, [['warp', 5], ['weave', 5], ['reach', 5]],
    'Opens a gateway to a distant location the caster knows.']),

  // ------------------------------------------------ Fusions and Cataclysms ---
  spell(['acid-spray', 'Acid Spray', 'Earth + Water (Acid)', 18, [['conjure', 3], ['earth', 3], ['water', 3], ['spread', 3]],
    'Acid sub-path, deals 6d4 damage in an area and eats away at armor.']),
  spell(['poison-cloud', 'Poison Cloud', 'Water + Flesh (Poison)', 21, [['conjure', 3], ['water', 3], ['flesh', 3], ['spread', 3], ['linger', 3]],
    'Poison sub-path, a toxic cloud that deals damage every round to anyone inside it.']),
  spell(['lava-burst', 'Lava Burst', 'Fire + Earth (Lava)', 24, [['conjure', 4], ['fire', 4], ['earth', 4], ['spread', 4]],
    'Lava sub-path, deals 10d4 damage and leaves the ground burning and hard to cross.']),
  spell(['steam-scald', 'Steam Scald', 'Fire + Water (Steam)', 18, [['conjure', 3], ['fire', 3], ['water', 3], ['spread', 3]],
    'Steam sub-path, deals 6d4 damage and blocks vision in the area.']),
  spell(['maelstrom', 'Maelstrom', 'Air + Fire + Weave (Electricity)', 48, [['conjure', 6], ['air', 6], ['fire', 6], ['weave', 6], ['spread', 6]],
    'A storm of lightning and wind, a legendary spell for magicians with a very deep MP pool.']),

  // --------------------------------------------------- Utility and Ritual ---
  spell(['light', 'Light', 'Fire', 3, [['conjure', 1], ['fire', 1]],
    'Creates a floating light that can be left behind.']),
  spell(['mending', 'Mending', 'Earth', 3, [['mend', 1], ['earth', 1]],
    'Repairs a small broken object.']),
  spell(['farsight', 'Farsight', 'Weave', 12, [['sense', 3], ['weave', 3], ['reach', 3]],
    'Lets the caster see a distant location they know.']),
  spell(['silence', 'Silence', 'Air', 10, [['bind', 2], ['air', 2], ['spread', 2]],
    'Removes all sound inside the area.']),
  spell(['unseen-servant', 'Unseen Servant', 'Weave', 15, [['conjure', 2], ['weave', 2], ['anchor', 2], ['linger', 3]],
    'An invisible force that carries and fetches things for the caster for the duration of the spell.']),
  spell(['ward-threshold', 'Ward Threshold', 'Weave', 18, [['ward', 3], ['weave', 3], ['delay', 3], ['linger', 3]],
    'A magical trap that triggers on a condition named by the caster, must be cast as a ritual.']),
];

export const PRESET_MAP: Record<string, PresetSpell> = Object.fromEntries(
  PRESET_SPELLS.map((s) => [s.id, s]),
);
