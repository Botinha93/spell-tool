import {navigation} from './navigation';
import book from '../data/bestiary.json';
import {encounter,weight,challenge,creatureRating,type Group} from '../engine/encounter';
import './encounters.css';

type Enemy=Group & {page:number;name:string};
type Plan={party:Group[];enemies:Enemy[];name:string};
const blank=():Plan=>({party:[{count:4,rating:3}],enemies:[],name:''});
const storage='awarus.encounters.v1';
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=(n:number)=>String(Number(n.toFixed(2)));
const btn=(id:string,label:string)=>'<button type="button" data-operation="'+id+'">'+esc(label)+'</button>';
const field=(key:string,label:string,value:number,min=1,max=999)=>'<label>'+label+'<input type="number" min="'+min+'" max="'+max+'" data-value="'+key+'" value="'+value+'"></label>';
const details=(m:typeof book[number])=>'<div class="monster">'+
 '<p><b>'+esc(m.group)+' · p. '+m.page+'</b> · '+m.hp+' HP · Protection '+m.pi+' · '+m.cr*10+' base XP</p>'+
 '<div class="attributes">'+m.stats.map((v,i)=>'<span>'+['STR','CON','AGI','DEX','PER','MIND','INT','CHA'][i]+' <b>'+v+'</b></span>').join('')+'</div>'+
 '<p>'+m.actions+' actions · '+m.reactions+' reactions · '+esc(m.movement)+'</p><p><b>Attacks</b> '+esc(m.attacks)+'</p>'+
 esc(m.traits).split(/(?=Skills:|Augments:|Immunities:|Weaknesses:|Resistances:)/).map(t=>'<p>'+t+'</p>').join('')+
 '<p><b>In combat</b> '+esc(m.tactics)+'</p></div>';

export function encounters(root:HTMLElement){
 let plan=blank(),saved:Plan[]=[];
 try{
  const data=JSON.parse(localStorage.getItem(storage)||'null');
  if(data){plan=data.plan;saved=data.saved}
 }catch{/* storage is optional */}
 root.innerHTML=`${navigation("encounters")}<main class="enc">
 <header><div><small>AWARUS　/　GAME MASTER</small><h1>Encounter builder</h1></div>
 <div class="dragon" aria-hidden="true"></div></header>
 <nav class="quick"><a href="#party">Party</a><a href="#result" id="estimate">Encounter</a><a href="#library">Bestiary</a></nav><div class="desk"><section>
 <div class="tools"><input id="title" aria-label="Encounter name" placeholder="Encounter name" maxlength="80">
 ${btn('save','Save copy')}<select id="saved" aria-label="Load encounter"></select>${btn('reset','New')}${btn('example','Ambush · p. 173')}${btn('print','Print')}</div>
 <p id="notice" role="status"></p><div id="party"></div><div id="result" aria-live="polite"></div>
 <div id="foes"></div>
 <details class="custom"><summary>Custom creature · calculate CR</summary>
 <p>Enter the strongest repeatable attack, including all direct damage before protection. The initial values describe the Ogre on p. 172.</p>
 <input id="customName" placeholder="Creature name" aria-label="Custom creature name" maxlength="60">
 <div class="tools">${field('hp','HP',45,1,99999)}${field('pi','PI',2,0,100)}${field('actions','Actions',2,1,50)}
 <label>Average damage<input id="damage" type="number" min="0" max="999" step="any" value="12"></label>
 ${field('accuracy','Hit %',50,0,100)}${field('special','Special points',0,0,20)}${field('adjust','Peer adjustment',0,-1,1)}
 <label><input type="checkbox" id="resist"> Common resistance</label></div>
 <p>Count +1 per major ability or +2 for immediate incapacitation. Usually 3 points or less.</p>
 <div id="customResult"></div></details>
 <details><summary>How the estimate works</summary>
 <p>Pages 172–173 rate one equal-CR foe as hard but fair for four equal-level heroes. Each doubling of enemies adds about 2 CR.</p>
 <p>For mixed groups we give each creature weight 2^(CR/2), sum those weights and take 2 × log₂ of the total. Party weight uses levels in the same formula, divided by four. This extension and the difficulty bands are estimates.</p>
 <p>Round the difference to the nearest CR. −2 or lower is easy, −1 moderate, 0 hard but fair, +1 severe and +2 or higher deadly. Terrain, control effects, resistances and available resources can shift the outcome.</p>
 <p>XP assumes full defeat. Pages 79 and 173 award 10 × CR plus CR per creature, including lone enemies. For fleeing enemies adjust the award in proportion to HP lost.</p></details>
 </section>
 <aside id="library"><h2>Bestiary <span id="found"></span></h2>
 <input type="search" id="query" placeholder="Search names, attacks or abilities…" aria-label="Search bestiary">
 <div class="tools"><select id="group" aria-label="Family or habitat"><option value="">All families & habitats</option>${[...new Set(book.map(m=>m.group))].sort().map(n=>'<option>'+esc(n)+'</option>').join('')}</select>
 <select id="rating" aria-label="Challenge rating"><option value="">All CR</option>${[...new Set(book.map(m=>m.cr))].sort((a,b)=>a-b).map(n=>'<option value="'+n+'">CR '+n+'</option>').join('')}</select>
 <select id="sort" aria-label="Sort"><option>Closest fit</option><option>Name</option><option>Lowest CR</option><option>Book order</option></select></div>
 <p>Each preview shows encounter CR after adding one creature.</p><div id="catalog"></div></aside></div></main>`;
 const el=(id:string)=>root.querySelector<HTMLInputElement>('#'+id)!;
 const custom:Record<string,number>={hp:45,pi:2,actions:2,accuracy:50,special:0,adjust:0};
 const profile=(page:number)=>book.find(m=>m.page===page)!;
 const opened=(id:string)=>new Set(Array.from(el(id).querySelectorAll<HTMLDetailsElement>('details[open]'),x=>x.dataset.key));
 function save(){
  try{localStorage.setItem(storage,JSON.stringify({plan,saved}))}
  catch{el('notice').textContent='Storage unavailable. Print a copy before leaving.'}
 }
 function library(){
  const open=opened('catalog');
  const {used,target}=encounter(plan.party,plan.enemies);
  const next=(cr:number)=>challenge(used+weight(cr));
  const q=el('query').value.toLowerCase().trim();
  const results=book.filter(m=>(!el('group').value||m.group===el('group').value)&&
   (!el('rating').value||m.cr===Number(el('rating').value))&&
   [m.name,m.group,m.attacks,m.traits,m.tactics,m.movement].join(' ').toLowerCase().includes(q));
  const sort=el('sort').value;
  results.sort((a,b)=>sort==='Name'?a.name.localeCompare(b.name):sort==='Lowest CR'?a.cr-b.cr:
    sort==='Book order'?a.page-b.page:Math.abs(next(a.cr)-target)-Math.abs(next(b.cr)-target));
  el('found').textContent=results.length+' / '+book.length;
  el('catalog').innerHTML=results.map(m=>'<article><details data-key="'+m.page+'" '+(open.has(String(m.page))?'open':'')+'><summary>'+esc(m.name)+' <small>CR '+m.cr+' · '+m.hp+' HP</small></summary>'+details(m)+'</details>'+
    btn('add:'+m.page,'+ Add → '+fmt(next(m.cr)))+'</article>').join('')||'<p>No creatures match these filters.</p>';
 }
 function customCR(){
  const damage=el('damage');
  const r=creatureRating(custom.hp,custom.pi,el('resist').checked,custom.actions,Number(damage.value),custom.accuracy,custom.special,custom.adjust);
  el('customResult').innerHTML='Defense '+fmt(r.defense)+' · Offense '+fmt(r.offense)+' · <b>CR '+r.cr+'</b> '+
    (damage.value&&damage.validity.valid&&r.cr>=1&&r.cr<=100?btn('custom','Add creature'):'Enter valid damage and a CR from 1 to 100.');
  return r.cr;
 }
 function render(){
  const open=opened('foes');
  const x=encounter(plan.party,plan.enemies);
  const count=plan.enemies.reduce((s,g)=>s+g.count,0);
  const total=(key:'actions'|'hp')=>plan.enemies.reduce((s,g)=>s+g.count*(g.page?parseInt(String(profile(g.page)[key])):0),0);
  const ratio=x.used/x.budget;
  el('estimate').textContent=x.rating===null?'Encounter':'CR '+fmt(x.rating)+' / '+fmt(x.target);
  el('title').value=plan.name;
  el('found').closest('aside')!.querySelector('p')!.textContent='Current CR '+(x.rating===null?'—':fmt(x.rating))+' · Target '+fmt(x.target)+' · Add previews the resulting CR.';
  el('saved').innerHTML='<option value="">Load saved…</option>'+saved.map((s,i)=>'<option value="'+i+'">'+esc(s.name)+'</option>').join('');
  el('party').innerHTML='<h2>Party <span>'+x.size+' heroes</span></h2>'+plan.party.map((g,i)=>'<div class="tools">'+field('party:'+i,'Heroes',g.count,1,100)+field('level:'+i,'Level',g.rating,1,20)+(plan.party.length>1?btn('drop:'+i,'Remove'):'')+'</div>').join('')+btn('group','+ Add level group');
  el('result').innerHTML='<small>ESTIMATED DIFFICULTY</small><h2>'+x.difficulty+'</h2>'+
   '<div class="numbers"><div>Encounter CR<b>'+(x.rating===null?'—':fmt(x.rating))+'</b></div><div>Party target<b>'+fmt(x.target)+'</b></div><div>Party XP<b>'+x.xp+'</b></div><div>XP each<b>'+fmt(x.xp/x.size)+'</b></div></div>'+
   '<div class="gauge"><div style="width:'+Math.min(100,ratio*50)+'%"></div></div>'+
   '<p>'+fmt(ratio*100)+'% of hard budget · '+10*x.bonus+' base XP + '+x.bonus+' group bonus</p>'+
   (x.budget-x.used>=weight(1)?'<p>Room for one more foe up to CR '+Math.floor(challenge(x.budget-x.used)+1e-9)+'.</p>':ratio>1?'<p>Reduce enemy numbers or CR to bring the encounter closer to target.</p>':'');
  el('foes').innerHTML='<h2>Opposition <span>'+count+' creatures</span></h2>'+
   (count?'<p>'+total('hp')+' HP · '+total('actions')+' actions per round'+(plan.enemies.some(g=>!g.page)?' · library creatures only':'')+(count>x.size?' · Party outnumbered':'')+'</p>':'<p>Add creatures from the bestiary or create an opponent below.</p>')+
   plan.enemies.map((g,i)=>'<div class="enemy"><div class="tools"><b>'+esc(g.name)+' · CR '+g.rating+'</b>'+btn('minus:'+i,'−')+field('count:'+i,'Count',g.count)+btn('plus:'+i,'+')+btn('remove:'+i,'Remove')+'</div>'+
   (g.page?'<details data-key="'+g.page+'" '+(open.has(String(g.page))?'open':'')+'><summary>Combat profile · '+11*g.rating*g.count+' XP</summary>'+details(profile(g.page))+'</details>':'')+'</div>').join('');
  library();save();
 }
 function add(page:number){
  const existing=plan.enemies.find(g=>g.page===page);
  const m=profile(page);
  if(existing)existing.count=Math.min(999,existing.count+1);
  else plan.enemies.push({page,name:m.name,rating:m.cr,count:1});
 }
 root.addEventListener('input',e=>{
  if(!(e.target instanceof HTMLInputElement))return;
  if(e.target.id==='query')library();
  if(e.target.id==='title'){plan.name=e.target.value;save()}
  if(e.target.id==='damage')customCR();
 });
 root.addEventListener('change',e=>{
  const t=e.target;
  if(!(t instanceof HTMLInputElement||t instanceof HTMLSelectElement))return;
  if(t.id==='saved'&&t.value){plan=structuredClone(saved[Number(t.value)]);render();return}
  if(t instanceof HTMLSelectElement){library();return}
  if(t.id==='resist'){customCR();return}
  if(!t.dataset.value)return;
  const [k,index]=t.dataset.value.split(':'),i=Number(index);
  const v=Math.min(Number(t.max),Math.max(Number(t.min),Math.round(Number(t.value))));
  t.value=String(v);
  if(k==='party')plan.party[i].count=v;
  else if(k==='level')plan.party[i].rating=v;
  else if(k==='count')plan.enemies[i].count=v;
  else{custom[k]=v;customCR();return}
  render();
 });
 root.addEventListener('click',e=>{
  const id=e.target instanceof Element?e.target.closest<HTMLElement>('[data-operation]')?.dataset.operation:null;
  if(!id)return;
  const [op,arg]=id.split(':'),i=Number(arg);
  el('notice').textContent='';
  if(op==='add'){add(i);el('catalog').scrollTop=0}
  if(op==='custom')plan.enemies.push({page:0,name:el('customName').value.trim()||'Custom creature',rating:customCR(),count:1});
  if(op==='group')plan.party.push({count:1,rating:plan.party[0].rating});
  if(op==='drop')plan.party.splice(i,1);
  if(op==='remove')plan.enemies.splice(i,1);
  if(op==='minus'&&--plan.enemies[i].count===0)plan.enemies.splice(i,1);
  if(op==='plus')plan.enemies[i].count=Math.min(999,plan.enemies[i].count+1);
  if(op==='save'){
   plan.name=plan.name.trim()||'Encounter '+(saved.length+1);
   saved.push(structuredClone(plan));el('notice').textContent='Saved to this browser.';
  }
  if(op==='reset')plan=blank();
  if(op==='example'){plan=blank();plan.name='An ambush';add(182);plan.enemies[0].count=4;add(185)}
  if(op==='print'){
   const closed=Array.from(el('foes').querySelectorAll<HTMLDetailsElement>('details:not([open])'));
   closed.forEach(n=>n.open=true);window.print();closed.forEach(n=>n.open=false);return;
  }
  render();
 });
 customCR();render();
}
