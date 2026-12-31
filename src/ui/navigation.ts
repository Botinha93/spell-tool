import {glyphUrl} from '../assets/glyphs';
export function navigation(active:'spell'|'character'|'encounters'){
  const pages=[['spell','Spells','fire'],['character','Characters','flesh'],['encounters','Encounters','earth']];
  return `<nav class="atlas" aria-label="Workshops">
    <div class="imprint"><img src="${glyphUrl('weave')}" alt="">AwarUS</div>
    ${pages.map(([page,label,glyph])=>{
      const link=page==='encounters'||active==='encounters';
      const tag=link?'a':'button';
      const address=page==='encounters'?'?encounters':page==='character'?'?character':'./';
      return `<${tag} ${link?'href="'+address+'"':'data-act="view-'+page+'"'} ${page===active?'aria-current="page"':''}><img src="${glyphUrl(glyph)}" alt="">${label}</${tag}>`;
    }).join('')}
  </nav>`;
}
