'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {compare}=require('../assets/decision-options.js');
test('payroll comparison isolates the pending $14,000',()=>{
  const before=compare('cash',false),after=compare('cash',true);
  assert.equal(before.balance,-8000);
  assert.equal(after.balance,6000);
  assert.equal(after.balance-before.balance,14000);
  assert.match(after.signal,/if the pending invoice arrives/);
});
test('freight comparison makes schedule and cost tradeoff explicit',()=>{
  assert.deepEqual([compare('freight',false).difference,compare('freight',false).cost],[55,0]);
  assert.deepEqual([compare('freight',true).difference,compare('freight',true).cost],[-10,180]);
  assert.match(compare('freight',true).signal,/hasn’t confirmed/);
});
test('comparison only accepts known fictional selections',()=>{
  for (const unknown of ['invoice','constructor','__proto__',''])assert.equal(compare(unknown),null);
  for (const invalid of ['true',1,{},null])assert.equal(compare('cash',invalid),null);
});
