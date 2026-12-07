'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {progress,completion}=require('../district-plans.js');
test('partial progress contributes continuously, with equal objective weight',()=>{
 const rows=[{target:10,built:5},{target:100,built:0}];
 assert.equal(completion(progress(rows)),25);
 rows[1].built=50;assert.equal(completion(progress(rows)),50);
 rows[0].built=10;assert.equal(completion(progress(rows)),75);
 assert.equal(progress(rows).done,1);
 rows[1].built=100;assert.equal(completion(progress(rows)),100);
 assert.equal(completion(progress([])),0);
});

test('logical flow links match Vulcanus district suppliers and support custom destinations',()=>{
 const {districtConnections,districtLayers}=require('../district-plans.js');
 const p=require('../fcc-vulcanus-plan.json'),links=districtConnections(p);
 assert.ok(links.some(l=>p.districts[l.from].name==='Petrochemicals'&&p.districts[l.to].name==='Solid bus'));
 assert.ok(links.some(l=>p.districts[l.from].name==='Tungsten & heavy industry'&&p.districts[l.to].name==='Science & spaceport'));
 assert.equal(districtLayers(p).flat().length,p.districts.length);
 const custom={planet:'Gleba',districts:[{name:'Fruit orchard',rows:[{product:'Fruit',destination:'LOCAL · Jelly plant'}]},{name:'Jelly plant',rows:[]}]};
 assert.deepEqual(districtConnections(custom),[{from:0,to:1,resources:['Fruit']}]);
});

test('project goal is a derived final milestone with all districts connected to it',()=>{
 const {districtGoalGraph,progress}=require('../district-plans.js');
 const p=require('../fcc-vulcanus-plan.json'),g=districtGoalGraph(p);
 assert.equal(g.goal,p.districts.length);assert.deepEqual(g.layers.at(-1),[g.goal]);
 const terminals=g.links.filter(l=>l.milestone).map(l=>p.districts[l.from].name).sort();assert.deepEqual(terminals,['Science & spaceport','Transport mall']);
 const reaches=i=>{const todo=[i],seen=new Set();while(todo.length){const n=todo.pop();if(n===g.goal)return true;if(seen.has(n))continue;seen.add(n);todo.push(...g.links.filter(l=>l.from===n).map(l=>l.to))}return false};
 assert.ok(p.districts.every((_,i)=>reaches(i)));
 assert.equal(progress(p.districts.flatMap(d=>d.rows)).total,81);
});
test('cyclic imported plans still have a reachable final milestone',()=>{
 const {districtGoalGraph}=require('../district-plans.js');
 const p={planet:'Gleba',districts:[{name:'Orchard',rows:[{product:'Fruit',destination:'Jelly plant'}]},{name:'Jelly plant',rows:[{product:'Jelly',destination:'Orchard'}]},{name:'Spaceport',rows:[]}]};
 const g=districtGoalGraph(p);assert.ok(g.links.some(l=>l.milestone&&l.from===2));assert.ok(g.links.some(l=>l.milestone&&l.from<2));
});

test('Fulgora objective instructions preserve progress and survive round trips',()=>{
 const {normalize}=require('../district-plans.js');
 const p={format:'fcc-district-plan',version:1,id:'fulgora-industrial-master-v1',name:'Fulgora',planet:'Fulgora',districts:[{name:'Scrap extraction',rows:[{product:'Scrap delivery',machine:'Blue transport belt',target:2,built:1,destination:'Primary recycling'}]}]};
 const q=normalize(p),r=q.districts[0].rows[0];assert.equal(r.product,'Full blue scrap belts');assert.equal(r.built,1);assert.equal(r.target,2);assert.match(r.instructions,/45 items\/s each/);assert.deepEqual(normalize(q),q);
 p.districts[0].rows[0].instructions='My own note';assert.equal(normalize(p).districts[0].rows[0].instructions,'My own note');
});
test('imported DAG layers are dependency-driven rather than paired by checklist order',()=>{
 const {districtLayers,districtConnections}=require('../district-plans.js');
 const p={planet:'Fulgora',districts:[{name:'Science',rows:[]},{name:'Extraction',rows:[{product:'Scrap',destination:'Recycling'}]},{name:'Recycling',rows:[{product:'Ore',destination:'Science'}]},{name:'Power',rows:[{product:'Electricity',destination:'Extraction'}]}]};
 assert.deepEqual(districtLayers(p),[[3],[1],[2],[0]]);
 const stage=new Map(districtLayers(p).flatMap((xs,i)=>xs.map(x=>[x,i])));assert.ok(districtConnections(p).every(e=>stage.get(e.from)<stage.get(e.to)));
});
