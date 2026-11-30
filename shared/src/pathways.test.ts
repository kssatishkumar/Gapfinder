import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv-draft-04';
import { MIDDLE_QUESTIONS, HIGH_QUESTIONS, PATHWAY_EXAMPLES, questionsFor, isPathwayComplete, keepPathwayAnswers, findPathwayInsights } from './pathways';
import { findInsights } from './patterns';
import { cleanAnswers, summarize, QUESTION_COUNT } from './quiz';
import { sessionPutSchema } from './schemas';
import { sessionsCsv, overviewCsv } from './csv';

test('grade selects a separate question set at the 8/9 boundary', () => {
  assert.equal(questionsFor({grade:'8'}), MIDDLE_QUESTIONS);
  assert.equal(questionsFor({grade:'9'}), HIGH_QUESTIONS);
  assert.deepEqual(questionsFor({}), [MIDDLE_QUESTIONS[0]]);
  assert.deepEqual(MIDDLE_QUESTIONS.filter(q=>HIGH_QUESTIONS.some(h=>h.id===q.id)).map(q=>q.id), ['grade']);
  assert.ok(!MIDDLE_QUESTIONS.some(q=>q.title.includes('college')));
});
test('changing grades removes answers from the other path, including its optional text', () => {
  const A={...PATHWAY_EXAMPLES[0].answers,grade:'9',h_goal:'career'};
  const kept=keepPathwayAnswers(A);
  assert.deepEqual(kept,{grade:'9',h_goal:'career'});
  assert.equal(isPathwayComplete(kept),false);
  assert.deepEqual(findInsights(kept),[]);
});
test('examples produce specific goal-dependent findings and valid autosave bodies', () => {
  const expected=[['access'],['practice'],['exposure','guidance'],['collegeFit']];
  const validate=new Ajv().compile(sessionPutSchema);
  PATHWAY_EXAMPLES.forEach((p,i)=>{
    assert.equal(isPathwayComplete(p.answers),true);
    assert.deepEqual(cleanAnswers(p.answers),p.answers);
    assert.deepEqual(findInsights(p.answers).map(x=>x.id),expected[i]);
    assert.ok(validate({id:'11111111-2222-4333-8444-555555555555',clientId:'22222222-2222-4333-8444-555555555555',name:'Sample',answers:p.answers,pos:QUESTION_COUNT,completed:true}));
    for(const gap of findPathwayInsights(p.answers)) {
      assert.ok(gap.evidence.length>=3);
      assert.ok(gap.evidence.some(e=>e.question===questionsFor(p.answers).find(q=>q.id.endsWith('_goal'))?.title));
    }
  });
});
test('growth advice requires an improvement goal, not just a repetitive hobby', () => {
  const A=PATHWAY_EXAMPLES[1].answers;
  assert.match(findInsights(A)[0].title,/basketball/);
  assert.match(findInsights(A)[0].step,/coach|PE teacher/);
  assert.ok(!findInsights({...A,m_goal:'career'}).some(i=>i.id==='practice'));
  assert.ok(!findInsights({...A,m_progress:'growing'}).some(i=>i.id==='practice'));
});
test('access suggestions distinguish cost, travel and information barriers', () => {
  const A=PATHWAY_EXAMPLES[0].answers;
  assert.match(findInsights(A)[0].step,/school or from home/);
  assert.match(findInsights({...A,m_barrier:'cost'})[0].step,/free/);
  assert.match(findInsights({...A,m_barrier:'where'})[0].step,/how to join/);
  assert.ok(!findInsights({...A,m_barrier:'none'}).some(i=>i.id==='access'));
});
test('school and overloaded weeks receive scheduling help; no false claim of overload with spare time', () => {
  const A={...PATHWAY_EXAMPLES[0].answers,m_goal:'school',m_school:'behind',m_barrier:'time',m_school_text:'math'};
  assert.deepEqual(findInsights(A).map(i=>i.id),['workload']);
  assert.match(findInsights(A)[0].step,/math/);
  const room=findInsights({...A,m_school:'room'})[0];
  assert.ok(!room.observation.includes('stretched'));
  assert.match(room.step,/review session/);
});
test('career and college insights respond to exposure and concrete preparation', () => {
  const career=PATHWAY_EXAMPLES[2].answers;
  assert.ok(!findInsights({...career,h_exposure:'handsOn'}).some(i=>i.id==='exposure'));
  const college=PATHWAY_EXAMPLES[3].answers;
  assert.match(findInsights(college)[0].observation,/animation/);
  assert.deepEqual(findInsights({...college,h_next:'fit'}),[]);
});
test('missing or invalid answers produce no manufactured gaps, and a legitimate no-gap result exists', () => {
  assert.deepEqual(findInsights({grade:'7',m_goal:'improve'}),[]);
  const A={...PATHWAY_EXAMPLES[1].answers,m_progress:'growing'};
  assert.deepEqual(findInsights(A),[]);
  assert.equal(summarize(A).coveredCount,0);
  assert.equal(isPathwayComplete({...A,m_goal:'bogus'}),false);
});
test('exports identify each school path without mixing historical scores', () => {
  const t=Date.now();
  const rows=PATHWAY_EXAMPLES.map((p,i)=>({id:String(i),clientId:'c',name:'Sample',answers:p.answers,pos:QUESTION_COUNT,createdAt:t,updatedAt:t,completedAt:t}));
  const csv=sessionsCsv(rows);
  assert.match(csv,/middle school · Pathways v1/);
  assert.match(csv,/high school · Pathways v1/);
  const overview=overviewCsv(rows,[]);
  assert.match(overview,/middle: An opportunity that fits your life,2,1/);
  assert.match(overview,/high: Turn college interest into a plan,2,1/);
});
