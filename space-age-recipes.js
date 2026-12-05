/* FCC: explicitly selected Vulcanus recipe variants. One primary output; lava stone byproduct is not included in the flow graph. */
(function(root){
'use strict';
const variants={
 'molten-iron':['Molten iron from lava',16,250,'foundry',{'lava':500,'calcite':1}],
 'molten-copper':['Molten copper from lava',16,250,'foundry',{'lava':500,'calcite':1}],
 'iron-plate':['Cast iron plate',3.2,2,'foundry',{'molten-iron':20}],
 'copper-plate':['Cast copper plate',3.2,2,'foundry',{'molten-copper':20}],
 'steel-plate':['Cast steel plate',3.2,1,'foundry',{'molten-iron':30}],
 'iron-gear-wheel':['Cast iron gear wheel',1,1,'foundry',{'molten-iron':10}],
 'iron-stick':['Cast iron stick',1,4,'foundry',{'molten-iron':20}],
 'copper-cable':['Cast copper cable',1,2,'foundry',{'molten-copper':5}],
 'pipe':['Cast pipe',1,1,'foundry',{'molten-iron':10}],
 'pipe-to-ground':['Cast underground pipe',1,2,'foundry',{'molten-iron':50,'pipe':10}],
 'concrete':['Cast concrete',10,10,'foundry',{'molten-iron':20,'stone-brick':5,'water':100}],
 'low-density-structure':['Cast low density structure',15,1,'foundry',{'molten-iron':80,'molten-copper':250,'plastic-bar':5}],
 'carbon':['Carbon from coal',1,1,'chem',{'coal':2,'sulfuric-acid':20}],
 'tungsten-carbide':['Tungsten carbide',1,1,'asm',{'carbon':1,'tungsten-ore':2,'sulfuric-acid':10}],
 'tungsten-plate':['Tungsten plate',10,1,'foundry',{'tungsten-ore':4,'molten-iron':10}],
 'metallurgic-science-pack':['Metallurgic science pack',10,1,'foundry',{'tungsten-carbide':3,'tungsten-plate':2,'molten-copper':200}],
 'foundry':['Foundry',10,1,'foundry',{'tungsten-carbide':50,'steel-plate':50,'electronic-circuit':30,'refined-concrete':20,'lubricant':20}],
 'big-mining-drill':['Big mining drill',30,1,'foundry',{'electric-mining-drill':1,'electric-engine-unit':10,'advanced-circuit':10,'tungsten-carbide':20,'molten-iron':200}]
};
const external=['lava','calcite','tungsten-ore','stone','coal','water','sulfuric-acid','lubricant','heavy-oil','light-oil','petroleum-gas','crude-oil','iron-ore','copper-ore'];
function model(base,context,planet){
 if(planet!=='Vulcanus')return {recipes:base,contexts:context};
 const recipes={...base,...variants};
 for(const id of ['transport-belt','underground-belt','splitter','fast-transport-belt','fast-underground-belt','fast-splitter','express-transport-belt','express-underground-belt','express-splitter'])if(recipes[id])recipes[id]=[...recipes[id].slice(0,3),'foundry',recipes[id][4]];
 return {recipes,contexts:{...context,stopBus:new Set([...context.stopBus,...external,'molten-iron','molten-copper','carbon','tungsten-carbide','tungsten-plate']),stopRaw:new Set([...context.stopRaw,...external]),fluids:new Set([...context.fluids,'lava','molten-iron','molten-copper']),names:{...context.names,lava:'Lava',calcite:'Calcite','tungsten-ore':'Tungsten ore'}}};
}
if(typeof module==='object'&&module.exports)module.exports={model,variants};
root.FCCSpaceAge={model,variants};
})(typeof window==='undefined'?globalThis:window);
