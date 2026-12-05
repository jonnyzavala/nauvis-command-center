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
