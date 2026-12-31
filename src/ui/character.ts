import type {Campaign} from '../engine/campaign';
import { derive, mod, percent, signed } from './progression';
import { levels } from './rules';
export type Attribute = 'STR' | 'CON' | 'AGI' | 'DEX' | 'PER' | 'MIND' | 'INT' | 'CHA';
export type CharacterState = {
  campaign?:Campaign; name: string; ancestry: string; level: number; budget: number;
  attributes: Record<Attribute, number>; skills: Record<string, number>;
  augments: Record<string, number>; detriments: Record<string, number>;
  coinRoll: number; picks: Record<string,string>;
};

export const ATTRIBUTES: Attribute[] = ['STR','CON','AGI','DEX','PER','MIND','INT','CHA'];
export const ANCESTRIES: Record<string, {cost:number; mods:Partial<Record<Attribute,number>>; text:string}> = {
  Human:{cost:0,mods:{},text:'Choose one skill for +10% at creation; +5% every fourth level.'},
  Dwarf:{cost:50,mods:{CON:2,STR:1,AGI:-1,CHA:-2},text:'Dwarven language 30%; night vision; +10% metal, stone, cavern and mountain skills; +5% metal craft.'},
  Elf:{cost:50,mods:{AGI:2,CON:-2,CHA:2},text:'Elfish language 30%; +5% Dodge, +10% one hand weapon, and +10% skill or one extra attunement slot.'},
  Halfling:{cost:50,mods:{AGI:3,DEX:3,STR:-4,CON:-2},text:'Common +15%; +10% Stealth, theft and Climbing; +5% throwing weapon.'},
  Orc:{cost:50,mods:{STR:2,CON:2,DEX:2,AGI:1,INT:-1,CHA:-2},text:'Cannot choose Magical Powers at level 1; −10% on CHA tests except Intimidation, which gets +25%; +10% to all survival skills.'},
};

// The book's general, archaic and modern/futuristic skill list. Parenthetical
// attributes are shown as book defaults; 0% entries are highly technical.
export const SKILLS: {group:string; entries:[string,string][]}[] = [
 {group:'General · animals',entries:[['First Aid','0%'],['Animal Training','0%'],['Hunting and Tracking','PER'],['Riding','AGI'],['Taming','0%']]},
 {group:'General · traps and thievery',entries:[['Traps','INT'],['Lockpicking','DEX'],['Pickpocketing','DEX'],['Stealth','AGI'],['Escape Artistry','DEX'],['Disguise','PER'],['Forgery','0%'],['Smuggling','0%']]},
 {group:'General · craft and appraisal',entries:[['Object Evaluation','PER'],['Arcane Evaluation','MIND'],['Weaving','0%'],['Leatherworking','0%'],['Masonry','0%'],['Carpentry','0%'],['Pottery','0%'],['Metalsmith','0%']]},
 {group:'General · athletics and survival',entries:[['Swimming','AGI'],['Climbing','STR'],['Acrobatics','AGI'],['Foraging and Water Sourcing','PER'],['Shelter Building','INT']]},
 {group:'General · social and artistry',entries:[['Negotiation','CHA'],['Persuasion','CHA'],['Intimidation','CHA'],['Deception','CHA'],['Painting','Drawing'],['Drawing','MIND'],['Sculpting','0%'],['Music','DEX'],['Literature','MIND'],['Cooking','0%']]},
 {group:'General · medicine and sciences',entries:[['Surgery','0%'],['Diagnostics','0%'],['Agriculture','0%'],['Archeology','History'],['Botany','0%'],['Ecology','0%'],['Zoology','0%'],['Veterinary','Zoology'],['Law','0%'],['Philosophy','MIND'],['Physics','INT'],['Geography','INT'],['History','INT'],['Theology','MIND'],['Chemistry','0%']]},
 {group:'General · etiquette and combat',entries:[['Clergy Etiquette','CHA'],['Commercial Etiquette','CHA'],['Nobility Etiquette','0%'],['Underworld Etiquette','CHA'],['Interrogation','Intimidation'],['Martial Arts','AGI/Dodge'],['Grappling','AGI+STR'],['Dodge','AGI'],['Shield','CON']]},
 {group:'Archaic · weapons',entries:[['Bows','DEX'],['Crossbows','0%'],['Throwing','DEX'],['Siege','0%'],['Axes · one hand','DEX/DEX'],['Axes · two hand','STR/DEX'],['Swordsmanship','DEX/DEX'],['Clubs and Maces','STR/DEX'],['Hammers','STR/DEX'],['Hammers · two hand','STR/DEX'],['Swordsmanship · two hand','STR/DEX'],['Clubs and Maces · two hand','STR/DEX'],['Flail','DEX/DEX'],['Whip','DEX/DEX'],['Hand','DEX/DEX'],['Lances, Spears and Pikes','DEX/DEX'],['Knife','DEX/DEX'],['Staff','DEX/DEX'],['Polearm','DEX/DEX']]},
 {group:'Archaic · seafaring, blacksmithing, sciences',entries:[['Navigation','0%'],['Ship Maintenance','0%'],['Sailing','0%'],['Weapons Forging','0%'],['Armor Crafting','0%'],['Tool Making','0%'],['Alchemy','INT'],['Astrology','MIND'],['Herbalism','PER'],['Cartography','0%'],['Occult','0%'],['Theory of Magic','0%']]},
 {group:'Modern · medicine and transport',entries:[['Pharmacology','0%'],['Psychiatry','0%'],['Cybernetics','0%'],['Cloning','0%'],['Gene Splicing','0%'],['Driving','DEX'],['Piloting','0%'],['Navigation · modern','0%'],['Maintenance','0%']]},
 {group:'Modern · technology, arts, weapons',entries:[['Software Development','0%'],['Network Security','0%'],['Robotics','0%'],['Digital Forensics','0%'],['Handgun Expertise','DEX/N.A.'],['Rifle Expertise','0%/N.A.'],['Drone Operations','0%'],['Digital Painting','Drawing'],['3D Modeling','0%'],['Photography','0%'],['Graphic Design','0%'],['Video Editing','0%'],['Sound Engineering','0%'],['Animation','0%'],['Explosives','0%']]},
 {group:'Modern · engineering and operations',entries:[['Mechanical Engineering','0%'],['Electrical Engineering','0%'],['Civil Engineering','0%'],['Chemical Engineering','0%'],['Environmental Engineering','0%'],['Aerospace Engineering','0%'],['Industrial Engineering','0%'],['Biomedical Engineering','0%'],['Network Penetration','0%'],['Code Cracking','0%'],['AI Manipulation','0%'],['Digital Footprint Erasure','0%'],['Countermeasures','0%'],['Implant Installation','0%'],['Augment Maintenance','0%'],['Bioware Tuning','0%'],['Neural Interface Programming','0%'],['Urban Navigation','PER'],['Gang Politics','CHA'],['Black Market Trading','0%'],['Graffiti and Urban Messaging','Varies'],['Data Extraction','0%'],['Infiltration','0%'],['Sabotage','0%'],['Counter-Intelligence','0%'],['Weapon Modding','0%'],['Gadgeteering','0%'],['Vehicle Customization','0%'],['Drone Engineering','0%'],['Directed-Energy Weapons','DEX/N.A.'],['Shielding Tech','0%'],['Social Engineering','CHA'],['Propaganda Dissemination','0%'],['Crowd Control Psychology','0%'],['Cognitive Hacking','0%']]},
];

export const AUGMENTS = ['Alluring','Bounty Hunter License','Calm Temperament','Closed Body','Common Sense','Courage','Debt of Gratitude','Diplomatic Immunity','Eloquent','Empathy with Animals','Evasion','Fame','Family or Honored Mentor','Favorite Enemy','Forest Path','Gaze of Truth','Harmless Appearance','Healing Factor','Heightened Senses','Invisible Trail','Light Sleep','Lucky','Malleable Body','Noble Lineage','Photographic Memory','Reputation','Shadow Network','Wealth Inheritance','Wise','Ambidexterity','Berserker’s Fury','Enhanced Reflexes','Fast Motion','Natural Armor','Improved Critical Strike','Instinctive Dodge','Lethal Shot','Long Shot','Pain Resistance','Powerful Attack','Preferred Weapon','Titan Grip','Unarmed Attack','Weapon Acuity','Weapon Specialization','Faith Levels','Magical Powers','Patron','Animal Companion','Arcane Sight','Blood Magic','Elemental Attunement','Extend Magic','Favorable Environment','Increase Magic Range','Magic Resistance','Magic Without Somatic Components','Maxed Spells','Mystic Regeneration','Spell Echo'];
export const DETRIMENTS = ['Addicted','Allergic','Bad Reputation','Bloodthirsty','Code of Honor','Compulsive Behavior','Cowardice','Curiosity','Cursed Weapon or Amulet','Disgusting Habits','Dishonored Family or Mentor','Distraction','Sworn Enemy','Fanatical','Fury','Gallant','Gluttony','Greed','Heavy Sleeper','Inferiority Complex','Intolerance','Kleptomaniac','Magic Restriction','Megalomaniac','Mood','Pacifist','Phobia','Handicapped','Shyness','Soft Hearted','Stubbornness','Weak Will'];

export function blankCharacter(): CharacterState { return {name:'',ancestry:'Human',level:1,budget:500,attributes:{STR:3,CON:3,AGI:3,DEX:3,PER:3,MIND:3,INT:3,CHA:3},skills:{},augments:{},detriments:{},coinRoll:0,picks:{}}; }
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function creationCost(c:CharacterState,cost=derive(c).cost):number { const attrs=ATTRIBUTES.reduce((n,a)=>{for(let v=4;v<=c.attributes[a];v++)n+=v<=16?5:v<=22?10:15;return n},0);return attrs+Object.values(c.skills).reduce((a,b)=>a+b,0)+Object.values(c.augments).reduce((a,b)=>a+b*30,0)-Object.values(c.detriments).reduce((a,b)=>a+b*30,0)+cost; }
export function renderCharacter(c:CharacterState, chapter:number):string {
 const d=derive(c);
 const spent=creationCost(c,d.cost), remaining=c.budget-spent;
 if(remaining<0)d.problems.push('Creation budget exceeded by '+(-remaining)+' points.');
 const stats=ATTRIBUTES.map(a=>{
   const v=d.score(a);
   return `<label class="char-stat"><b>${a} · ${v}</b><input data-char="attribute" data-key="${a}" type="number" min="3" max="17" value="${c.attributes[a]}"><small>${signed(mod(v))} / ${signed(percent(v))}%<br>Test ${3*v+percent(v)+d.penalty(a)}%</small></label>`
 }).join('');
 const {skill,attack,defense,damage,target}=checks(c,d);
 const combatLine=`<p class="char-rule">${skill} · Attack ${attack.value?attack.check+'%':'Untrained'} · Defense ${defense} · Damage ${damage} · Dodge ${target('Dodge','AGI',0).check}%</p>`;
 const skills=SKILLS.map(g=>`<details class="char-group"><summary>${g.group}</summary><div class="char-skill-grid">${g.entries.map(([n,base])=>{
   const sides=base.split('/');
   const fields=sides.map((side,i)=>{
     if(side==='N.A.')return '';
     const key=i?n+' defense':n;
     const cap=side==='0%'?50:40;
     const {value,check}=target(n,side,i);
     const label=sides.length===1?'Score':i?'Defense':'Attack';
     return `<label>${label} ${value}%<small>${value?check+"% test":"Untrained"}</small><input data-char="skill" data-key="${key}" data-cap="${cap}" type="number" min="0" max="${cap}" value="${c.skills[key]||0}" aria-label="${key} points invested"></label>`
   }).join('');
   return `<div class="char-skill"><button class="entry" data-rule="${n}" aria-haspopup="dialog">${n}${d.tags.has(n)?' *':''}<small>${base} · ${d.bonuses[n]?'+'+d.bonuses[n]+'% included':''}  ${d.tags.has(n)?'Double roll bonus':''}</small></button>${fields}</div>`
 }).join('')}</div></details>`).join('');
 const choice=(names:string[],key:'augments'|'detriments',max:number)=>names.map(n=>{
   const options=levels(n,max);
   const sign=key==='augments'?'−':'+';
   return `<div class="char-choice"><button class="entry" data-rule="${n}" aria-haspopup="dialog">${n}<small>${options.length===1?options[0]+' level'+(options[0]>1?'s':''):'Levels '+options[0]+'–'+options.at(-1)} · ${sign}30 pts per level</small></button>
   <select aria-label="${n} levels" data-char="${key}" data-key="${n}">${[0,...options].map(v=>`<option value="${v}" ${v===c[key][n]?'selected':''}>${v||'—'}</option>`).join('')}</select></div>`
 }).join('');
 const chapters=['Origins','Skills','Augments','Detriments','Vitals','Evolution','Kits','Magic','Advancement','Pack','Play','Journal'];
 return `<main class="character-page" data-page="${chapter}"><section class="char-heading"><div><p class="eyebrow">AwarUS · character workshop</p><h2>Character Creation</h2><p>Level ${c.level}　◆　${esc(c.name)||c.ancestry}</p></div><div class="char-budget"><span>POINTS REMAINING</span><strong class="${remaining<0?'over':''}">${remaining}</strong><small>${spent} spent · ${c.budget} budget</small></div><button class="btn" data-act="use-character">Open character spellbook</button></section>
 <nav class="chapters">${chapters.map((v,i)=>`<button data-chapter="${i}" aria-pressed="${chapter===i}">${String(i+1).padStart(2,'0')}　${v}</button>`).join('')}</nav>${d.problems.length?`<div class="char-rule" role="status">${d.problems.join(" ")}</div>`:""}${chapter>0&&chapter<4?'<div class="read-hint">Select a name to read its rules and effects.</div>':''}
 <section class="char-card" ${chapter===0?'':'hidden'}><h3>Concept & ancestry</h3><div class="char-fields"><label>Name<input data-char="name" value="${esc(c.name)}" placeholder="Character name"></label><label>Starting budget<input data-char="budget" type="number" min="0" value="${c.budget}"></label><label>Ancestry<select data-char="ancestry">${Object.keys(ANCESTRIES).map(n=>`<option${c.ancestry===n?' selected':''}>${n}</option>`).join('')}</select></label></div>${d.heritage}<button class="btn" data-chapter="5">Level, ancestry & skill bonuses →</button></section>
 <section class="char-card" ${chapter===0?'':'hidden'}><h3>Attributes <small>Final score above · starting score in box · flat / percentage modifier below</small></h3><div class="char-stats">${stats}</div><p class="char-rule">Each increase from 4–16 costs 5 points. 17–22 costs 10 per point; 23+ costs 15 (starting cap 17 unless GM exception). Ancestry modifiers apply after this cap.</p>${d.combat}</section>
 <section class="char-card" ${chapter===1?'':'hidden'}><h3>Skills <small>1 point per skill percentage point</small></h3><p class="char-rule">Invest at least 10 points in a skill to acquire it. Starting cap is 40% + governing attribute; a skill starting at 0% has a 50% cap. Instinctive skills use their listed attribute; highly technical skills start at 0%. Subskills inherit one quarter of points in a related skill group where the book specifies it.</p>${skills}</section>
 <section class="char-card" ${chapter===2?'':'hidden'}><h3>Augments <small>Maximum 5 augment levels and 3 detriment levels at creation</small></h3><p class="char-rule">Augments cost 30 points per level. Each detriment level adds 30 points. Detriments require GM approval; cannot take an augment that offsets a detriment during creation.</p><div class="char-choice-grid">${choice(AUGMENTS,'augments',5)}</div></section><section class="char-card" ${chapter===3?'':'hidden'}><h3>Detriments</h3><label><input data-field="approved" type="checkbox" ${c.picks.approved?'checked':''}> GM approved</label><p>Up to three levels with GM approval. Each grants 30 points.</p><div class="char-choice-grid">${choice(DETRIMENTS,'detriments',3)}</div></section>
 <section class="char-card" ${chapter===4?'':'hidden'}>${d.vitals}${combatLine}<div><b>Starting wealth</b><strong>${c.coinRoll?`${c.coinRoll*30} CC`: 'Roll 4d6 × 30 CC'}</strong><button class="btn" data-char="roll-coins">Roll 4d6</button></div></section>
 <section class="char-card" ${chapter===5?'':'hidden'}>${d.evolution}</section>
 </main>`;
}

export function checks(c:CharacterState,d=derive(c)){
 function skillValue(name:string,base:string):number {
   const attr=ATTRIBUTES.find(a=>a===base);
   const parent=SKILLS.flatMap(g=>g.entries).find(([n])=>n===base);
   const initial=attr?d.score(attr):base==='AGI+STR'?d.score('AGI')+d.score('STR'):parent?Math.floor(skillValue(base,parent[1])/4):0;
   return initial+(d.b.skills[name]||0)+(c.skills[name]||0)+(d.bonuses[name]||0);
 }
 const baseWeapon=(n:string)=>SKILLS.some(g=>g.entries.some(([k,v])=>n===k&&v.includes('/')))||['Bows','Crossbows','Throwing'].includes(n);
 function target(name:string,side:string,i:number){
   const attr=ATTRIBUTES.find(a=>a===side);
   const value=skillValue(i?name+' defense':name,side)+(i?(d.bonuses[name]||0)+(d.defense[name]||0):d.attack[name]||0);
   const social=side==='CHA'?(d.augLevel('Eloquent')?15:0)-(d.active!=='Chieftains'&&name==='Intimidation'?d.social:0):0;
   const combat=!!i||baseWeapon(name);
   const check=value+(combat&&d.b.owns('Barbarian')&&c.campaign?.bag.some(x=>x.equipped)?-15:0)+(combat&&!i&&c.picks.Prone?-10:0)+(attr?percent(d.score(attr))+d.penalty(attr):0)+social+(side==='0%'&&d.augLevel('Photographic Memory')?5:0);
   return {value,check,side};
 }
 const weapon=d.weapon;
 const skill=weapon?.[0]||'Hand';
 const bases=SKILLS.flatMap(g=>g.entries).find(([n])=>n===skill)![1].split('/');
 const damage=weapon?weapon[3]+' '+(weapon[2]==='—'?'':signed(mod(d.score(weapon[2]==='Light'?'DEX':'STR')))):d.b.owns('Monk')?(c.level<4?'1d4':c.level<8?'1d6':c.level<12?'1d8':'1d10'):['1d4','1d6','1d6+1','1d6+2','2d6'][Math.min(4,d.augLevel('Unarmed Attack'))];
 const defense=d.block?target('Shield','CON',0).check+'% Shield':bases[1]&&bases[1]!=='N.A.'?target(skill,bases[1],1).check+'%':'—';
 const attack=target(skill,bases[0],0);

 const lookup=(key:string)=>{
  const i=Number(key.endsWith(' defense')),name=key.replace(/ defense$/,'');
  const entry=SKILLS.flatMap(g=>g.entries).find(([n])=>n===name);
  const side=entry?.[1].split('/')[i];
  return side&&side!=='N.A.'?target(name,side,i):undefined;
 };
 return {target,lookup,skill,attack,defense,damage};
}
