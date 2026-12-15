import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, RESOURCES } from './gapfinderData';
import { FLAT, evaluate, improveTips, isComplete, pick, edgesFor, type Answers } from './gapfinderScore';

/** Answers every question with the same option index (clamped), except multi questions. */
function answerAll(index: number, multi: number[] = [0]): Answers {
  const a: Answers = {};
  for (const item of FLAT) a[item.key] = item.q.multi ? multi : Math.min(index, item.q.options.length - 1);
  return a;
}

test('content: 8 areas of 3 questions, each with resources', () => {
  assert.equal(AREAS.length, 8);
  assert.equal(FLAT.length, 24);
  for (const area of AREAS) {
    assert.equal(area.questions.length, 3, area.id);
    assert.ok(RESOURCES[area.id]?.length, `resources for ${area.id}`);
  }
  assert.equal(new Set(FLAT.map(f => f.key)).size, FLAT.length, 'answer keys are unique');
});

test('all best answers: every area strong, nothing to improve', () => {
  const cards = evaluate(answerAll(0));
  assert.deepEqual(cards.map(c => c.level), AREAS.map(() => 'strong'));
  assert.deepEqual(improveTips(cards), []);
});

test('levels follow the average of counted answers', () => {
  const a = answerAll(0);
  // classes: grade-level math (1), mostly lower than C (0), none (0) → avg 1/3 → missing
  a.classes0 = 1; a.classes1 = 3; a.classes2 = 2;
  // activities: none right now (0), 2-4 hours (1), 2+ years (2) → avg 1 → partly
  a.activities0 = [6]; a.activities1 = 1;
  const byId = Object.fromEntries(evaluate(a).map(c => [c.area.id, c]));
  assert.equal(byId.classes.level, 'missing');
  assert.equal(byId.activities.level, 'partly');
  assert.equal(byId.lead.level, 'strong');
});

test('"not counted" answers are left out of the average', () => {
  const a = answerAll(0);
  // lead: no role yet (0), volunteers monthly (2), prefer not to say (null) → avg 1 → partly
  a.lead0 = 2; a.lead2 = 3;
  const lead = evaluate(a).find(c => c.area.id === 'lead')!;
  assert.equal(lead.level, 'partly');
  assert.equal(lead.weak.length, 1);
});

test('improve tips put the weakest question of each missing area first', () => {
  const a = answerAll(0);
  a.study0 = 3; a.study1 = 3; a.study2 = 2;     // missing
  a.plans0 = 1; a.plans1 = 1;                   // partly (avg 4/3 → partly)
  const tips = improveTips(evaluate(a));
  assert.equal(tips[0], AREAS.find(x => x.id === 'study')!.questions[0].tip);
  assert.equal(tips[1], AREAS.find(x => x.id === 'plans')!.questions[0].tip);
});

test('multi questions: "None right now" clears the other choices and vice versa', () => {
  const q = AREAS.find(x => x.id === 'activities')!.questions[0];
  const none = q.options.length - 1;
  assert.deepEqual(pick(q, [0, 2], none), [none]);
  assert.deepEqual(pick(q, [none], 1), [1]);
  assert.deepEqual(pick(q, [1, 2], 1), [2]);
  assert.deepEqual(pick(q, [none], none), []);
});

test('isComplete needs every question, and an empty multi answer does not count', () => {
  const a = answerAll(0);
  assert.ok(isComplete(a));
  a.activities0 = [];
  assert.ok(!isComplete(a));
});

test('every card gets a wire, and missing areas wire to both panels', () => {
  const a = answerAll(0);
  a.study0 = 3; a.study1 = 3; a.study2 = 2;
  const edges = edgesFor(evaluate(a));
  assert.ok(edges.some(e => e[0] === 's-study' && e[1] === 'missing'));
  assert.ok(edges.some(e => e[0] === 's-study' && e[1] === 'improve'));
  assert.equal(edges.filter(e => e[0].startsWith('a-')).length, AREAS.length);
});
