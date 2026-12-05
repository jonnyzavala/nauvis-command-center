'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {normalize,progress,busWidth,fromResult}=require('../district-plans.js');
const {machineTarget,analyzeRecipeRatios}=require('../recipe-ratios.js');
const {model}=require('../space-age-recipes.js');
const effects=require('../production-effects.js');
const plan=require('../fcc-vulcanus-plan.json');
test('Vulcanus package preserves baseline and actual confirmed progress',()=>{
 const p=normalize(plan);assert.equal(busWidth(p.bus),36);
 assert.equal(p.bus.beltBanks.flatMap(b=>b.lanes).length,12);
 assert.equal(p.bus.pipeBanks.flatMap(b=>b.lanes).length,5);
 assert.equal(p.bus.beltBanks[2].lanes[0],'Carbon');
 const r=p.districts.flatMap(d=>d.rows);
 assert.equal(r.find(x=>x.product==='Molten iron').target,2);
 assert.equal(r.find(x=>x.product==='Tungsten carbide').built,8);
 assert.equal(r.find(x=>x.product==='Electric engines').target,12);
 assert.throws(()=>normalize({...p,districts:[{name:'Bad',rows:[{product:'x',machine:'y',target:1,built:2,destination:'BUS'}]}]}));
});
test('machine-first calculation uses the same effects and preserves exact counts',()=>{
 const R={a:['A',10,1,'asm',{ore:2}]};
 const context={stopBus:new Set(),stopRaw:new Set(),fluids:new Set(),names:{}};
 const q={id:'a',rate:0,machine:1.25,source:'direct',belt:2700,machineCount:12};
 assert.equal(machineTarget(R,q,12),90);
 const a=analyzeRecipeRatios(R,q,context);assert.equal(a.entries[0].count,12);assert.equal(a.external[0].needed,180);
 assert.equal(machineTarget(R,{...q,moduleType:'speed1',moduleCount:4},12),162);
 assert.throws(()=>machineTarget(R,q,1.5));
 assert.equal(fromResult(a).districts[0].rows[0].target,12);
});
test('Vulcanus foundries use base speed 4 and inherent productivity',()=>{
 const {recipes,contexts}=model({},{stopBus:new Set(),stopRaw:new Set(),fluids:new Set(),names:{}},'Vulcanus');
 const q={id:'tungsten-plate',rate:0,machine:1.25,source:'direct',belt:2700,machineCount:12};
 const a=analyzeRecipeRatios(recipes,q,contexts);assert.equal(a.rate,432);assert.equal(a.entries[0].count,12);
 assert.equal(a.external.find(x=>x.key==='tungsten-ore').needed,1152);
 assert.equal(effects.recipeRates('big-mining-drill',recipes['big-mining-drill'],{},1).output,12);
 assert.equal(effects.recipeRates('metallurgic-science-pack',recipes['metallurgic-science-pack'],{},1).output,36);
});
