'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {model,worlds,catalog}=require('../space-age-recipes.js');
const {analyzeRecipeRatios}=require('../recipe-ratios.js');
const {recipeRates,forRecipe}=require('../production-effects.js');
const {recommendation}=require('../production-presets.js');
const base={'iron-plate':['Iron plate',3.2,1,'furnace',{'iron-ore':1}]};
const ctx={stopBus:new Set(['iron-plate','iron-ore','water']),stopRaw:new Set(['iron-ore','water']),fluids:new Set(['water']),names:{}};
const cfg={machine:1.25,belt:2700,source:'raw',rate:30};
const check=(world,id)=>{const {recipes,contexts}=model(base,ctx,world);return analyzeRecipeRatios(recipes,{...cfg,id},contexts)};
test('six environments use proper world-local science production and normal-quality machine effects',()=>{
 assert.deepEqual(Object.keys(worlds),['Nauvis','Vulcanus','Fulgora','Gleba','Aquilo','Orbit']);
 for(const [world,id,rate,kind] of [['Vulcanus','metallurgic-science-pack',36,'foundry'],['Fulgora','electromagnetic-science-pack',18,'em'],['Gleba','agricultural-science-pack',45,'bio'],['Aquilo','cryogenic-science-pack',6,'cryogenic'],['Orbit','space-science-pack',25,'asm'],['Orbit','promethium-science-pack',240,'cryogenic']]){
  const result=check(world,id),r=result.entries.find(e=>e.key===id);
  assert.equal(r.kind,kind);assert.equal(r.perMachine,rate);assert.equal(r.count,Math.ceil(30/rate));
 }
 assert.equal(forRecipe('superconductor','em',{}).moduleSlots,5);
 assert.equal(forRecipe('cryogenic-science-pack','cryogenic',{}).moduleSlots,8);
 assert.equal(forRecipe('space-science-pack','crusher',{}).moduleSlots,2);
});
test('white science uses asteroid crushing, no circular or probabilistic chunk credit',()=>{
 const a=check('Orbit','space-science-pack');
 assert.deepEqual(a.entries.filter(e=>e.kind==='crusher').map(e=>e.key).sort(),['carbon','ice','iron-ore']);
 assert.equal(a.external.find(e=>e.key==='metallic-asteroid-chunk').needed,.6);
 assert.equal(a.external.find(e=>e.key==='oxide-asteroid-chunk').needed,1.2);
 assert.equal(a.external.find(e=>e.key==='carbonic-asteroid-chunk').needed,.6);
});
test('Gleba egg supply is external, Aquilo gross coolant is modeled as fluid',()=>{
 const a=check('Gleba','agricultural-science-pack');
 assert.equal(a.external.find(e=>e.key==='pentapod-egg').needed,20);
 const b=check('Aquilo','cryogenic-science-pack');
 assert.equal(b.entries.find(e=>e.key==='cryogenic-science-pack').ingredients.find(e=>e.id==='fluoroketone-cold').needed,180);
 assert.equal(b.entries.find(e=>e.key==='cryogenic-science-pack').ingredients.find(e=>e.id==='fluoroketone-cold').fluid,true);
});
test('all added primary-product recipes calculate in each available model and all three input modes',()=>{
 for(const world of Object.keys(worlds)){
  const {recipes,contexts}=model(base,ctx,world);
  for(const id of Object.keys(recipes))for(const source of ['bus','raw','direct']){
   const r=analyzeRecipeRatios(recipes,{...cfg,id,source},contexts);
   assert.ok(r.roundedTotal>0&&Number.isFinite(r.rate));
  }
 }
 assert.ok(Object.values(catalog).reduce((n,w)=>n+Object.keys(w).length,0)>=70);
});
test('special recipe yields and presets retain correct machine productivity',()=>{
 const r=model(base,ctx,'Fulgora').recipes;
 assert.equal(recipeRates('superconductor',r.superconductor,{},1).output,72);
 assert.equal(recommendation('electromagnetic-science-pack',r).balanced,30);
 assert.equal(recommendation('electromagnetic-science-pack',r).perMachine,18);
});

test('Space Age arrays freeze exact analysis and build independently of legacy inventory',()=>{
 const {buildProject,prepareBuildBatch}=require('../projects.js');
 const effects=require('../production-effects.js');
 for(const [world,id] of [['Vulcanus','metallurgic-science-pack'],['Orbit','space-science-pack'],['Fulgora','electromagnetic-science-pack']]){
  const a=check(world,id),p=buildProject('New '+world,a,'p-'+world,'now',null,null,world);
  assert.equal(p.planet,world);assert.deepEqual(p.standaloneAnalysis,a);
  const rows=[],smelt={};const result=prepareBuildBatch(p,p.tasks.map(t=>({recipe:t.recipe,delta:t.planned})),rows,smelt,[p],effects);
  assert.ok(result.project.tasks.every(t=>t.built===t.planned));assert.deepEqual(result.rows,[]);assert.deepEqual(result.smelt,{});assert.doesNotThrow(()=>effects.smeltOwnership({},[result.project]));
  const reverse=prepareBuildBatch(result.project,result.project.tasks.map(t=>({recipe:t.recipe,delta:-t.planned})),rows,smelt,[result.project],effects);assert.ok(reverse.project.tasks.every(t=>t.built===0));
 }
});
