import { benefits, campaign } from '../engine/campaign';
import { armor, arms, shields } from '../data/equipment';
import body from '../data/body.json';
import { ANCESTRIES, ATTRIBUTES, SKILLS, type Attribute, type CharacterState } from './character';
import { CASTER_RANKS } from '../data/casters';

type Upgrade = [string, Partial<Record<Attribute,number>>, string];
const tribes:Record<string,Upgrade[]> = {
 Dwarf:[
  ['Lonely Mountain',{CON:1},'+10% melee attack of choice, 1 fire PI, +5% crafting and tests involving precious stones.'],
  ['Greymountain',{CHA:1},'+10% Commercial Etiquette, Negotiation, Persuasion and one craft or smith skill. +5% Object Evaluation.']],
 Elf:[
  ['Woodland',{DEX:1},'+10% Dodge and +5% Stealth, doubled in forests. +5% one-handed attack and +5% Climbing or Acrobatics.'],
  ['Highland',{},'+10% Bows, Animals, Diplomacy and Commercial Etiquette. +5% Negotiation.'],
  ['Scholarly',{INT:1},'+10% to three craft, smith, science or medicine skills. Requires Magical Powers. +1 Focus and +4 MP.']],
 Halfling:[
  ['Half-burrow',{CHA:2},'+10% Negotiation and +5% attack and defense with one one-handed weapon.'],
  ['Bucklerers',{CON:2,STR:2},'+5% Shield and one Weapon Specialization level. Always equip a shield in combat.'],
  ['Firehearth',{CON:1,STR:1},'Bounty Hunter License. Split 10% between Knife attack and defense. +5% Survival, Stealth, Lockpicking, Pickpocketing and Object Evaluation.']],
 Orc:[
  ['Berserkers',{},'+5 HP and gain Berserker’s Fury or raise it by one level. Split 15% between one weapon’s attack and defense.'],
  ['Chieftains',{CHA:3,STR:1,CON:1,INT:2},'Remove the orc penalty on Charisma skills.'],
  ['Shamans',{MIND:2},'+10% Theology. Orc spirituality checks are easy. With Faith, gain 1 extra Faith Point per level-up.'],
  ['Badlands Orcs',{CON:4,AGI:1,DEX:1},'Immune to exhaustion. +15% Survival, +10% Bows. Split 15% between one melee weapon’s attack and defense.']]
};
export const signed=(v:number)=>v>0?'+'+v:String(v);
export const mod=(v:number)=>v<4?-2:v<8?-1:v<12?0:v<20?Math.floor((v-10)/2):Math.floor(v/4);
export const percent=(v:number)=>v<10?v-9:v<20?(v-10)*2:v;
const die=(l:number)=>l<5?4:l<10?6:l<15?8:l<20?10:12;
const fixed=(l:number)=>l<3?0:l<7?2:l<11?3:l<15?4:l<19?5:6;

export function derive(c:CharacterState) {
 const p=c.picks;
 const b=benefits(c), {owns,gear}=b, record=campaign(c);
 const stopped=!!(p.Stunned||p.Paralyzed||p.Unconscious||p.Petrified);
 const castAttr:Attribute=owns('Druid')?'MIND':owns('Ranger')?'PER':owns('Bard')?'CHA':'INT';
 const other=p.parent===c.ancestry?'':p.parent;
 const parents=[c.ancestry,other];
 const half=!!other&&parents.includes('Human');
 const race=parents.includes('Orc')?'Orc':half?parents.find(x=>x!=='Human')!:c.ancestry;
 const unlock=half?4:5;
 const scale=(v:number)=>half&&v?Math.sign(v)*Math.max(1,Math.floor(Math.abs(v)/2)):v;
 const choices=[...(tribes[race]||[]),...(race==='Orc'&&!half&&other?tribes[parents.find(x=>x!=='Orc')!]||[]:[])];
 const tribe=choices.find(t=>t[0]===p.tribe);
 const active=c.level>=unlock?tribe?.[0]:'';
 const aug={...c.augments};
 for(const [name,value] of Object.entries(b.aug))aug[name]=(aug[name]||0)+value;
 // Tribal upgrades hand out an augment level for free (received in full, even for half-blooded characters).
 const granted:Record<string,number>={};
 if(active==='Berserkers')granted['Berserker’s Fury']=1;
 if(active==='Bucklerers')granted['Weapon Specialization']=1;
 if(active==='Firehearth')granted['Bounty Hunter License']=1;
 const augLevel=(name:string)=>(aug[name]||0)+(granted[name]||0);
 const milestones=Array.from({length:c.level-1},(_,i)=>i+2);
 function score(a:Attribute,l=c.level){
   return c.attributes[a]+(b.attrs[a]||0)+(gear[a]||0)+scale(ANCESTRIES[race].mods[a]||0)
     +Number(a==='PER'&&!!aug['Photographic Memory'])
     +(l>=unlock?scale(tribe?.[1][a]||0):0)
     +milestones.filter(i=>i<=l&&i%5===0&&p['attr'+i]===a).length;
 }
 const str=score('STR'),agi=score('AGI'),dex=score('DEX');
 // pp. 16–18. Columns are walk, run, crawl, actions, reactions and seven load limits.
 const [walk,run,crawl]=body[Math.max(1,Math.min(agi,40))-1];
 const [,,,base,reactions]=body[Math.max(1,Math.min(dex,40))-1];
 const [,,,,,light,medium,heavy,cart,push,lift,max]=body[Math.max(1,Math.min(str,40))-1];
 const [pi,price,mass,ag,dx]=armor[p.armor]||[0,0,0,0,0];
 const [block,shieldCost,shieldMass]=shields[p.shield]||[0,0,0];
 const weapon=arms[p.weapon];
 const weight=Number((Number(p.weight||0)+b.kg+mass+shieldMass+(weapon?.[5]||0)).toFixed(2));
 const spent=b.cc+price+shieldCost+(weapon?.[4]||0)+Number(p.expenses||0);
 const penalty=(a:string)=>(['AGI','DEX'].includes(a)?-Number(p.Clumsy||0):0)+(a==='CHA'&&race==='Orc'&&active!=='Chieftains'?(half?-5:-10):0)+(a==='AGI'?-ag:a==='DEX'?-dx:a==='MIND'&&c.detriments['Weak Will']?-20:a==='CHA'&&c.detriments['Disgusting Habits']?-20:0);
 const load=str<1?'Invalid STR':weight>max?'Overloaded':weight>medium?'Heavy':weight>light?'Medium':'Light';
 const reflex=augLevel('Enhanced Reflexes');
 let actions=stopped?0:Math.max(0,base+Number(load==='Light')+Number(reflex>=3)+Number(p.Quickened||0)-Number(p.Slowed||0)+(gear.Actions||0));
 const extra=Number(reflex>0)+(augLevel('Fast Motion')&&pi<4&&weight<=medium?3:0);
 const immobile=stopped||!!p.Immobilized||weight>max||str<1;
 const slow=immobile||weight>medium;
 const speed=(v:number,blocked=false)=>blocked||immobile?'—':Number((v+extra).toFixed(1))+' m';
 const rank=augLevel('Magical Powers'),faith=augLevel('Faith Levels');
 const caster=CASTER_RANKS.find(r=>r.rank===Math.min(rank,5));
 const scholarly=active==='Scholarly'&&rank;
 const hp1=score('CON',1)+Math.floor(score('STR',1)/2);
 const blood=augLevel('Blood Magic')?Math.max(0,Math.min(Number(p.blood||0),Math.max(0,hp1-1))):0;
 let hp=hp1+(gear.HP||0)-blood+(active==='Berserkers'?scale(5):0);
 const ranger=owns('Ranger')&&!b.unlocked('Wild Warden');
 const factor=ranger?0.5:owns('Sorcerer')?2:1;
 let mp=Math.ceil((caster?.mp||0)*factor)+(scholarly?scale(4):0)+(owns('Mage')?2+2*c.level:0)+blood*augLevel('Blood Magic')+(gear.MP||0);
 const fp=(faith?Number(p.faithBase||0):Math.ceil((caster?.fp||0)*(ranger?0.5:1)))+(owns('Sorcerer')?Math.floor(c.level/3):milestones.length)+Number(!!scholarly)+(gear.Focus||0);
 let devotion=Math.ceil(([0,1,2,4,5][faith]||0)/(owns('Paladin')?2:1));
 const gains:Record<string,number[]>={};
 for(const l of milestones){
   const gain=record.gains[l]??[Number(p['hp'+l]||fixed(l))+mod(score('CON',l)),rank?mod(score(castAttr,l))+Number(owns('Sorcerer')&&l%3!==0)*2:0,faith?mod(score('MIND',l))+Number(active==='Shamans'&&l>=unlock):0];
   gains[l]=gain;
   hp+=gain[0];mp+=gain[1];devotion+=gain[2];
 }
 devotion=Math.max(0,devotion);
 const wounded=hp-(record.spent.HP||0)<=0;
 if(wounded)actions=Math.min(1,actions);
 const reactionCount=stopped?0:Math.min(wounded?1:Infinity,reactions+Number(reflex>=2));
 const mpRaw=mp;
 if(mp<0)mp=0;
 const problems:string[]=[];
 if(augLevel('Blood Magic')&&Number(p.blood||0)!==blood)problems.push('Blood Magic conversion limited to preserve 1 starting HP.');
 if(augLevel('Elemental Attunement')&&!p.affinity)problems.push('Select the attuned element in Magic.');
 if(augLevel('Animal Companion')&&!p.pet)problems.push('Select your companion in Play.');
 if(p.pet&&ATTRIBUTES.reduce((n,k)=>n+Number(p['pet'+k]||0),0)>40+b.stage*20)problems.push('Companion exceeds its attribute budget.');
 if(b.unlocked('Elementalist')&&(!p.firstPath||!p.secondPath||p.firstPath===p.secondPath))problems.push('Select two different Elementalist Paths in Magic.');

 const patron=augLevel('Patron');
 const restrictions:string[]=[];
 if(rank&&(faith||patron))restrictions.push('Arcane magic excludes Faith and Patron.');
 if(owns('Monk')&&(rank||faith||patron))restrictions.push('Monks cannot acquire magic.');
 if(owns('Barbarian')&&(rank||pi))restrictions.push('Barbarians cannot wear armor or buy Magical Powers.');
 if(owns('Druid')&&pi&&!/hide|padded|leather/i.test(p.armor))restrictions.push('Remove metal armor to cast.');
 if(owns('Ranger')&&pi>=4)restrictions.push('Rangers cannot wear heavy armor.');
 if(owns('Bard')&&p.Silenced)restrictions.push('Silence prevents bard casting.');
 if(rank>5||faith>4||patron>8)restrictions.push('Magic rank exceeds the printed table.');
 if(faith&&!p.deity)restrictions.push('Choose a deity in Magic.');
 if(faith&&!p.faithBase)restrictions.push('Set base Faith Focus with the GM.');
 if(faith&&p.fallen)restrictions.push('Atone to restore Faith.');
 if(patron&&!faith&&!p.patron)restrictions.push('Choose a patron in Magic.');
 if(race==='Orc'&&(record.purchases.some(v=>v.level===1&&(v.name==='Magical Powers'||v.kind==='Kit'&&['Mage','Bard','Druid','Ranger','Sorcerer','Alchemist'].includes(v.name)))||c.augments['Magical Powers']||['Mage','Bard','Druid','Ranger','Sorcerer','Alchemist'].some(k=>p['kit'+k])))restrictions.push('Orcs cannot start with Magical Powers.');
 problems.push(...restrictions);
 if(!p.approved&&Object.values(c.detriments).some(Boolean))problems.push('Detriments await GM approval.');
 if(!rank&&!faith&&!patron&&['Blood Magic','Mystic Regeneration','Maxed Spells','Spell Echo','Elemental Attunement','Increase Magic Range','Extend Magic','Magic Without Somatic Components','Favorable Environment'].some(n=>augLevel(n)))problems.push('Magic enhancements need a magic source.');
 if(owns('Warrior')&&(p.melee||'Swordsmanship')===(p.secondary||'Bows'))problems.push('Select distinct Warrior weapons.');
 if(rank&&mpRaw<0)problems.push('Magic Points fall below zero: raise INT or lower Magical Powers.');
 if(block&&weapon?.[1]===2)problems.push('A two-handed weapon leaves no hand free for a shield.');
 if(active==='Bucklerers'&&!block)problems.push('Bucklerers must equip a shield in combat.');
 if(c.coinRoll&&spent>c.coinRoll*30+Number(p.income||0))problems.push('Equipment exceeds starting wealth.');
 if(str<1)problems.push('Raise STR to at least 1 after ancestry to use the load table.');
 
 
 if(active==='Scholarly'&&!rank)problems.push('Scholarly elves need Magical Powers.');
 if(choices.length&&c.level>=unlock&&!active)problems.push('Choose your tribal upgrade in Evolution.');
 if(c.level>=2&&!p.hp2)problems.push('Enter the level 2 d4 in Evolution. HP is provisional.');
 const skills=SKILLS.flatMap(g=>g.entries.map(e=>e[0])).sort();
 const melee=SKILLS.find(g=>g.group==='Archaic · weapons')!.entries.slice(4).map(e=>e[0]);
 const one=melee.filter(n=>!n.includes('two hand')&&n!=='Staff');
 const craft=['Pottery','Weaving','Leatherworking','Masonry','Carpentry','Metalsmith','Weapons Forging','Armor Crafting','Tool Making'];
 const bonuses:Record<string,number>={};
 const add=(name:string,v:number)=>{if(name)bonuses[name]=(bonuses[name]||0)+v};
 const bonus=(names:string[],v:number)=>names.forEach(n=>add(n,scale(v)));
 const survival=['Foraging and Water Sourcing','Hunting and Tracking','Shelter Building'];
 if(race==='Orc'){bonus(survival,10);bonus(['Intimidation'],25)}
 if(race==='Elf'){bonus(['Dodge'],5);bonus(one,10)}
 if(race==='Halfling'){bonus(['Stealth','Pickpocketing','Climbing'],10);bonus(['Throwing'],5)}
 if(race==='Dwarf')bonus(['Weapons Forging','Armor Crafting','Tool Making','Metalsmith'],5);
 if(reflex)add('Dodge',20);
 if(aug['Malleable Body'])add('Climbing',10);
 function select(key:string,label:string,items:string[],empty='Choose…'){
   return `<label>${label}<select data-char="pick" data-key="${key}"><option value="">${empty}</option>${items.map(n=>`<option ${p[key]===n?'selected':''}>${n}</option>`).join('')}</select></label>`;
 }
 let slots=fp+(gear.Slots||0);
 function grant(key:string,label:string,items:string[],amount:number){
   if(items.includes(p[key]))add(p[key],amount);
   return select(key,label+' +'+amount+'%',items);
 }
 let picks='';
 if(race==='Human'||half)picks+=grant('human','Human training',skills,10);
 if(race==='Elf'){
   picks+=select('elf','Elven gift',['Extra attunement slot',...skills]);
   if(p.elf==='Extra attunement slot')slots++;
   else if(skills.includes(p.elf))bonus([p.elf],10);
 }
 if(active==='Greymountain'){
   bonus(['Commercial Etiquette','Negotiation','Persuasion'],10);bonus(['Object Evaluation'],5);
   picks+=grant('smith','Craft',craft,scale(10));
 }
 if(active==='Highland'){
   bonus(['Bows','First Aid','Animal Training','Hunting and Tracking','Riding','Taming','Commercial Etiquette'],10);bonus(['Negotiation'],5);
 }
 if(active==='Woodland'){
   bonus(['Dodge'],10);bonus(['Stealth'],5);
   picks+=grant('athlete','Athletics',['Climbing','Acrobatics'],scale(5));
 }
 if(active==='Scholarly'){
   const list=[...craft,...SKILLS.flatMap(g=>g.entries.map(e=>e[0])).filter(n=>['First Aid','Surgery','Diagnostics','Agriculture','Archeology','Botany','Ecology','Zoology','Veterinary','Law','Philosophy','Physics','Geography','History','Theology','Chemistry','Alchemy','Astrology','Herbalism','Cartography','Occult','Theory of Magic','Pharmacology','Psychiatry','Cybernetics','Cloning','Gene Splicing'].includes(n))];
   const used=new Set<string>();
   for(let i=1;i<=3;i++){
     picks+=grant('study'+i,'Study '+i,list.filter(n=>!used.has(n)),scale(10));
     used.add(p['study'+i]);
   }
 }
 if(active==='Half-burrow'){bonus(['Negotiation'],10);picks+=grant('grip','One-handed weapon',one,scale(5))}
 if(active==='Bucklerers')bonus(['Shield'],5);
 if(active==='Firehearth')bonus([...survival,'Stealth','Lockpicking','Pickpocketing','Object Evaluation'],5);
 if(active==='Shamans')bonus(['Theology'],10);
 if(active==='Badlands Orcs'){bonus(survival,15);bonus(['Bows'],10)}
 const attack:Record<string,number>={},defense:Record<string,number>={};
 if(active&&['Woodland','Lonely Mountain','Firehearth','Berserkers','Badlands Orcs'].includes(active)){
   const weapons=active==='Woodland'?one:active==='Berserkers'?[...melee,'Bows','Crossbows','Throwing','Handgun Expertise','Rifle Expertise']:melee;
   const weapon=active==='Firehearth'?'Knife':p[active];
   if(active!=='Firehearth')picks+=select(active,'Weapon',weapons);
   const split=['Berserkers','Badlands Orcs','Firehearth'].includes(active);
   const total=scale(active==='Woodland'?5:active==='Firehearth'||!split?10:15);
   const points=Math.min(total,Number(p[active+'atk']||0));
   if(split)picks+=select(active+'atk','Attack share of '+total+'% (rest to defense)',Array.from({length:total},(_,i)=>String(i+1)),'0');
   if(weapons.includes(weapon)){
     attack[weapon]=split?points:total;
     defense[weapon]=split?total-points:0;
   }
 }
 const tags=new Set<string>();
 const history=milestones.map(l=>{
   let fields=record.gains[l]?'<span>Level '+l+' · recorded HP gain '+signed(record.gains[l][0])+'</span>':select('hp'+l,'Level '+l+' · d'+die(l)+' + CON ('+signed(mod(score('CON',l)))+')',Array.from({length:die(l)},(_,i)=>String(i+1)),fixed(l)?'Fixed '+fixed(l):'Enter roll');
   if(l%5===0){
     fields+=select('attr'+l,'Breakthrough +1',ATTRIBUTES)+select('tag'+l,'Tag a skill',skills);
     if(p['tag'+l])tags.add(p['tag'+l]);
     if(!p['attr'+l]||!p['tag'+l])problems.push('Complete the level '+l+' breakthrough.');
   }
   if(l%4===0&&(race==='Human'||half&&l>4))fields+=grant('human'+l,'Human training',skills,5);
   return '<div class="char-fields growth">'+fields+'</div>';
 }).join('');
 const equipment=`<h4>Equipped gear · chapter 15</h4><div class="char-fields">${select('weapon','Weapon',Object.keys(arms),'Unarmed')}${select('shield','Shield',Object.keys(shields),'None')}${select('armor','Armor',Object.keys(armor),'Unarmored')}
 <label>Other carried weight (kg)<input type="number" min="0" step="0.01" data-char="pick" data-key="weight" value="${Number(p.weight||0)}"></label>
 <label>Other purchases (CC)<input type="number" min="0" data-char="pick" data-key="expenses" value="${Number(p.expenses||0)}"></label></div>
 <p class="char-rule">${weight} kg carried · ${spent} CC spent · ${c.coinRoll?c.coinRoll*30+Number(p.income||0)-spent+' CC left':'Roll starting wealth below'}. ${ag?'AGI −'+ag+'% and DEX −'+dx+'% on checks only.':''} ${block?'Shield defense replaces weapon defense. Add '+block+' PI only if this defense fails.':''}</p>`;
 const origin=select('parent','Second parent',Object.keys(ANCESTRIES).filter(n=>n!==c.ancestry),'Single ancestry');
 const heritage=`<p class="char-rule">${race} · ${half?25:ANCESTRIES[race].cost} points　${ANCESTRIES[race].text} ${half?'Human traits apply in full. Halve the listed non-human and tribal values, rounding down to a minimum of one. Granted augments remain whole.':other&&race!=='Orc'?'First parent supplies all traits.':''}</p>`;
 const evolution=`<h3>Ancestry evolution <small>pp. 96–111</small></h3>
 <div class="char-fields">${select('level','Character level',Array.from({length:19},(_,i)=>String(i+2)),'1')}${origin}</div>${heritage}
 ${choices.length?`<h4>Level ${unlock} · ${c.level<unlock?'Plan your upgrade':'Choose one upgrade'}</h4><div class="tribes">${choices.map(([name,mods,desc])=>`<label><input type="radio" name="tribe" data-char="pick" data-key="tribe" value="${name}" ${name===tribe?.[0]?'checked':''}> <b>${name}</b>　${Object.entries(mods).map(([a,v])=>signed(scale(v))+' '+a).join(' ')}<br>${desc}</label>`).join('')}</div>`:'<p>Humans gain 5% in a chosen skill every fourth level.</p>'}
 <div class="char-fields">${picks}</div>
 <h3>Level gains <small>${milestones.length*60} XP for levels · pp. 79–80</small></h3>
 <p>Each level adds 1 Focus and the casting modifier to MP or Faith. Choose a health roll or the printed fixed gain. Every fifth level grants +1 attribute and a skill tag (double the bonus on rolls).</p>${history}`;
 const metrics=(pairs:[string,string|number][])=>'<div class="char-derived">'+pairs.map(([k,v])=>`<div><b>${k}</b><strong>${v}</strong></div>`).join('')+'</div>';
 const combat=metrics([['Actions',actions],['Reactions',reactionCount],['Initiative','1d10 '+signed(mod(agi))],['Load',load],['Walk',speed(walk,!!p.Prone)],['Run',speed(run,slow||!!p.Prone)],['Crawl / sneak',speed(crawl,slow)],['Swim / roll',speed(walk/2,slow)]]);
 const grantedText=Object.entries(granted).map(([n,v])=>n+(v>1?' ×'+v:'')).join(', ');
 const vitals=`<h3>Combat & movement <small>Metres per action · pp. 16–18, 51–52</small></h3>${combat}
 <p>DEX ${dex} grants ${base} action${base===1?'':'s'} and ${reactions} reaction${reactions===1?'':'s'}. ${load==='Light'?'Light load adds one action.':''} ${reflex?'Enhanced Reflexes adds 1 m per movement action'+(reflex>=2?', one reaction':'')+(reflex>=3?' and one action':'')+'.':''} ${extra>Number(!!reflex)?'Fast Motion adds 3 m.':''} ${immobile?'Movement blocked.':slow?'Heavy load permits walking only.':'Running prevents weapon defense.'}</p>
 ${equipment}
 <h4>Strength limits · kg</h4>${str<1?'Raise Strength to use this table.':metrics([['Light',light],['Medium',medium],['Heavy',heavy],['Full body',max],['Push cart',cart],['Pull / push',push],['Deadlift',lift],['Weapon damage','Heavy '+signed(mod(str))+' · Light '+signed(mod(dex))]])}
 <h4>Health & magic</h4>${metrics([['Max HP',hp],['Death save',-Math.max(15,Math.floor(hp/2))],['Short rest HP / h',Math.floor((mod(score('CON'))+mod(str))*(augLevel('Healing Factor')?1.5:1))],['Physical PI',(pi|| (augLevel('Natural Armor')?mod(score('CON')):0))+(gear.PI||0)+(b.pet==='Bear'&&b.stage===2?mod(score('CON')):0)],['Magic Points',mp],['Faith Points',devotion],['Focus',fp],['Attunement slots',slots]])}
 <p>${active?active+' · '+tribe?.[2]:''}</p>${grantedText?`<p class="char-rule">Granted by ${active}: ${grantedText}. Tribal augments cost no points and are received in full.</p>`:''}`;
 const social=race==='Orc'?(half?-5:-10):0;
 return {wounded,reactionCount,b,gains,restrictions,patron,castAttr,hp,devotion,slots,faith,spent,weight,weapon,block,penalty,actions,score,combat,vitals,evolution,heritage,problems,bonuses,attack,defense,tags,rank,mp,fp,race,active,social,augLevel,granted,cost:b.cost+(half?25:ANCESTRIES[race].cost)};
}
