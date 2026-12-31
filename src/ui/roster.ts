import {ANCESTRIES,ATTRIBUTES,type CharacterState} from './character';
import {button,escape} from './companion';
import {GLYPH_MAP} from '../data/glyphs';
import {campaign} from '../engine/campaign';

const storage='awarus.roster.v1';
export function readRoster(first:CharacterState){
 try{
  const data=JSON.parse(localStorage.getItem(storage)||'null');
  if(data?.heroes?.[data.active])return data as {active:number,heroes:CharacterState[]};
 }catch{/* local mode */}
 return {active:0,heroes:[first]};
}
export function saveRoster(r:ReturnType<typeof readRoster>){
 localStorage.setItem(storage,JSON.stringify(r));
}
export function rosterBar(r:ReturnType<typeof readRoster>){
 return '<div class="game game-row roster"><label>Character<select id="roster">'+r.heroes.map((c,i)=>'<option value="'+i+'" '+(r.active===i?'selected':'')+'>'+escape(c.name||c.ancestry)+' · Lv '+c.level+'</option>').join('')+'</select></label>'+
 button('new','New')+button('duplicate','Duplicate')+button('export','Export JSON')+'<label class="btn">Import JSON<input hidden type="file" id="import-hero" accept=".json"></label>'+button('print','Print sheet')+'</div>';
}
export function download(c:CharacterState){
 const link=document.createElement('a');
 link.download=(c.name||'AwarUS')+'.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,hero:c},null,2)],{type:'application/json'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
export async function readHero(file:File):Promise<CharacterState>{
 const invalid=()=>{throw Error('Invalid AwarUS character file.')};
 if(file.size>2000000)invalid();
 const data=JSON.parse(await file.text(),(k,v)=>{
  if(['__proto__','prototype','constructor'].includes(k)||!Number.isFinite(v)&&typeof v==='number')invalid();
  return v;
 });
 const c:CharacterState=data.hero;
 if(data.version!==1||!c||!Object.hasOwn(ANCESTRIES,c.ancestry)||typeof c.name!=='string'||!Number.isInteger(c.level)||c.level<1||c.level>20||typeof c.coinRoll!=='number'||typeof c.budget!=='number')invalid();
 if(!ATTRIBUTES.every(k=>Number.isInteger(c.attributes[k])&&c.attributes[k]>=3&&c.attributes[k]<=17))invalid();
 const a=campaign(c);
 for(const dict of [c.skills,c.detriments,c.augments,a.spent])if(Object.values(dict).some(v=>typeof v!=='number'||v<0))invalid();
 if(Object.values(c.picks).some(s=>typeof s!=='string'))invalid();
 if(!Array.isArray(a.log)||!Array.isArray(a.bag)||!Array.isArray(a.purchases)||typeof a.earned!=='number')invalid();
 for(const v of a.purchases)if(typeof v.name!=='string'||![v.level,v.amount,v.cost].every(Number.isSafeInteger))invalid();
 for(const item of a.bag)if(typeof item.name!=='string'||![item.kg,item.cost,item.count,item.bonus].every(Number.isFinite))invalid();
 for(const v of Object.values(a.gains))if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))invalid();
 for(const s of [...a.slots,...a.reagents]){
  if(typeof s.name!=='string'||typeof s.fusion!=='string'||!Array.isArray(s.glyphs))invalid();
  for(const g of s.glyphs)if(!Object.hasOwn(GLYPH_MAP,g.id)||!Number.isSafeInteger(g.uid)||!Number.isSafeInteger(g.circle)||g.circle<1||g.circle>Math.sqrt(Number.MAX_SAFE_INTEGER))invalid();
 }
 return c;
}
