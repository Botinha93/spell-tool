export interface Group { rating:number; count:number }

// §14.2.3: doubling equal enemies adds two challenge levels.
// The inverse maps ratings to additive weights for heterogeneous groups.
export const weight = (rating:number) => 2 ** (rating / 2);
export const challenge = (points:number) => 2 * Math.log2(points);
export function encounter(party:Group[], enemies:Group[]) {
  const sum = (groups:Group[]) => groups.reduce((n,g)=>n+g.count*weight(g.rating),0);
  const size = party.reduce((n,g)=>n+g.count,0);
  const budget = sum(party)/4;
  const used = sum(enemies);
  const target = challenge(budget);
  const rating = used ? challenge(used) : null;
  const delta = rating===null ? 0 : rating-target;
  const difficulty = rating===null ? 'Empty' : delta < -1.5 ? 'Easy'
    : delta < -0.5 ? 'Moderate' : delta < 0.5 ? 'Hard but fair'
    : delta < 1.5 ? 'Severe' : 'Deadly';
  // §§9.2.1.1 and 14.2.3 include singleton groups in the bonus.
  const bonus = enemies.reduce((n,g)=>n+g.count*g.rating,0);
  return {size,target,budget,used,rating,delta,difficulty,bonus,xp:11*bonus};
}

export function creatureRating(hp:number,pi:number,resist:boolean,actions:number,
  damage:number,accuracy:number,special:number,adjust:number) {
  const defense=hp/10+pi/2+Number(resist);
  const offense=actions*damage/6+(accuracy>=60?1:accuracy<=40?-1:0);
  return {defense,offense,cr:Math.round((defense+offense)/2)+special+adjust};
}
