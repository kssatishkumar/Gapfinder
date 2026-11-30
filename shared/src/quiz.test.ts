import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTION_COUNT, QUESTIONS, cleanAnswers, summarize, answerLabel } from './quiz';
import { MIDDLE_QUESTIONS, HIGH_QUESTIONS } from './pathways';

test('the new reflection has two complete paths and unique schema ids', () => {
  assert.equal(QUESTION_COUNT, 12);
  assert.equal(MIDDLE_QUESTIONS.length, 12);
  assert.equal(HIGH_QUESTIONS.length, 12);
  assert.equal(new Set(QUESTIONS.map(q => q.id)).size, QUESTIONS.length);
});

test('unanswered areas count as gaps', () => {
  const s = summarize({});
  assert.equal(s.gapCount, 8);
  assert.equal(s.grade, null);
});

test('depth: "just joined in" is still a gap, "placed or won" is covered', () => {
  assert.equal(summarize({ depth: 'a1' }).statuses.depth, 'gap');
  assert.equal(summarize({ depth: 'a2' }).statuses.depth, 'partly');
  assert.equal(summarize({ depth: 'a3' }).statuses.depth, 'covered');
});

test('cleanAnswers drops unknown keys, bad option ids and trims text', () => {
  const out = cleanAnswers({ grade: '9', rigor: 'a9', hacker: 'x', depth: 'a2', depth_text: '  soccer and much much more text than forty chars  ', rigor_text: 'nope' });
  assert.deepEqual(Object.keys(out).sort(), ['depth', 'depth_text', 'grade']);
  assert.equal(out.depth_text.length, 40);
  assert.equal(summarize(out).grade, 9);
});

test('answerLabel includes the free text', () => {
  assert.equal(answerLabel('depth', { depth: 'a3', depth_text: 'chess' }), 'Placed or won (chess)');
  assert.equal(answerLabel('lead', {}), 'Skipped');
});
