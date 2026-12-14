'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {interpretSample}=require('../packet-demo/samples');
test('interprets three synthetic sources and distinguishes missing evidence from variance',()=>{
  const freight=interpretSample('freight'), invoice=interpretSample('invoice'), milestone=interpretSample('milestone');
  assert.equal(freight.fictional,true);
  assert.equal(freight.totalCents,97500);
  assert.equal(freight.state,'ready_for_review');
  assert.deepEqual(invoice.checks.map(c=>c.documented),[false,true]);
  assert.equal(invoice.state,'blocked');
  assert.equal(milestone.totalCents,70000);
  assert.equal(milestone.expectedCents,67500);
  assert.deepEqual(milestone.checks.map(c=>c.documented),[true,false]);
  assert.equal(milestone.state,'blocked');
});
test('only predefined fixture IDs are supported, with no upload/document input',()=>{
  for(const input of [undefined,{},['freight'],'missing','customer.pdf'])assert.equal(interpretSample(input),null);
});
