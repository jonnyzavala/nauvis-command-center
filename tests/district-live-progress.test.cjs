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
