'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {nuclear,enrichment,profile,BASE,referenceGraph,nuclearGraph,kovarexGraph}=require('../common-ratios.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('adjacent nuclear reactor heat output and integer turbine sizing',()=>{
 for(const [count,mw,exchangers,turbines] of [[1,40,4,7],[2,160,16,28],[4,480,48,83],[6,800,80,138],[8,1120,112,193],[10,1440,144,248],[12,1760,176,303]]){
  const r=nuclear(count);assert.equal(r.mw,mw);assert.equal(r.exchangers,exchangers);assert.equal(r.turbines,turbines);
  near(r.steam,mw/.097);near(r.water,mw/.97);assert.equal(r.pumps,Math.ceil(r.water/1200));
  near(r.fuelHour,count*18);near(r.u235,count*.03);near(r.u238,count*.57);near(r.iron,count*.3);
 }
 assert.throws(()=>nuclear(3));
});
test('probabilistic uranium bootstrap estimate and reserved stock',()=>{
 const r=enrichment(8,0);near(r.rate,.28);near(r.hours,40/.28/60);assert.equal(r.ore,400);
 assert.equal(enrichment(8,40).hours,0);near(enrichment(8,20).hours,r.hours/2);
 assert.throws(()=>enrichment(0));assert.throws(()=>enrichment(8,41));
});
test('normal quality beacons use diminishing returns and preserve module effects',()=>{
 const p=profile({kind:'speed',tier:1,count:4,beacons:1,beaconTier:1});
 near(p.beaconSpeed,60);near(p.speed,3);assert.equal(p.config.machine,1.25);assert.equal(p.config.belt,2700);
 const q=profile({kind:'productivity',tier:2,count:4,beacons:4,beaconTier:2});
 near(q.beaconSpeed,180);near(q.speed,3);near(q.productivity,.24);assert.equal(q.config.moduleType,'productivity2');
 assert.equal(profile({beacons:12,beaconTier:3}).supported,false);
 assert.equal(profile({count:0,beacons:0}).config.moduleType,'none');
 assert.throws(()=>profile({count:5}));
});
test('common reference cards explicitly distinguish machine and ingredient ratios',()=>{
 assert.ok(BASE.find(r=>r[0]==='Green circuits'&&r[1]==='3 : 2'));
 assert.ok(BASE.find(r=>r[0]==='Blue circuits'&&r[3].includes('not a machine ratio')));
 assert.ok(BASE.find(r=>r[0]==='Advanced oil'&&r[1]==='20 : 5 : 17'));
});

test('every common ratio has a valid directed graph with unambiguous nodes',()=>{
 for(const [name] of BASE){
  const g=referenceGraph(name),ids=new Set(g.nodes.map(n=>n.id));
  assert.equal(ids.size,g.nodes.length);
  assert.ok(g.edges.length&&g.nodes.every(n=>n.c>=0&&n.c<g.cols&&n.r>=0&&n.r<g.rows));
  assert.ok(g.edges.every(e=>ids.has(e.from)&&ids.has(e.to)));
 }
 const g=referenceGraph('Blue circuits');
 assert.ok(g.kind.includes('not machine counts'));
 assert.equal(g.nodes.find(n=>n.id==='g').value,20);
 assert.ok(g.edges.find(e=>e.from==='a').fluid);
 assert.equal(referenceGraph('Advanced oil').nodes.find(n=>n.id==='p').value,'23,400');
});
test('nuclear graph updates equipment counts and shows steam and water connections',()=>{
 const g=nuclearGraph(nuclear(4));
 assert.equal(g.nodes.find(n=>n.id==='r').value,4);
 assert.equal(g.nodes.find(n=>n.id==='e').value,48);
 assert.equal(g.nodes.find(n=>n.id==='t').value,83);
 assert.deepEqual(g.edges.filter(e=>e.fluid).map(e=>e.from+'-'+e.to),['w-e','e-t']);
 const k=kovarexGraph();
 assert.ok(k.edges.find(e=>e.from==='c'&&e.to==='u'));
 assert.equal(k.nodes.find(n=>n.id==='o').value,'+1');
});