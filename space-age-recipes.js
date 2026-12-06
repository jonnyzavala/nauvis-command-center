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

// Deterministic primary-product projections from Wube Factorio 2.0.77 prototypes.
// https://github.com/wube/factorio-data/blob/2.0.77/space-age/prototypes/recipe.lua
// Byproducts, recycling, catalyst loops and spoilage/fuel overhead are not credited.
const catalog={
 ground:{
  "space-platform-foundation":["Space platform foundation",10,1,"asm",{"steel-plate":20,"copper-cable":20}],
  "space-platform-starter-pack":["Space platform starter pack",60,1,"asm",{"space-platform-foundation":60,"steel-plate":20,"processing-unit":20}],
  "cargo-bay":["Cargo bay",10,1,"asm",{"steel-plate":20,"low-density-structure":20,"processing-unit":5}],
  "asteroid-collector":["Asteroid collector",10,1,"asm",{"low-density-structure":20,"electric-engine-unit":8,"processing-unit":5}],
  "crusher":["Crusher",10,1,"asm",{"low-density-structure":20,"steel-plate":10,"electric-engine-unit":10}],
  "thruster":["Thruster",10,1,"asm",{"steel-plate":10,"processing-unit":10,"electric-engine-unit":5}],
  "rocket-turret":["Rocket turret",10,1,"asm",{"rocket-launcher":4,"processing-unit":4,"carbon-fiber":20,"steel-plate":20,"iron-gear-wheel":20}],
  "heating-tower":["Heating tower",10,1,"asm",{"boiler":2,"heat-pipe":5,"concrete":20}],
  "railgun-ammo":["Railgun ammo",25,1,"asm",{"steel-plate":5,"copper-cable":10,"explosives":2}],
  "toolbelt-equipment":["Toolbelt equipment",10,1,"asm",{"advanced-circuit":3,"carbon-fiber":10}],
  "battery-mk3-equipment":["Battery mk3 equipment",10,1,"asm",{"battery-mk2-equipment":5,"supercapacitor":10}],
  "capture-robot-rocket":["Capture robot rocket",10,1,"asm",{"flying-robot-frame":1,"steel-plate":2,"bioflux":20,"processing-unit":2}],
  "biolab":["Biolab",10,1,"asm",{"lab":1,"biter-egg":10,"refined-concrete":25,"capture-robot-rocket":2,"uranium-235":3}]
 },
 vulcanus:{
  "turbo-transport-belt":["Turbo transport belt",0.5,1,"foundry",{"tungsten-plate":5,"express-transport-belt":1,"lubricant":20}],
  "turbo-underground-belt":["Turbo underground belt",2,2,"foundry",{"tungsten-plate":40,"express-underground-belt":2,"lubricant":40}],
  "turbo-splitter":["Turbo splitter",2,1,"foundry",{"express-splitter":1,"tungsten-plate":15,"processing-unit":2,"lubricant":80}],
  "heavy-oil":["Heavy oil (simple coal liquefaction)",5,50,"chem",{"coal":10,"calcite":2,"sulfuric-acid":25}]
 },
 fulgora:{
  "holmium-solution":["Holmium solution",10,100,"chem",{"holmium-ore":2,"stone":1,"water":10}],
  "holmium-plate":["Holmium plate",1,1,"asm",{"holmium-solution":20}],
  "electromagnetic-plant":["Electromagnetic plant",10,1,"asm",{"holmium-plate":150,"steel-plate":50,"processing-unit":50,"refined-concrete":50}],
  "superconductor":["Superconductor",5,2,"em",{"holmium-plate":1,"copper-plate":1,"plastic-bar":1,"light-oil":5}],
  "supercapacitor":["Supercapacitor",10,1,"em",{"holmium-plate":2,"superconductor":2,"electronic-circuit":4,"battery":1,"electrolyte":10}],
  "electrolyte":["Electrolyte",5,10,"em",{"stone":1,"heavy-oil":10,"holmium-solution":10}],
  "electromagnetic-science-pack":["Electromagnetic science pack",10,1,"em",{"supercapacitor":1,"accumulator":1,"electrolyte":25,"holmium-solution":25}],
  "lightning-rod":["Lightning rod",5,1,"em",{"copper-cable":12,"steel-plate":8,"stone-brick":4}],
  "lightning-collector":["Lightning collector",5,1,"em",{"lightning-rod":1,"supercapacitor":8,"accumulator":1,"electrolyte":80}],
  "teslagun":["Teslagun",30,1,"em",{"holmium-plate":10,"superconductor":10,"plastic-bar":30,"electrolyte":100}],
  "tesla-turret":["Tesla turret",30,1,"em",{"teslagun":1,"supercapacitor":10,"processing-unit":10,"superconductor":50,"electrolyte":500}],
  "tesla-ammo":["Tesla ammo",30,1,"em",{"supercapacitor":1,"plastic-bar":1,"electrolyte":10}],
  "mech-armor":["Mech armor",60,1,"asm",{"power-armor-mk2":1,"holmium-plate":200,"processing-unit":100,"superconductor":50,"supercapacitor":50}]
 },
 gleba:{
  "yumako-mash":["Yumako mash",1,2,"bio",{"yumako":1}],
  "jelly":["Jelly",1,4,"bio",{"jellynut":1}],
  "bioflux":["Bioflux",6,4,"bio",{"yumako-mash":15,"jelly":12}],
  "nutrients":["Nutrients from bioflux",2,40,"bio",{"bioflux":5}],
  "plastic-bar":["Bioplastic",2,3,"bio",{"bioflux":1,"yumako-mash":4}],
  "sulfur":["Biosulfur",2,2,"bio",{"spoilage":5,"bioflux":1}],
  "lubricant":["Biolubricant",3,20,"bio",{"jelly":60}],
  "rocket-fuel":["Rocket fuel from jelly",10,1,"bio",{"water":30,"jelly":30,"bioflux":2}],
  "carbon-fiber":["Carbon fiber",5,1,"bio",{"yumako-mash":10,"carbon":1}],
  "agricultural-science-pack":["Agricultural science pack",4,1,"bio",{"bioflux":1,"pentapod-egg":1}],
  "agricultural-tower":["Agricultural tower",10,1,"asm",{"steel-plate":10,"electronic-circuit":3,"spoilage":20,"landfill":1}],
  "biochamber":["Biochamber",20,1,"asm",{"nutrients":5,"pentapod-egg":1,"iron-plate":20,"electronic-circuit":5,"landfill":1}],
  "stack-inserter":["Stack inserter",0.5,1,"asm",{"bulk-inserter":1,"processing-unit":1,"carbon-fiber":2,"jelly":10}],
  "artificial-yumako-soil":["Artificial yumako soil",2,10,"asm",{"yumako-seed":2,"nutrients":50,"landfill":5}],
  "artificial-jellynut-soil":["Artificial jellynut soil",2,10,"asm",{"jellynut-seed":2,"nutrients":50,"landfill":5}],
  "overgrowth-yumako-soil":["Overgrowth yumako soil",10,1,"asm",{"artificial-yumako-soil":2,"yumako-seed":5,"biter-egg":10,"spoilage":50,"water":100}],
  "overgrowth-jellynut-soil":["Overgrowth jellynut soil",10,1,"asm",{"artificial-jellynut-soil":2,"jellynut-seed":5,"biter-egg":10,"spoilage":50,"water":100}],
  "carbon":["Carbon from spoilage",12,1,"bio",{"spoilage":6}]
 },
 aquilo:{
  "lithium":["Lithium",20,5,"chem",{"holmium-plate":1,"lithium-brine":50,"ammonia":50}],
  "lithium-plate":["Lithium plate",6.4,1,"furnace",{"lithium":1}],
  "ammonia":["Ammonia from ammoniacal solution",1,50,"chem",{"ammoniacal-solution":50}],
  "solid-fuel":["Solid fuel from ammonia",0.5,1,"chem",{"ammonia":15,"crude-oil":6}],
  "rocket-fuel":["Rocket fuel from ammonia",10,1,"chem",{"solid-fuel":10,"water":50,"ammonia":500}],
  "fluoroketone-hot":["Hot fluoroketone",10,50,"cryogenic",{"fluorine":50,"ammonia":50,"solid-fuel":1,"lithium":1}],
  "fluoroketone-cold":["Cold fluoroketone",5,10,"cryogenic",{"fluoroketone-hot":10}],
  "cryogenic-plant":["Cryogenic plant",10,1,"asm",{"refined-concrete":40,"superconductor":20,"processing-unit":20,"lithium-plate":20}],
  "cryogenic-science-pack":["Cryogenic science pack",20,1,"cryogenic",{"ice":3,"lithium-plate":1,"fluoroketone-cold":6}],
  "quantum-processor":["Quantum processor",30,1,"em",{"tungsten-carbide":1,"processing-unit":1,"superconductor":1,"carbon-fiber":1,"lithium-plate":2,"fluoroketone-cold":10}],
  "fusion-power-cell":["Fusion power cell",10,1,"cryogenic",{"lithium-plate":5,"holmium-plate":1,"ammonia":100}],
  "fusion-reactor":["Fusion reactor",60,1,"cryogenic",{"tungsten-plate":200,"superconductor":200,"quantum-processor":250}],
  "fusion-generator":["Fusion generator",30,1,"cryogenic",{"tungsten-plate":100,"superconductor":100,"quantum-processor":50}],
  "ice-platform":["Ice platform",30,1,"asm",{"ammonia":400,"ice":50}],
  "foundation":["Foundation",30,1,"asm",{"tungsten-plate":4,"lithium-plate":4,"carbon-fiber":4,"stone":20,"fluoroketone-cold":20}],
  "railgun":["Railgun",10,1,"cryogenic",{"tungsten-plate":10,"superconductor":10,"quantum-processor":20,"fluoroketone-cold":10}],
  "railgun-turret":["Railgun turret",10,1,"cryogenic",{"quantum-processor":100,"tungsten-plate":30,"superconductor":50,"carbon-fiber":20,"fluoroketone-cold":100}],
  "fusion-reactor-equipment":["Fusion reactor equipment",30,1,"asm",{"fission-reactor-equipment":1,"fusion-power-cell":10,"tungsten-plate":250,"carbon-fiber":100,"supercapacitor":25,"quantum-processor":250}]
 },
 orbit:{
  "iron-ore":["Metallic asteroid crushing",2,20,"crusher",{"metallic-asteroid-chunk":1}],
  "carbon":["Carbonic asteroid crushing",2,10,"crusher",{"carbonic-asteroid-chunk":1}],
  "ice":["Oxide asteroid crushing",2,5,"crusher",{"oxide-asteroid-chunk":1}],
  "water":["Ice melting",1,20,"chem",{"ice":1}],
  "thruster-fuel":["Thruster fuel",2,75,"chem",{"carbon":2,"water":10}],
  "thruster-oxidizer":["Thruster oxidizer",2,75,"chem",{"iron-ore":2,"water":10}],
  "space-science-pack":["Space science pack",15,5,"asm",{"iron-plate":2,"carbon":1,"ice":1}],
  "promethium-science-pack":["Promethium science pack",5,10,"cryogenic",{"promethium-asteroid-chunk":25,"quantum-processor":1,"biter-egg":10}]
 }
};
const worlds={
 Nauvis:{label:'Homeworld industry',brief:'Standard recipes · unlocked space hardware',quick:['space-platform-foundation','space-platform-starter-pack','cargo-bay','asteroid-collector','crusher','thruster','electronic-circuit','advanced-circuit','processing-unit','rocket-fuel']},
 Vulcanus:{label:'Volcanic industry',brief:'Foundry · 4× speed · +50% base productivity',quick:['metallurgic-science-pack','turbo-transport-belt','turbo-underground-belt','turbo-splitter','tungsten-carbide','tungsten-plate','molten-iron','molten-copper','foundry','big-mining-drill','carbon','electric-engine-unit']},
 Fulgora:{label:'Reclaimed industry',brief:'EM plant · 2× speed · +50% base productivity; scrap products are supplied inputs',quick:['electromagnetic-science-pack','electromagnetic-plant','holmium-solution','holmium-plate','superconductor','supercapacitor','electrolyte','lightning-collector','mech-armor']},
 Gleba:{label:'Biological industry',brief:'Biochamber · 2× speed · +50% base productivity; egg supply and nutrient fuel separate',quick:['agricultural-science-pack','bioflux','nutrients','yumako-mash','jelly','carbon-fiber','biochamber','agricultural-tower','stack-inserter','plastic-bar','rocket-fuel']},
 Aquilo:{label:'Cryogenic industry',brief:'Cryogenic plant · 2× speed; imported materials and gross coolant demand',quick:['cryogenic-science-pack','cryogenic-plant','lithium','lithium-plate','ammonia','fluoroketone-hot','fluoroketone-cold','quantum-processor','fusion-power-cell','fusion-reactor','fusion-generator','ice-platform']},
 Orbit:{label:'Orbital industry',brief:'Crushers · 1× speed; gross chunk demand, no recovered chunks credited',quick:['space-science-pack','iron-ore','carbon','ice','water','thruster-fuel','thruster-oxidizer','firearm-magazine','promethium-science-pack']}
};
const external=['lava','calcite','tungsten-ore','stone','coal','water','sulfuric-acid','lubricant','heavy-oil','light-oil','petroleum-gas','crude-oil','iron-ore','copper-ore'];
const fluids=['lava','molten-iron','molten-copper','water','electrolyte','holmium-solution','ammoniacal-solution','ammonia','lithium-brine','fluorine','fluoroketone-hot','fluoroketone-cold','thruster-fuel','thruster-oxidizer','heavy-oil','light-oil','petroleum-gas'];
const names={'metallic-asteroid-chunk':'Metallic asteroid chunk','carbonic-asteroid-chunk':'Carbonic asteroid chunk','oxide-asteroid-chunk':'Oxide asteroid chunk','promethium-asteroid-chunk':'Promethium asteroid chunk','holmium-ore':'Holmium ore','lithium-brine':'Lithium brine','ammoniacal-solution':'Ammoniacal solution','fluorine':'Fluorine','pentapod-egg':'Pentapod egg (supplied)','yumako':'Yumako fruit','jellynut':'Jellynut','biter-egg':'Biter egg (supplied)',spoilage:'Spoilage',lava:'Lava',calcite:'Calcite','tungsten-ore':'Tungsten ore'};
function model(base,context,planet){
 const world=worlds[planet]?planet:'Nauvis';
 const local=catalog[world.toLowerCase()]||{};
 let recipes={...base,...catalog.ground,...local};
 const bus=new Set(context.stopBus),raw=new Set(context.stopRaw);
 if(world==='Vulcanus'){
  recipes={...recipes,...variants,...local};
  for(const id of ['transport-belt','underground-belt','splitter','fast-transport-belt','fast-underground-belt','fast-splitter','express-transport-belt','express-underground-belt','express-splitter'])if(recipes[id])recipes[id]=[...recipes[id].slice(0,3),'foundry',recipes[id][4]];
  for(const id of [...external,'molten-iron','molten-copper','carbon','tungsten-carbide','tungsten-plate'])bus.add(id);
  for(const id of external)raw.add(id);
 }
 if(world==='Fulgora'){
  for(const id of ['electronic-circuit','advanced-circuit','processing-unit','copper-cable','battery','accumulator','speed-module','speed-module-2','speed-module-3','quality-module','quality-module-2','quality-module-3','productivity-module','productivity-module-2','productivity-module-3','efficiency-module','efficiency-module-2','efficiency-module-3'])if(recipes[id])recipes[id]=[...recipes[id].slice(0,3),'em',recipes[id][4]];
  for(const id of ['steel-plate','iron-plate','copper-plate','plastic-bar','battery','advanced-circuit','processing-unit','low-density-structure','solid-fuel','iron-gear-wheel','concrete','stone'])raw.add(id);
 }
 if(world==='Gleba'){for(const id of ['pentapod-egg','yumako','jellynut','spoilage']){bus.add(id);raw.add(id)}}
 if(world==='Aquilo'){for(const id of ['holmium-plate','superconductor','tungsten-carbide','tungsten-plate','carbon-fiber','processing-unit','steel-plate','iron-plate','copper-plate','stone','ice']){bus.add(id);raw.add(id)}}
 if(world==='Orbit'){
  recipes={...Object.fromEntries(['iron-plate','firearm-magazine','piercing-rounds-magazine'].filter(id=>base[id]).map(id=>[id,base[id]])),...local};
 }
 // Raw mode expands selected local processes, including asteroid ore and ice melting.
 for(const id of Object.keys(local))raw.delete(id);
 if(world==='Orbit')for(const id of ['iron-plate','iron-ore','carbon','ice','water'])bus.delete(id);
 return {recipes,contexts:{...context,stopBus:bus,stopRaw:raw,fluids:new Set([...context.fluids,...fluids]),names:{...context.names,...names}}};
}
if(typeof module==='object'&&module.exports)module.exports={model,variants,catalog,worlds};
root.FCCSpaceAge={model,variants,catalog,worlds};
})(typeof window==='undefined'?globalThis:window);
