import type {CharacterState} from '../ui/character';
import type {PlacedGlyph} from '../types';
import trees from '../data/breakthroughs.json';
export const paths:Record<string,Record<string,string[]>>=trees;
export type Stats=Record<string,number>;
export type Purchase={kind:string,name:string,amount:number,cost:number,level:number};
export type Item={name:string,kg:number,cost:number,count:number,equipped:boolean,stat:string,bonus:number,used?:boolean};
export type Pattern={name:string,glyphs:PlacedGlyph[],fusion:string};
export interface Campaign {
  earned:number; purchases:Purchase[]; bag:Item[]; slots:Pattern[]; reagents:Pattern[];
  spent:Stats; log:string[]; gains:Record<string,number[]>;
}
export function campaign(c:CharacterState):Campaign {
 return c.campaign??={earned:0,purchases:[],bag:[],slots:[],reagents:[],spent:{},log:[],gains:{}};
}
export const balance=(a:Campaign)=>a.earned-a.purchases.reduce((n,v)=>n+v.cost,0);
export const dieRoll=(n:number)=>Math.floor(Math.random()*n)+1;
export function check(target:number,opposition?:number){
 const goal=Math.floor(opposition===undefined?target:target-opposition+50);
 const roll=dieRoll(100), success=roll<=goal&&roll<96;
 const critical=roll===100||roll%11===0||(success&&roll<=5);
 return {success,critical,text:roll+' / '+goal+'% · '+(critical?'Critical ':'')+(success?'success':'failure')};
}
type Kit={cost:number,skills:Stats,aug:Stats,rule:string};
const pair=(name:string,v:number,d=v)=>({[name]:v,[name+' defense']:d});
export function kits(p:Record<string,string>):Record<string,Kit>{
 const food='Foraging and Water Sourcing',hunt='Hunting and Tracking',theory='Theory of Magic';
 const powers='Magical Powers',pet='Animal Companion',faith='Faith Levels';
 const cleric=p.cleric||'Clubs and Maces',two=['Staff','Hammers · two hand'].includes(cleric);
 return {
 Barbarian:{cost:310,skills:{...pair(p.axe||'Axes · one hand',40),Dodge:20,Riding:20,Taming:20,'Animal Training':20,Traps:20,Herbalism:10,Climbing:20,Swimming:20,[food]:20,'Shelter Building':10,[hunt]:20},aug:{'Natural Armor':2,'Berserker’s Fury':2},rule:'No armor or Magical Powers. Literacy costs 10. Magic items penalize combat by 15%.'},
 Cleric:{cost:220,skills:{...pair(cleric,30,two?30:0),Shield:two?0:30,Theology:40,[p.science||'Botany']:30,'Clergy Etiquette':30,Diagnostics:30,Occult:30},aug:{[faith]:2},rule:'Choose a permanent deity. Broken vows suspend Faith until atonement.'},
 Sorcerer:{cost:220,skills:{...pair('Knife',10),...pair('Staff',10),Dodge:20,Alchemy:30,Occult:20,Herbalism:30,[theory]:30,'Arcane Evaluation':20},aug:{[powers]:1,[pet]:2},rule:'Double initial MP (minimum 4). Gain Focus every third level, otherwise +2 MP. Learn glyphs on level-up.'},
 Warrior:{cost:240,skills:{...pair(p.melee||'Swordsmanship',40,20),[p.secondary||'Bows']:30,Shield:30,Dodge:30,'Weapons Forging':10,'Armor Crafting':10,Carpentry:10,Stealth:20,Riding:20,Climbing:20,Intimidation:20,Navigation:10},aug:{'Preferred Weapon':1},rule:'Choose two different weapons.'},
 Rascal:{cost:250,skills:{...pair('Knife',20),Dodge:20,Traps:30,'Escape Artistry':30,'Object Evaluation':10,Disguise:20,Lockpicking:30,Pickpocketing:30,Smuggling:20,Forgery:10,Stealth:30,Intimidation:10,Deception:10,Interrogation:10,'Underworld Etiquette':10,Climbing:20,Acrobatics:20},aug:{'Improved Critical Strike':1},rule:'Specializes in stealth and thievery.'},
 Mage:{cost:200,skills:{...pair('Staff',10),Herbalism:20,Alchemy:30,Astrology:20,[theory]:30},aug:{[powers]:2},rule:'+2 MP plus 2 per level.'},
 Druid:{cost:230,skills:{...pair('Staff',10),Throwing:20,Dodge:20,Herbalism:30,[food]:20,Taming:20,'Animal Training':20,[hunt]:20,'First Aid':20},aug:{[powers]:1,[pet]:2},rule:'MIND • Flesh, Earth, Water, Air. No casting in metal armor.'},
 Ranger:{cost:250,skills:{Bows:30,...pair(p.ranger||'Swordsmanship',20),Dodge:20,[hunt]:30,[food]:20,Stealth:20,Navigation:20,Taming:20,Herbalism:10,Climbing:10},aug:{[pet]:2,[powers]:1,'Favorite Enemy':1,'Forest Path':1},rule:'PER • Half base MP and Focus, rounded up. Flesh, Earth, Air. No heavy armor.'},
 Paladin:{cost:280,skills:{...pair(p.paladin||'Swordsmanship',30,20),Shield:30,Dodge:10,Theology:30,Riding:20,Persuasion:20,Climbing:20,Intimidation:10,'First Aid':10},aug:{[faith]:1,'Preferred Weapon':1},rule:'Half initial Faith, rounded up. Smite converts Faith to radiant damage 1 for 1. Uphold the oath.'},
 Warlock:{cost:230,skills:{...pair('Knife',10),Dodge:20,Occult:30,Deception:20,[theory]:20,Philosophy:20,Intimidation:10,Persuasion:10},aug:{Patron:2},rule:'CHA • One minor circle I spell at will.'},
 Alchemist:{cost:230,skills:{Throwing:20,...pair('Knife',10),Dodge:20,Alchemy:40,Herbalism:20,Diagnostics:20,'Object Evaluation':20,'Arcane Evaluation':20,Occult:20,[p.craft||'Pottery']:10},aug:{[powers]:1},rule:'Pay MP during rest to prepare one-use reagents up to Focus.'},
 Bard:{cost:230,skills:{...pair(p.bard||'Swordsmanship',20),Dodge:20,Music:30,Persuasion:30,Deception:20,History:20,Literature:20,'Nobility Etiquette':20},aug:{[powers]:1,Eloquent:1},rule:'CHA • Two languages. Silence blocks casting. Inspiration grants +10% to an ally.'},
 Monk:{cost:250,skills:{...pair('Hand',30),...pair('Staff',20),Dodge:30,Acrobatics:30,Climbing:20,Stealth:20,Philosophy:20,'First Aid':10},aug:{'Unarmed Attack':1},rule:'No magic source. Armor prevents Chi. Spend 1 Chi for an extra strike, Dodge or double movement.'}
 };
}
export function benefits(c:CharacterState){
 const a=campaign(c),p=c.picks,skills:Stats={},aug:Stats={},attrs:Stats={},gear:Stats={};
 let cost=0,kg=0,cc=0;
 const add=(to:Stats,values:Stats)=>Object.entries(values).forEach(([k,v])=>to[k]=(to[k]||0)+v);
 const unlocked=(name:string,level=2)=>a.purchases.some(x=>x.kind==='Breakthrough'&&x.name.endsWith('/'+name)&&x.level===level);
 const owns=(k:string)=>!!p['kit'+k]||a.purchases.some(x=>x.kind==='Kit'&&x.name===k);
 for(const [name,k] of Object.entries(kits(p)))if(owns(name)){
  if(p['kit'+name])cost+=k.cost;
  add(skills,k.skills);add(aug,k.aug);
 }
 for(const x of a.purchases){
  const to=x.kind==='Attribute'?attrs:x.kind==='Skill'?skills:x.kind==='Augment'?aug:null;
  if(to)add(to,{[x.name]:x.amount});
 }
 for(const x of a.bag){
  kg+=x.kg*x.count;cc+=x.cost*x.count;
  if(x.equipped&&x.stat)add(gear,{[x.stat]:x.bonus});
 }
 if(unlocked('Stone Skin'))add(aug,{'Natural Armor':1});
 const stage=c.level>=14?2:c.level>=7?1:0;
 const pet=((c.augments['Animal Companion']||0)+(aug['Animal Companion']||0)>=2&&!p.dismissed)?p.pet:'';
 if(pet==='Wolf')add(skills,{Dodge:[5,7,15][stage]});
 if(pet==='Bear')add(gear,{HP:[2,4,10][stage]});
 if(pet==='Raven')add(gear,{PER:stage===2?2:1,MIND:stage,INT:stage===2?2:0});
 return {owns,unlocked,cost,skills,aug,attrs,gear,kg,cc,stage,pet};
}
