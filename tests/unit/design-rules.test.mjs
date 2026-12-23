import {test} from 'node:test';
import assert from 'node:assert/strict';
import {budget, cards, needs, checkPlan} from '../../js/design-rules.mjs';

test('all 64 equipment combinations match the two exhibition rooms',()=>{
  for (let mask=0;mask<64;mask++) {
    const [floor,explanation,table,sign,guide,seat] = Array.from({length:6},(_,i)=>Number(!!(mask&(1<<i))));
    const chosen=['floor','cards','table','sign','guide','seat'].filter((_,i)=>mask&(1<<i));
    for(const moved of [0,1]){
      const cost=floor+explanation+2*table+3*sign+2*guide+seat;
      const missing=[];
      if(!sign&&!(floor&&!moved))missing.push('route');
      if(!explanation&&!sign&&!guide)missing.push('info');
      if(!table)missing.push('reach');
      const block=Boolean(floor&&moved);
      const result=checkPlan(chosen,moved);
      assert.deepEqual({...result,missing:result.missing.map(need=>need.id)}, {cost,blocked:block,missing,ok:cost<=5&&!block&&!missing.length},`mask ${mask}, room ${moved+1}`);
    }
  }
});
test('exact budget, alternate route, and no extra charge for repeated input',()=>{
  assert.equal(budget,5);
  assert.deepEqual(needs.map(need=>need.id),['route','info','reach']);
  assert.equal(cards.length,6);
  assert.equal(checkPlan(['sign','table','table','unknown'],1).ok,true);
  assert.equal(checkPlan(['floor','cards','table'],0).ok,true);
  assert.equal(checkPlan(['floor','cards','table'],1).ok,false);
  assert.equal(checkPlan(['floor','guide','table'],0).ok,true);
  assert.equal(checkPlan(['floor','cards','table','seat'],0).ok,true);
});
