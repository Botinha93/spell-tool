import type { Evaluation } from '../types';
import { GEO } from './canvas';

const light: Record<string,string> = {
  fire:'#ff8538', water:'#41deff', air:'#dbfff9', earth:'#efba67',
  flesh:'#ff6383', spirit:'#bbaaff', weave:'#ed90ff',
};

let frame = 0;
let previous = '';

export function animateSpell(ev: Evaluation, replay = false) {
  cancelAnimationFrame(frame);
  const canvas = document.querySelector<HTMLCanvasElement>('.spell-motion');
  const ctx = canvas?.getContext('2d');
  const key = ev.items.map(g => g.id + g.circle).join(',');
  const changed = previous !== key;
  previous = key;
  if (!canvas || !ctx || !key || (!changed && !replay)) return;

  const rank = (id:string) => Math.max(0,...ev.items.filter(g => g.id === id).map(g => g.circle));
  const colors = ev.essenceIds.length ? ev.essenceIds : ['force'];
  const tau = 2 * Math.PI;
  const duration = (1850 + 320 * rank('linger')) / (1 + .23 * rank('hasten'));
  const start = performance.now() + 220 * rank('delay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced && !replay) return;
  const radius = Math.min(298, 90 + ev.maxCircle*18 + rank('reach')*25 + rank('spread')*20);
  const count = Math.min(150, 34 + ev.items.length*6 + rank('amplify')*14);
  const verbs = ev.verbIds.length ? ev.verbIds : ['conjure'];

  function draw(c:CanvasRenderingContext2D, t:number) {
    c.setTransform(1,0,0,1,GEO.center,GEO.center);
    c.clearRect(-360,-360,720,720);
    c.globalCompositeOperation = 'lighter';
    const opacity = Math.sin(Math.PI*t) * (rank('veil') ? .32 : .83);
    const pulse = Math.sin(t*Math.PI);
    for (const g of ev.items) {
      c.globalAlpha = opacity*.48;
      c.strokeStyle = light[g.id] ?? '#ffd995';
      c.lineWidth = 1.5;
      c.beginPath();
      const angle = t*tau + g.uid*2.4;
      c.arc(0,0,g.circle*GEO.width-3,angle,angle+pulse*4);
      c.stroke();
    }
    for (let i=0;i<count;i++) {
      const id = colors[i%colors.length];
      const verb = verbs[Math.floor(i/colors.length)%verbs.length];
      const seed = (i*.618034)%1;
      const u = (t*1.25 + seed)%1;
      let a = i*2.4 + t*2;
      let r = radius*u;
      switch (verb) {
        case 'mend': r = radius*(1-u); a -= u*4; break;
        case 'sense': r = radius*((t+(i%3)/3)%1); break;
        case 'bind': r = radius*(1-.8*t); a += 5*t; break;
        case 'ward': r = radius*(.86+.06*Math.sin(i*3))*pulse; break;
        case 'warp': a += 9*u; r *= Math.abs(Math.cos(a*2)); break;
        case 'move': a = -.6 + (seed-.5)*.38; r = radius*(2*u-1); break;
        default: r *= pulse;
      }
      if (rank('spread')) a += seed*tau;
      if (rank('pierce')) a = -.7 + .045*Math.sin(i);
      let x = r*Math.cos(a), y = r*Math.sin(a);
      if (rank('chain')) {
        const branch = i%(2+rank('chain'));
        x = .38*x + radius*.6*Math.cos(branch*2.4);
        y = .38*y + radius*.6*Math.sin(branch*2.4);
      }
      if (rank('anchor')) y = .35*y + radius*.45;
      c.save();
      c.translate(x,y);
      c.rotate(a);
      c.globalAlpha = opacity*Math.sin(u*Math.PI);
      c.fillStyle = c.strokeStyle = light[id] ?? '#ffdf95';
      c.lineWidth = 2;
      const s = 2 + seed*3 + rank('amplify');
      c.beginPath();
      switch (id) {
        case 'fire': c.rotate(-a); c.moveTo(-s,0); c.quadraticCurveTo(s,s*2,0,-s*4); break;
        case 'water': c.arc(0,0,s,0,tau); c.stroke(); break;
        case 'earth': c.rotate(t*6); c.rect(-s,-s,s*2,s*2); break;
        case 'air': c.arc(-32,0,32,-.45,.45); c.stroke(); break;
        case 'flesh': c.rect(-s,-1,2*s,2); c.rect(-1,-s,2,2*s); break;
        case 'spirit': c.ellipse(0,0,s*3,s,Math.sin(t*7+i),0,tau); break;
        case 'weave': c.moveTo(-s*3,0); c.lineTo(0,s); c.lineTo(s*3,0); c.lineTo(0,-s); break;
        default: c.rect(-s*3,-1,s*4,2);
      }
      if (id !== 'air' && id !== 'water') c.fill();
      c.restore();
    }
  }
  const tick = (now:number) => {
    const t = Math.max(0,(now-start)/duration);
    if (t>=1) { ctx.clearRect(-360,-360,720,720); return; }
    draw(ctx,t);
    frame = requestAnimationFrame(tick);
  };
  if (reduced) draw(ctx,.5);
  else frame = requestAnimationFrame(tick);
}
