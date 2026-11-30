import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOLLOWUP_CASES, evaluateFollowup } from './followups';
test('each sample needs all of its corroborating answers',()=>{
  for(const example of FOLLOWUP_CASES){
    assert.equal(evaluateFollowup(example,example.sample).supported,true);
    for(let i=0;i<example.sample.length;i++){
      const changed=[...example.sample];changed[i]=1;
      assert.equal(evaluateFollowup(example,changed).supported,false,example.id+':'+i);
    }
  }
});
test('incomplete and invalid responses never produce a diagnosis',()=>{
  for(const example of FOLLOWUP_CASES){
    for(const answers of [[],[0],[0,0],[0,0,99],[0,0,-1]]) {
      assert.equal(evaluateFollowup(example,answers).supported,false);
      assert.equal(evaluateFollowup(example,answers).finding,null);
    }
  }
});
