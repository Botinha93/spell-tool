import type {CharacterState} from '../ui/character';
import {derive} from '../ui/progression';
import {button,escape,fields,gods,grants,log} from '../ui/companion';
import {campaign,check,dieRoll,type Pattern} from './campaign';
import {evaluateSpell} from './evaluate';
import type {AppState} from '../ui/state';
import {GLYPH_MAP} from '../data/glyphs';
import {PRESET_SPELLS} from '../data/presets';

const mods:Record<string,string>={maxed:'Maxed Spells',range:'Increase Magic Range',silent:'Magic Without Somatic Components',extend:'Extend Magic',environment:'Favorable Environment'};
const key=(s:Pattern)=>JSON.stringify([s.fusion,s.glyphs.map(g=>g.id+':'+g.circle).sort()]);
export function magic(c:CharacterState,state:AppState){
 const d=derive(c),a=campaign(c),p=c.picks;
 const pact=!!d.patron&&(!d.faith||!!p.pact);
 const faith=!!d.faith&&!pact,unit=pact?'uses':faith?'Faith':'MP';
 const reagent=d.b.owns('Alchemist');
 const pool=pact?0:Math.max(0,(faith?d.devotion:d.mp)-(a.spent[unit]||0));
 const options:Record<string,string>={fusion:p.fusion||'',baseStack:p.baseStack};
 if(!pact){
  for(const [k,n] of Object.entries(mods))if(d.augLevel(n))options[k]=p[k];
  if(d.augLevel('Elemental Attunement'))options.affinity=p.affinity;
  if(faith)options.radiant=p.radiant;
 }
 const {unlocked}=d.b;
 if(!pact&&!faith){
  const discount=(k:string,n=1)=>{if(k)options['discount'+k]=String(Number(options['discount'+k]||0)+n)};
  if(unlocked('Elementalist'))for(const k of new Set([p.firstPath,p.secondPath]))discount(k,unlocked('Elementalist',11)?2:1);
  if(unlocked('Blood Of Dragons'))discount(p.dragon);
  if(unlocked('Mentalist')){discount('weave');options.mental='1'}
  if(unlocked('Storm Caller')){discount('air');discount('water')}
  if(unlocked('Transmuter',5))options.transmute='1';
 }
 const known=(id:string)=>{
  if(pact)return true;
  if(faith)return !!gods[p.deity]?.glyphs.includes(id);
  if(d.b.owns('Ranger')&&(['spirit','weave','fire'].includes(id)||id==='water'&&!unlocked('Wild Warden')))return false;
  if(d.b.owns('Druid')&&['spirit','weave','fire'].includes(id))return false;
  return !!p['know'+id];
 };
 const current:Pattern={name:state.name.trim()||'Untitled spell',glyphs:structuredClone(state.placed),fusion:options.fusion};
 const sig=key(current);
 const matches=(s:Pattern)=>key(s)===sig;
 const grant=pact?grants(c).find(g=>g.name&&PRESET_SPELLS.some(s=>s.name.toLowerCase()===g.name.toLowerCase()&&key({name:s.name,fusion:'',glyphs:s.glyphs.map(([id,circle],uid)=>({id,circle,uid}))})===sig)):undefined;
 const mode=pact||faith||reagent?'attuned':state.caster.mode;
 const caster={rank:d.rank,mpPool:pool,sigilCapacity:Math.max(0,d.fp),mode} as AppState['caster'];
 const ev=evaluateSpell(state.placed,{...caster,mpPool:Infinity,sigilCapacity:pact?Infinity:caster.sigilCapacity},options);
 ev.resource=unit;
 const errors=[...d.restrictions];
 if(!d.rank&&!d.faith&&!d.patron)errors.push('Acquire a magic source first.');
 if(!pact&&!faith&&d.rank===1&&Object.values(GLYPH_MAP).filter(g=>g.kind==='essence'&&p['know'+g.id]).length>1&&!p.extraPaths&&!unlocked('Wild Warden'))errors.push('Rank I opens one Path. Record extra Path permission in Magic.');
 if(ev.items.some(g=>!known(g.id)))errors.push('This composition includes unknown glyphs.');
 if(pact){
  ev.totalCost=0;
  if(grant&&ev.maxCircle>grant.circle)errors.push('Exceeds the granted circle.');
  if(!grant)errors.push('Choose a granted spell from the pact list.');
  else if((a.spent[grant.key]||0)>=grant.uses)errors.push('No uses remaining before rest.');
 }else if(ev.totalCost>pool)errors.push('Insufficient '+unit+'.');
 if(mode==='attuned'&&!pact&&!reagent&&!a.slots.slice(0,d.slots).some(matches))errors.push('Attune this composition before casting.');
 if(reagent&&a.reagents.length>=d.fp)errors.push('Reagent capacity reached.');
 if(!d.actions)errors.push('No actions available.');
 for(const text of errors)ev.issues.push({severity:'error',text});
 ev.valid=ev.valid&&!errors.length;
 const {input,toggle,select}=fields(c);
 const list=(items:Pattern[],op:string)=>items.map((s,i)=>button(op+':'+i,s.name)).join('');
 const panel='<section class="game casting">'+
 '<strong>'+escape(c.name||c.ancestry)+' · '+(pact?'Patron · CHA':faith?'Faith · MIND':d.castAttr+' · '+pool+' MP')+'</strong> '+button('sandbox','Sandbox')+
 (d.faith&&d.patron?toggle('pact','Use patron grants'):'')+
 (pact?grants(c).map(g=>button('grant:'+g.key,(g.name||'Unassigned')+' · '+(g.uses-(a.spent[g.key]||0))+'/'+g.uses)).join('')+(d.b.owns('Warlock')?button('minor',p.minor||'Minor spell'):''):
 (reagent?'<p>Use a prepared reagent</p>'+list(a.reagents,'release'):'<p>Attuned · '+a.slots.length+' / '+d.slots+'</p>'+list(a.slots,'slot')+button('attune','Attune'))+
 '<div class="game-row">'+Object.entries(mods).filter(([,n])=>d.augLevel(n)).map(([k,n])=>toggle(k,n)).join('')+(faith?toggle('radiant','Radiant'):'')+
 select('fusion','Fusion',['Acid','Mud','Poison','Steam','Smoke','Vitality'],'Automatic')+'</div>')+
 (a.bag.some(v=>v.equipped&&!v.used&&v.name==='Second Hand')?toggle('reroll','Use open Second Hand on failure'):'')+
 (mode==='ritual'?input('components','Components','text')+toggle('minutes','GM · minutes for excess glyphs'):'')+
 '<div class="game-row">'+input('casting','Casting %')+input('opposed','Dodge %')+button('cast',reagent?'Prepare at rest':'Cast')+'</div><p>'+escape(a.log[0])+'</p></section>';
 function action(op:string,arg:string){
  if(op==='minor'&&!p.minor)throw Error('Enter the minor spell in Magic.');
  if(op==='minor'&&p.minor)return log(c,p.minor+' · Circle I at will');
  if(op==='release'){
   const [s]=a.reagents.splice(Number(arg),1);
   return log(c,'Released '+s.name+' · '+s.glyphs.map(g=>g.id+' '+g.circle).join(', '));
  }
  if(op==='grant'){
   const g=grants(c).find(x=>x.key===arg);
   const spell=PRESET_SPELLS.find(s=>s.name.toLowerCase()===g?.name.toLowerCase());
   if(spell&&g&&spell.glyphs.some(([,n])=>n>g.circle))throw Error('This spell exceeds the granted circle.');
   if(!spell)throw Error('Enter an exact library spell name in Magic.');
   state.placed=spell.glyphs.map(([id,circle])=>({id,circle,uid:state.nextUid++}));state.name=spell.name;p.fusion='';
  }
  if(op==='slot'){
   const s=a.slots[Number(arg)];
   state.placed=structuredClone(s.glyphs);state.name=s.name;p.fusion=s.fusion;state.caster.mode='attuned';
   state.nextUid=Math.max(0,...state.placed.map(g=>g.uid))+1;
  }
  if(op==='attune'){
   if(errors.some(s=>s.includes('Path')||s.includes('source'))||!evaluateSpell(state.placed,{...caster,mode:'attuned',mpPool:Infinity}).valid||ev.items.some(g=>!known(g.id))||d.restrictions.length)throw Error('Choose a valid, known spell within Focus.');
   if(a.slots.length>=d.slots||a.slots.some(matches))throw Error('Already attuned or no free slots.');
   a.slots.push(current);state.caster.mode='attuned';
  }
  if(op==='cast'){
   if(!ev.valid)throw Error(ev.issues.find(v=>v.severity==='error')?.text||'Choose a spell.');
   const roll=!reagent&&!(ev.verbIds.length===1&&ev.verbIds[0]==='sense');
   if(roll&&!p.casting)throw Error('Set the spellcasting skill target.');
   const goal=d.wounded?Math.floor(Number(p.casting)/2):Number(p.casting);
   let result=roll?check(goal,p.opposed?Number(p.opposed):undefined):undefined;
   const book=a.bag.find(v=>v.equipped&&!v.used&&v.name==='Second Hand');
   if(book&&p.reroll&&result&&!result.success){
    book.used=true;result=check(goal,p.opposed?Number(p.opposed):undefined);
    result.text='Second Hand · '+result.text;
   }
   const resource=grant?.key||unit,cost=grant?1:ev.totalCost;
   a.spent[resource]=(a.spent[resource]||0)+cost;
   if(reagent)a.reagents.push(current);
   const echo=result?.critical&&result.success&&d.augLevel('Spell Echo');
   const damage=()=>ev.damage.map(hit=>{
    let n=0;
    if(!options.maxed&&hit.dice>100000)return hit.dice+'d4 '+hit.type;
    if(options.maxed)n=hit.dice*4;
    else for(let i=0;i<hit.dice;i++)n+=dieRoll(4);
    return n+' '+hit.type;
   }).join(', ');
   const over=mode==='ritual'&&p.minutes?ev.casting.modeActions:0;
   return log(c,[current.name,'−'+cost+' '+unit,reagent?'Prepared':result?.text||'No roll',!reagent&&result?.success!==false?damage():'',echo?'Echo '+damage():'',ev.actions-over+' actions'+(over?' + '+over+' min':''),mode==='ritual'?p.components:''].filter(Boolean).join(' · '));
  }
  return '';
 }
 return {caster,ev,panel,known,action,unit,actions:d.actions,pact};
}
