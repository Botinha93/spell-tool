import {checks,ATTRIBUTES, AUGMENTS, SKILLS, type CharacterState as Hero} from './character';
import {derive,mod,percent} from './progression';
import {levels} from './rules';
import {campaign, balance, check, dieRoll, kits, paths, type Purchase} from '../engine/campaign';
import {GLYPH_MAP} from '../data/glyphs';
import relicData from '../data/relics.json';
import deityData from '../data/deities.json';
import patronData from '../data/patrons.json';

const relics:Record<string,typeof relicData.Homeward>=relicData;
export const gods:Record<string,typeof deityData.Solaron>=deityData;
const patrons:Record<string,string[][]>=patronData;
export const escape=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const button=(id:string,title:string)=>'<button class="btn" data-game="'+escape(id)+'">'+escape(title)+'</button>';
const row=(...s:string[])=>'<div class="game-row">'+s.join('')+'</div>';
const title=(s:string)=>'<h3>'+escape(s)+'</h3>';
const note=(s:string)=>'<p>'+escape(s)+'</p>';
export function fields(c:Hero){
 const p=c.picks;
 const select=(key:string,label:string,list:string[],empty='Choose…')=>'<label>'+escape(label)+'<select data-field="'+escape(key)+'"><option value="">'+escape(empty)+'</option>'+list.map(x=>'<option '+(p[key]===x?'selected':'')+'>'+escape(x)+'</option>').join('')+'</select></label>';
 const toggle=(key:string,label:string)=>'<label class="flag"><input type="checkbox" data-field="'+escape(key)+'" '+(p[key]?'checked':'')+'>'+escape(label)+'</label>';
 const input=(key:string,label:string,type='number',fallback='')=>'<label>'+escape(label)+'<input data-field="'+escape(key)+'" type="'+type+'" value="'+escape(p[key]??fallback)+'"></label>';
 return {select,toggle,input};
}
const skills=SKILLS.flatMap(g=>g.entries.flatMap(([n,b])=>b.includes('/')&&!b.endsWith('N.A.')?[n,n+' defense']:[n]));
const weapons=SKILLS.find(g=>g.group==='Archaic · weapons')!.entries.map(x=>x[0]);
const tiers=[2,5,8,11];
export function patronLimits(rank:number){
 return [[0,0,0],[0,0,0],[1,0,0],[2,0,0],[2,1,0],[3,2,0],[4,3,1],[4,4,1],[4,4,2]][rank]||[0,0,0];
}
export function grants(c:Hero){
 const d=derive(c),p=c.picks;
 const catalog=d.faith?[]:patrons[p.patron]||[];
 return patronLimits(d.patron).flatMap((uses,i)=>!uses?[]:Array.from({length:i===2||(d.patron===4&&i===1)?2:4},(_,j)=>{
  const key='grant'+i+j;
  return {key,uses,circle:i+2,name:p[key]||catalog[i]?.[j]||''};
 }));
}
export function log(c:Hero,s:string){
 const a=campaign(c);a.log=[s,...a.log].slice(0,100);return s;
}
export function companion(c:Hero,chapter:number){
 const d=derive(c),a=campaign(c),p=c.picks,{owns,stage}=d.b;
 const {toggle,input,select}=fields(c);
 const history=a.purchases.map(x=>note('Lv '+x.level+' · '+x.kind+' '+x.name+' +'+x.amount+' · '+x.cost+' XP')).join('');
 const journal=a.log.slice(0,15).map(note).join('');
 const tabs:string[]=[];
 const choices:Record<string,string>={
 Barbarian:select('axe','Axe', ['Axes · two hand'],'Axes · one hand'),
 Warrior:select('melee','Primary',weapons.slice(4),'Swordsmanship')+select('secondary','Secondary',weapons,'Bows'),
 Ranger:select('ranger','Melee',weapons.slice(4),'Swordsmanship'),
 Cleric:select('cleric','Weapon',['Staff','Hammers','Hammers · two hand'],'Clubs and Maces')+select('science','Science',['Chemistry','Zoology','History','Physics','Geography','Agriculture','Ecology'],'Botany'),
 Bard:select('bard','Blade',['Knife'],'Swordsmanship')+input('languages','Two languages','text'),
 Paladin:select('paladin','Weapon',['Clubs and Maces'],'Swordsmanship'),
 Alchemist:select('craft','Craft',['Weaving','Masonry','Carpentry','Leatherworking','Metalsmith'],'Pottery')};
 tabs[6]=title('Kits · pp. 112–138')+note('Select packages at creation or purchase them with XP in Advancement. Granted ranks are separate from direct purchases.')+
 Object.entries(kits(p)).map(([n,k],i)=>{
 const tree=paths[n],selected=a.purchases.find(x=>x.kind==='Breakthrough'&&x.name.startsWith(n+'/'))?.name.split('/')[1];
 const bought=a.purchases.some(x=>x.kind==='Kit'&&x.name===n);
 return '<details class="char-group" '+(owns(n)?'open':'')+'><summary>'+n+' · '+k.cost+' points · p. '+(113+2*i)+(owns(n)?' ✓':'')+'</summary>'+
 row(bought?'Purchased with XP':toggle('kit'+n,'Include at creation'),choices[n]||'')+note(k.rule)+note(Object.entries({...k.aug,...k.skills}).filter(([,v])=>v).map(([name,v])=>name+' +'+v).join(' · '))+
 Object.entries(tree).map(([branch,steps])=>'<details><summary>'+escape(branch)+'</summary>'+steps.map((s,j)=>{
 const level=tiers[j],paid=a.purchases.some(x=>x.kind==='Breakthrough'&&x.name===n+'/'+branch&&x.level===level);
 return note((paid?'✓ ':level<c.level?'Missed · ':'')+'Level '+level+' · '+s)+(owns(n)&&c.level===level&&!paid&&(j===0||branch===selected)?button('branch:'+n+'/'+branch,'Buy for 30 XP'):'');
 }).join('')+'</details>').join('')+'</details>';
 }).join('');
 const elements=['fire','air','water','earth'];
 const god=gods[p.deity];
 tabs[7]=title('Magic · pp. 43–46, 60–66')+note('Buy Magical Powers, Faith Levels or Patron through Augments or a kit.')+
 row(toggle('extraPaths','GM · extra Paths'),input('casting','Spellcasting target %'),input('opposed','Opposing Dodge %'),select('affinity','Elemental affinity',Object.keys(GLYPH_MAP).filter(k=>GLYPH_MAP[k].kind==='essence')),input('blood','Max HP converted'),toggle('baseStack','Extra copies add base effect'))+
 (d.b.unlocked('Elementalist')?row(select('firstPath','First Path',elements),select('secondPath','Second Path',elements)):'')+
 (d.b.unlocked('Blood Of Dragons')?select('dragon','Dragon element',elements):'')+
 title('Attuned spells · '+a.slots.length+' / '+d.slots)+a.slots.map(s=>note(s.name+' · '+s.glyphs.map(g=>g.id+' '+g.circle).join(', '))).join('')+
 (d.rank?title('Learned Paths & glyphs')+note('Mark each known glyph with the GM. Rank I opens one Path. The book does not assign every Verb and Shaping glyph to a Path.')+['essence','verb','shaping'].map(t=>row(...Object.values(GLYPH_MAP).filter(g=>g.kind===t).map(g=>toggle('know'+g.id,g.name)))).join(''):'')+
 (d.faith?title('Faith')+row(select('deity','Deity',Object.keys(gods)),input('faithBase','GM · starting Focus'),toggle('fallen','Broken vows'))+(god?note('Page '+god.page+' · '+god.glyphs.join(', '))+note(god.tenets):''):'')+
 (d.patron?title('Pact · '+(d.faith?p.deity||'Choose deity':'CHA'))+(d.faith?'':select('patron','Patron',Object.keys(patrons)))+note('Edit the prepared list with the GM. Uses refresh at rest.')+row(...grants(c).map(g=>input(g.key,'Circle '+g.circle+' · '+g.uses+' uses','text',g.name)))+(owns('Warlock')?input('minor','At-will circle I spell','text'):''):'');
 const kind=p.kind||'Attribute';
 const options=kind==='Attribute'?ATTRIBUTES:kind==='Skill'?skills:kind==='Kit'?Object.keys(paths).filter(n=>!owns(n)):kind==='Augment'?AUGMENTS:[];
 tabs[8]=title(balance(a)+' XP available · '+a.earned+' earned')+
 row(toggle('exception','GM exception above 20'),input('award','XP award'),button('award','Add XP'))+note('Spend during rest. The Evolution level selector is for setting an initial level. Level purchases here cost 60 XP.')+
 row(select('kind','Purchase',['Skill','Augment','Kit','Level'],'Attribute'),options.length?select('purchase','Choose',options):'',kind==='Skill'?input('amount','Skill points (5–10)'):kind==='Level'?input('roll','HP roll (blank for fixed)'):'',button('buy','Purchase'))+
 title('Level ledger')+Object.entries(d.gains).map(([l,g])=>note('Level '+l+' · '+g.join(' / ')+' HP / MP / Faith'+(a.gains[l]?' · recorded':' · provisional'))).join('')+history;
 const item=relics[p.relic];
 tabs[9]=title('Inventory · '+d.weight+' kg · '+(30*c.coinRoll+Number(p.income||0)-d.spent)+' CC')+
 note('Equipment selected in Vitals is already counted. Add other belongings here. For situational effects enter the applicable modifier and equip while active.')+
 row(input('income','Additional coins'),select('relic','Relic',Object.keys(relics),'Custom item'))+
 (item?note(item.type+' · '+item.cost+' CC · '+item.kg+' kg · p. '+item.page+' · '+item.rule):row(input('item','Name','text'),input('price','CC each'),input('mass','kg each')))+
 row(input('quantity','Quantity','number','1'),select('stat','Equipped bonus',[...ATTRIBUTES,'HP','MP','Focus','Slots','Actions','PI']),input('bonus','Modifier'),toggle('loot','Found'),button('pack','Add item'))+
 a.bag.map((v,i)=>row(note(v.count+' × '+v.name+' · '+v.kg+' kg each · '+v.cost+' CC'+(v.stat?' · '+v.stat+' '+v.bonus:'')),button('equip:'+i,v.equipped?'Unequip':'Equip'),button('used:'+i,v.used?'Refresh':'Mark used'),button('remove:'+i,'Remove one'))+(v.equipped&&relics[v.name]?note(relics[v.name].rule):'')).join('');
 const sheet=checks(c,d);
 const stat=ATTRIBUTES.find(k=>k===p.test)||'STR';
 const animal=['Wolf','Bear','Raven'].includes(p.pet)?p.pet:'Wolf';
 const pet=({Wolf:['Bite 30/30 d6 · Paw 30/10 d4 · Dodge +5%','Bite 40/30 d8 · Paw 50/10 d6+1 · Dodge +7% · Howl','Bite 60/40 d8+1 · Paw 70/10 d4+1 · Dodge +15% · Howl and Form Pack'],Bear:['Bite 50/20 d8 · Paw 30/30 d6 · PI 2 · HP +2','Bite 50/30 d8+1 · Paw 40/30 d6+1 · PI 4 · HP +4','Bite 60/30 d12 · Paw 40/30 d6+2 · PI 6 · HP +10 and CON modifier to PI'],Raven:['Beak 30/10 d4 · Flight · PER +1','Beak 50/10 d4 · Dive 40% d6 · PER and MIND +1','Beak 70/10 d4+1 · Dive 40% d6+1 · PER, MIND and INT +2']} as Record<string,string[]>)[animal][stage];
 tabs[10]=title('At the table')+d.combat+row(...Object.entries({HP:d.hp,MP:d.mp,Faith:d.devotion,Chi:owns('Monk')?c.level+mod(d.score('MIND')):0,Inspiration:owns('Bard')?Math.max(1,mod(d.score('CHA'))):0}).filter(([,v])=>v>0).map(([n,v])=>row(note(n+' '+(n==='HP'?v-(a.spent[n]||0):Math.max(0,v-(a.spent[n]||0)))+' / '+v),button('spend:'+n,'−'),button('restore:'+n,'+'))))+
 row(input('units','Amount','number','1'),input('hours','Hours (1–6)','number','1'),button('short','Short rest'),button('long','Long rest'),button('initiative','Initiative'),owns('Paladin')?button('smite','Smite'):'')+
 title('Combat · '+sheet.skill)+note('Attack '+sheet.attack.check+'% · Defense '+sheet.defense+' · Damage '+sheet.damage)+
 row(input('enemy','Defense %'),input('enemyPI','Applicable PI'),input('allocation','Assigned attack %'),toggle('offguard','Target off-guard'),button('attack','Attack'),button('save','CON save'))+
 (d.wounded?note('At or below 0 HP. Make a CON save. Death threshold −'+Math.max(15,Math.floor(d.hp/2))+' HP.'):'')+
 title('Checks')+row(select('skillRoll','Skill',skills),button('skill','Roll skill'))+row(select('test','Attribute',ATTRIBUTES,'STR'),input('target','Override target %','number',String(3*d.score(stat)+percent(d.score(stat))+d.penalty(stat))),select('difficulty','Difficulty',['Easy','Hard'],'Normal'),input('opposition','Opposing score'),button('test','Roll d100'))+
 title('Conditions')+row(...['Prone','Immobilized','Stunned','Unconscious','Paralyzed','Petrified','Frightened','Stupefied','Exhausted','Silenced'].map(x=>toggle(x,x)),input('Clumsy','Clumsy %'),input('Slowed','Slowed'),input('Quickened','Quickened'),input('condition','Other effects / recovery','text'),button('recover','Attempt fear recovery'))+
 (d.augLevel('Animal Companion')?title('Companion · '+(40+stage*20)+' attribute points')+row(select('pet','Animal',['Wolf','Bear','Raven']),toggle('dismissed','Dismissed'),input('petName','Name','text'))+(p.pet?note(pet)+row(...ATTRIBUTES.map(k=>input('pet'+k,k)))+note('Unspent '+(40+stage*20-ATTRIBUTES.reduce((n,k)=>n+Number(p['pet'+k]||0),0))):''):'')+title('Recent rolls')+journal;
 tabs[11]=title('Character journal')+['Player','Appearance','Background','Personality','Relationships','Afflictions','Notes'].map(k=>'<label>'+k+'<textarea data-field="'+k+'">'+escape(p[k])+'</textarea></label>').join('');
 return tabs.map((s,i)=>'<section class="char-card game" '+(chapter===i?'':'hidden')+'>'+s+'</section>').join('');
}

export function play(c:Hero,id:string){
 const [op,arg]=id.split(':'),a=campaign(c),p=c.picks,d=derive(c),item=a.bag[Number(arg)];
 const units=Math.max(1,Math.floor(Number(p.units)||1));
 const fail=(s:string):never=>{throw Error(s)};
 if(op==='award'){
  const xp=Number(p.award);
  if(!Number.isSafeInteger(xp)||xp<=0)fail('Enter a positive XP award.');
  a.earned+=xp;delete p.award;return log(c,'Received '+xp+' XP');
 }
 if(op==='buy'||op==='branch'){
  const kind=op==='branch'?'Breakthrough':p.kind||'Attribute',name=arg||p.purchase||'';
  const x:Purchase={kind,name,level:c.level,amount:1,cost:30};
  const last=a.purchases.at(-1);
  if(kind==='Level'){
   if(c.level>=20)fail('The advancement table ends at level 20.');
   const l=c.level+1,r=Number(p.roll||0);
   const sides=l<5?4:l<10?6:l<15?8:l<20?10:12;
   if(!Number.isInteger(r)||r<0||r>sides||(l===2&&!r))fail('Enter a d'+sides+' result for this level.');
   x.cost=60;x.name=String(l);x.level=l;
  }else if(kind==='Breakthrough'){
   const [k,path]=name.split('/');
   const prior=a.purchases.filter(v=>v.kind===kind&&v.name.startsWith(k+'/'));
   if(!d.b.owns(k)||!paths[k]?.[path]||!tiers.includes(c.level)||prior.some(v=>v.level===c.level)||(c.level>2&&!prior.some(v=>v.name===name&&v.level===2)))fail('This expansion is unavailable.');
  }else if(kind==='Kit'){
   if(!Object.hasOwn(paths,name)||d.b.owns(name))fail('Select a new kit.');
   x.cost=kits(p)[name].cost;
  }else if(kind==='Augment'){
   if(!AUGMENTS.includes(name))fail('Choose an augment.');
   const current=d.augLevel(name);
   const next=levels(name,8).sort((u,v)=>u-v).find(n=>n>current);
   if(!next)return fail('No higher printed rank.');
   x.amount=next-current;x.cost=30*x.amount;
  }else{
   if(last?.kind===kind&&last.name===name)fail('Consecutive increases to the same entry are prohibited.');
   if(kind==='Skill'){
    if(!skills.includes(name))fail('Choose a skill.');
    x.cost=x.amount=Number(p.amount);
    if(!Number.isInteger(x.amount)||x.amount<5||x.amount>10)fail('Buy 5–10 skill points.');
   }else{
    const attr=ATTRIBUTES.find(k=>k===name);
    if(!attr)return fail('Choose an attribute.');
    const n=d.score(attr)+1;
    if(n>20&&!p.exception)fail('The natural maximum is 20. Record a GM exception in Advancement.');
    if(n>40)fail('Outside the printed table.');
    x.cost=n<=16?5:n<=22?10:15;
   }
  }
  if(balance(a)<x.cost)fail('Insufficient XP.');
  if(c.level>=2&&!p.hp2&&!a.gains[2])fail('Complete the level 2 health roll first.');
  Object.assign(a.gains,d.gains);
  if(kind==='Level'){
   c.level=x.level;p.level=String(c.level);p['hp'+c.level]=p.roll||'';delete p.roll;
  }
  const trial=structuredClone(c);
  campaign(trial).purchases.push(x);
  const blocked=derive(trial).restrictions.find(t=>!d.restrictions.includes(t)&&/exclude|cannot|exceeds/.test(t));
  if(blocked)fail(blocked);
  a.purchases.push(x);
  if(kind==='Level')a.gains[c.level]=derive(c).gains[c.level];
  delete p.purchase;
  return log(c,kind+' · '+x.name+' · −'+x.cost+' XP');
 }
 if(op==='pack'){
  const v=relics[p.relic],name=v?p.relic:p.item?.trim();
  if(!name)fail('Choose a relic or enter an item name.');
  a.bag.push({name,count:Math.max(1,Math.floor(Number(p.quantity)||1)),equipped:false,kg:v?.kg??Math.max(0,Number(p.mass)||0),cost:p.loot?0:v?.cost??Math.max(0,Number(p.price)||0),stat:p.stat||'',bonus:Number(p.bonus)||0});
  return 'Added '+name;
 }
 if(op==='equip')item.equipped=!item.equipped;
 if(op==='used')item.used=!item.used;
 if(op==='remove'&&--item.count<=0)a.bag.splice(Number(arg),1);
 if(op==='spend'||op==='restore'){
  if(arg==='Chi'&&p.armor&&op==='spend')fail('Remove armor before spending Chi.');
  const n=(a.spent[arg]||0)+(op==='spend'?units:-units);
  if(arg!=='HP'&&n>({Faith:d.devotion,MP:d.mp,Chi:c.level+mod(d.score('MIND')),Inspiration:Math.max(1,mod(d.score('CHA')))} as Record<string,number>)[arg])fail('Insufficient reserve.');
  a.spent[arg]=Math.max(0,n);
  if(arg==='HP'&&d.hp-n<=(d.hp>20?10:d.hp/2)&&d.b.pet)p.dismissed='1';
 }
 if(op==='smite'&&d.b.owns('Paladin')){
  if(p.fallen||units>d.devotion-(a.spent.Faith||0))fail('Insufficient Faith for Smite.');
  a.spent.Faith=(a.spent.Faith||0)+units;
  return log(c,'Smite · +'+units+' radiant damage');
 }
 if(op==='initiative')return log(c,'Initiative '+(dieRoll(10)+mod(d.score('AGI'))));
 if(op==='save'){
  const goal=d.score('CON')*3+percent(d.score('CON'))+d.penalty('CON');
  const result=check(goal);
  const dying=d.hp-(a.spent.HP||0)<=-Math.max(15,Math.floor(d.hp/2));
  if(!result.success&&d.wounded)p.Unconscious='1';
  return log(c,'CON · '+result.text+(dying?(result.success?' · Fatally wounded, save again next round':' · Death'):d.wounded&&!result.success?' · Unconscious':''));
 }
 if(op==='attack'){
  if(!d.actions)fail('No actions available.');
  const sheet=checks(c,d);
  if(!sheet.attack.value||!p.enemy)fail('Set enemy defense and train the weapon first.');
  const full=sheet.attack.check;
  const attack=(p.allocation?Math.min(full,Number(p.allocation)):full)+(p.offguard?40:0);
  const roll=check(d.wounded?Math.floor(attack/2):attack,Number(p.enemy));
  const match=sheet.damage.match(/(\d+)d(\d+)/i);
  const prefix=sheet.skill+' · '+roll.text;
  if(!roll.success||!match)return log(c,prefix+(roll.success?' · '+sheet.damage:''));
  const bonus=Array.from(sheet.damage.matchAll(/([+-]\d+)/g)).reduce((n,m)=>n+Number(m[1]),0);
  const raw=Array.from({length:Number(match[1])},()=>dieRoll(Number(match[2]))).reduce((n,r)=>n+r,bonus);
  return log(c,prefix+' · '+raw+' before PI · '+Math.max(0,raw-Number(p.enemyPI||0))+' net damage');
 }
 if(op==='recover'||op==='test'||op==='skill'){
  const k=op==='recover'?'MIND':ATTRIBUTES.find(t=>p.test===t)||'STR';
  let goal=op==='test'&&p.target?Number(p.target):d.score(k)*3+percent(d.score(k))+d.penalty(k);
  const skill=op==='skill'?checks(c,d).lookup(p.skillRoll||''):undefined;
  if(op==='skill'&&!skill?.value)fail('Choose a trained or instinctive skill.');
  if(skill)goal=skill.check;
  const opposed=op!=='recover'&&p.opposition!==''&&p.opposition!==undefined;
  if(p.Frightened&&opposed)goal-=20;
  if(p.Exhausted||p.Frightened||p.difficulty==='Hard'||(p.Stupefied&&['MIND','INT','PER','CHA'].includes(skill?.side||k)))goal=Math.floor(goal/2);
  else if(p.difficulty==='Easy')goal=Math.floor(goal*1.5);
  const result=check(d.wounded?Math.floor(goal/2):goal,opposed?Number(p.opposition):undefined);
  if(op==='recover'&&result.success)delete p.Frightened;
  return log(c,(skill?p.skillRoll:k)+' · '+result.text);
 }
 if(op==='short'||op==='long'){
  for(const v of a.bag){
   const rule=relics[v.name]?.rule||'';
   if(/once per short rest/i.test(rule)||op==='long'&&/once per long rest/i.test(rule))v.used=false;
  }
  const mult=d.augLevel('Mystic Regeneration')?2:1;
  const hours=Math.min(6,Math.max(1,Math.floor(Number(p.hours)||1)));
  const recovery:Record<string,number>={HP:Math.floor((mod(d.score('CON'))+mod(d.score('STR')))*(d.augLevel('Healing Factor')?1.5:1)),MP:mult*mod(d.score(d.castAttr))*(d.rank>=3?2:1),Faith:mult*mod(d.score('MIND'))};
  for(const k of Object.keys(a.spent))a.spent[k]=op==='long'||!(k in recovery)?0:Math.max(0,a.spent[k]-hours*Math.max(0,recovery[k]));
  return log(c,op==='long'?'Long rest':hours+' h of rest');
 }
 return '';
}

export function printSheet(c:Hero){
 const d=derive(c),p=c.picks,a=campaign(c),sheet=checks(c,d);
 const section=(label:string,lines:string[])=>'<section>'+title(label)+lines.map(note).join('')+'</section>';
 const list=(dict:Record<string,number>)=>Object.entries(dict).filter(([,v])=>v).map(([k,v])=>k+' × '+v);
 const stats=ATTRIBUTES.map(k=>k+' '+d.score(k)+' ('+mod(d.score(k))+' / '+percent(d.score(k))+'%)');
 const trained=skills.flatMap(n=>{
  const s=sheet.lookup(n);
  if(!s?.value||(!c.skills[n]&&!d.b.skills[n]&&!d.bonuses[n]&&!d.tags.has(n)&&s.side!=='0%'))return [];
  return [n+(d.tags.has(n)?' *':'')+' · '+s.value+'% / test '+s.check+'%'];
 });
 const spells=(items:typeof a.slots)=>items.map(s=>s.name+' · '+s.glyphs.map(g=>g.id+' '+g.circle).join(', ')+(s.fusion?' · '+s.fusion:''));
 const node=document.createElement('article');
 node.className='paper-sheet';
 node.innerHTML='<h1>'+escape(c.name||'AwarUS')+'</h1>'+note([p.Player,d.race,'Level '+c.level,balance(a)+' XP',...Object.keys(paths).filter(d.b.owns)].filter(Boolean).join(' · '))+
 section('Health and combat',['HP '+(d.hp-(a.spent.HP||0))+' / '+d.hp+' · '+d.actions+' actions · '+d.reactionCount+' reactions',sheet.skill+' '+sheet.attack.check+'% · Defense '+sheet.defense+' · '+sheet.damage,'Dodge '+sheet.target('Dodge','AGI',0).check+'% · Initiative 1d10 + '+mod(d.score('AGI'))])+d.combat+
 section('Attributes',stats)+section('Skills',trained)+section('Augments',AUGMENTS.filter(n=>d.augLevel(n)).map(n=>n+' × '+d.augLevel(n)))+section('Detriments',list(c.detriments))+
 section('Magic',['MP '+(d.mp-(a.spent.MP||0))+' / '+d.mp+' · Faith '+(d.devotion-(a.spent.Faith||0))+' / '+d.devotion+' · Focus '+d.fp+' · Slots '+d.slots,p.deity||p.patron||'',Object.keys(GLYPH_MAP).filter(k=>p['know'+k]).join(', '),...spells(a.slots),...grants(c).map(g=>g.name+' · '+(g.uses-(a.spent[g.key]||0))+' uses'),...spells(a.reagents)])+
 section('Companion',[p.pet,p.petName,ATTRIBUTES.map(k=>k+' '+(p['pet'+k]||0)).join(' · ')].filter(Boolean))+
 section('Equipment · '+d.weight+' kg · '+(30*c.coinRoll+Number(p.income||0)-d.spent)+' CC',[p.weapon,p.armor,p.shield,...a.bag.map(x=>x.count+' × '+x.name+(x.equipped?' · equipped':''))].filter(Boolean))+
 section('Advancement',a.purchases.map(v=>'Level '+v.level+' · '+v.kind+' '+v.name+' +'+v.amount))+
 section('Journal',['Appearance','Background','Personality','Relationships','Afflictions','Notes'].filter(k=>p[k]).map(k=>k+' · '+p[k]));
 document.body.append(node);
 try{window.print()}finally{node.remove()}
}
