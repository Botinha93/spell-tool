import rules from '../data/rules.json';

const book = rules as Record<string,(string|number)[]>;
for(const name of ['Hammers','Swordsmanship','Clubs and Maces'])book[name+' · two hand']=book[name];
const repeat:Record<string,number> = {
  'Heightened Senses':5, 'Weapon Specialization':5, 'Code of Honor':3, 'Sworn Enemy':3
};
export function levels(name:string, limit:number) {
  if(name==='Spell Echo')return [2];
  if(name==='Patron')return Array.from({length:limit-1},(_,i)=>i+2);
  if (repeat[name]) return Array.from({length:repeat[name]},(_,i)=>i+1);
  return Array.from(String(book[name][1]).matchAll(/(?:([1-8]) Levels?\b|Levels? ([1-8]):)/g),
    match=>Number(match[1] || match[2])).filter(n=>n<=limit);
}

const preview=document.createElement('aside');
preview.className='book-note';
preview.hidden=true;
preview.id='rule-preview';
const dialog=document.createElement('dialog');
dialog.className='book-note';
dialog.setAttribute('aria-labelledby','entry-title');
document.body.append(preview,dialog);

function explain(button:HTMLElement, pinned:boolean) {
  const name=button.dataset.rule!;
  const [page,description]=book[name];
  const body=String(description).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replace(/(-? ?[1-8] Levels?(?: each| for each sense)?:|Levels? [12]:|X Level:|-1 each code:)/g,'<br><b>$1</b> ')
    .replace(/^<br>/,'');
  return `<small>AWARUS　 /　 p. ${page}</small><h3 ${pinned?'id="entry-title"':''}>${name}</h3><p>${body}</p>`;
}

export function installRules(app:HTMLElement) {
  const hide=()=>{preview.hidden=true};
  app.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||!(e.target instanceof Element))return;
    const button=e.target.closest<HTMLElement>('[data-rule]');
    if(!button || button.contains(e.relatedTarget as Node|null))return;
    const rect=button.getBoundingClientRect();
    preview.innerHTML=explain(button,false)+'<small>Click to keep open and read more</small>';
    preview.hidden=false;
    preview.style.left=Math.max(8,rect.right+preview.offsetWidth+16<innerWidth?rect.right+8:rect.left-preview.offsetWidth-8)+'px';
    preview.style.top=Math.max(8,Math.min(rect.top,innerHeight-preview.offsetHeight-12))+'px';
  });
  app.addEventListener('pointerout',e=>{
    const button=e.target instanceof Element && e.target.closest('[data-rule]');
    if(button && !button.contains(e.relatedTarget as Node|null))hide();
  });
  window.addEventListener('scroll',hide,true);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
  app.addEventListener('click',e=>{
    const button=e.target instanceof Element && e.target.closest<HTMLElement>('[data-rule]');
    if(!button)return;
    hide();
    dialog.innerHTML='<form method="dialog"><button class="btn">Close ×</button></form>'+explain(button,true);
    dialog.showModal();
    dialog.scrollTop=0;
  });
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
