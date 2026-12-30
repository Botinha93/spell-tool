import weapons from './weapons.json';

// Chapter 15. Skill, hands, damage class, dice, cost and mass.
export const arms:Record<string,[string,number,string,string,number,number]>=Object.fromEntries(
 Object.entries(weapons).map(([name,[skill,hands,kind,dice,cc,kg]])=>
   [name,[String(skill),Number(hands),String(kind),String(dice),Number(cc),Number(kg)]])
);
// PI, CC, kg, AGI penalty, DEX penalty
export const armor:Record<string,number[]>={
 'Padded coat':[1,35,3,0,0],'Leather armor':[1,50,2.5,0,0],'Hide coat':[2,90,6,0,0],
 'Scale vest':[2,112,6.5,0,0],'Mail shirt':[3,215,10,0,0],Brigandine:[4,345,13,5,0],
 'Half plate':[5,485,17,10,5],'Full plate':[6,690,24,15,10],
 'Quilted jack':[1,66,1.8,0,0],'Ring coat':[2,80,8,0,0],'Bronze cuirass':[3,245,8.5,0,0],
 'Splint armor':[4,310,16,10,0]
};
export const shields:Record<string,number[]>={
 Buckler:[1,32,1],'Round shield':[2,65,3],'Tower shield':[3,140,8],'Steel shield':[2,88,2.5]
};
