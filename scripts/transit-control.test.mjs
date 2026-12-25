import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterOrigins} from '../site/transit-control.mjs';
test('origin search includes every interchange code and combines terms literally',()=>{
  const stops=[{name:'North Hill',codes:['A2','BX8']},{name:'North',codes:['A1']}];
  assert.deepEqual(filterOrigins(stops,' north  BX8 '),[stops[0]]);
  assert.deepEqual(filterOrigins(stops,'^.*'),[]);
  assert.deepEqual(filterOrigins(stops,''),stops);
});
