'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {convert,transfer,formatSI,accumulatorBank,EQUIPMENT,unitScale}=require('../power-console.js');
test('SI prefixes and capitalization stay dimensionally correct',()=>{
 assert.equal(convert(1,'MW','kW'),1000);assert.equal(convert(1,'GW','MW'),1000);assert.equal(convert(1,'GJ','MJ'),1000);
 assert.equal(convert(1,'MW','mW'),1e9);assert.throws(()=>convert(1,'MW','MJ'));assert.throws(()=>convert(-1,'W','kW'));
 assert.equal(formatSI(116400000,'W'),'116.4 MW');assert.equal(formatSI(6984000000,'J'),'6.984 GJ');
});
test('energy is power multiplied by elapsed seconds',()=>{
 assert.equal(transfer(1e6,60),60e6);assert.equal(transfer(20*5820000,60),6984000000);
 assert.equal(transfer(0,60),0);assert.throws(()=>transfer(1,-1));
});
test('accumulator storage and power limits are separate',()=>{
 let b=accumulatorBank({count:20,loadW:1e6,seconds:100});assert.equal(b.storedJ,100e6);assert.equal(b.maxW,6e6);assert.equal(b.runtime,100);assert.equal(b.required,20);
 b=accumulatorBank({count:1,loadW:1e6,seconds:1});assert.equal(b.canSupply,false);assert.equal(b.runtime,0);assert.equal(b.required,4);
 b=accumulatorBank({count:20,charge:50,loadW:1e6,seconds:100});assert.equal(b.runtime,50);
 assert.equal(accumulatorBank({count:1,loadW:0,seconds:10}).runtime,Infinity);
 assert.throws(()=>accumulatorBank({count:1.5,loadW:0,seconds:1}));
});
test('equipment values are normalized watts; solar values are peak power',()=>{
 assert.equal(EQUIPMENT.find(e=>e.name==='Solar panel · Vulcanus').watts,240000);
 assert.equal(EQUIPMENT.find(e=>e.id==='steam-turbine').watts,5820000);
 assert.equal(EQUIPMENT.find(e=>e.id==='foundry').watts,2500000);
});

test('unit magnitude comparison uses true logarithmic decade increments',()=>{
 const rows=unitScale();assert.deepEqual(rows.map(r=>r.steps),[0,3,6,9,12,15]);
 rows.slice(1).forEach((r,i)=>assert.equal(r.f/rows[i].f,1000));
});
test('charge scenario changes runtime, not fully charged bank sizing',()=>{
 const base={count:20,loadW:1e6,seconds:100};
 for(const charge of [0,25,50,75,100]){const b=accumulatorBank({...base,charge});assert.equal(b.runtime,charge);assert.equal(b.required,20);assert.equal(b.maxW,6e6);}
});

const {gridCheck,PLANETS}=require('../power-console.js');
test('guided grid uses total day/night cycle and planet-specific solar',()=>{
 const n=gridCheck({planet:'Nauvis',demand:1,solar:24,accumulators:21});
 assert.equal(n.cycle,420);assert.equal(n.dark,42);assert.equal(n.required,21);assert.equal(n.missing,0);assert.ok(n.unserved<1e-7);assert.ok(n.nextSunset>99.9);
 const v=gridCheck({planet:'Vulcanus',demand:1,solar:6,accumulators:5});
 assert.equal(v.cycle,90);assert.equal(v.required,5);assert.equal(v.missing,0);assert.ok(v.chargeAtSunrise<100);assert.ok(v.minimum<=v.chargeAtSunrise);assert.ok(v.nextSunset>99.9);
});
test('grid differentiates average generation shortage, charge capacity, and peak rate',()=>{
 const shortage=gridCheck({planet:'Nauvis',demand:1,solar:10,accumulators:100});
 assert.equal(shortage.enoughGeneration,false);assert.equal(shortage.required,null);assert.ok(shortage.addSolar>0);
 const storage=gridCheck({planet:'Vulcanus',demand:1,solar:6,accumulators:1});
 assert.equal(storage.missing,4);assert.ok(storage.unserved>0);
 const spike=gridCheck({planet:'Vulcanus',demand:1,peak:3,solar:6,accumulators:5});
 assert.equal(spike.required,10);assert.equal(spike.missing,5);assert.ok(spike.peakGap>0);
 const steady=gridCheck({planet:'Nauvis',demand:4,turbines:1});
 assert.equal(steady.required,0);assert.equal(steady.chargeAtSunrise,null);
 assert.equal(gridCheck({planet:'Fulgora',demand:1}).lightning,true);
});
test('actual steady capacity override accounts for limited steam',()=>{
 const b=gridCheck({planet:'Vulcanus',demand:10,turbines:20,steadyOverride:7});
 assert.equal(b.steady,7);assert.equal(b.enoughGeneration,false);
 assert.throws(()=>gridCheck({planet:'Nauvis',demand:1,accumulators:1.5}));
});
