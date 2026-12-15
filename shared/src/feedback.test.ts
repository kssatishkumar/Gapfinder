import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import Ajv from 'ajv-draft-04';
import { AREAS } from './gapfinderData';
import { evaluate, FLAT, type Answers } from './gapfinderScore';
import { buildFeedback, feedbackPostSchema, FEEDBACK_QUESTIONS, FEEDBACK_TEXT_MAX, type FeedbackAnswers } from './feedback';

const validate = new Ajv({ allErrors: true }).compile(feedbackPostSchema);

// A finished quiz: the first option of every question (for multi questions, the first option).
const answers: Answers = Object.fromEntries(FLAT.map(({ key, q }) => [key, q.multi ? [0] : 0]));
const cards = evaluate(answers);
const blank: FeedbackAnswers = {
  helpfulness: 4, questionsClear: null, confusingAreas: [], resultsAccurate: null,
  mostUseful: null, willTryStep: null, length: null, improve: '',
};
const ids = { submissionId: randomUUID(), sessionId: randomUUID() };

test('a full answer and a minimal answer both pass the schema', () => {
  const full = buildFeedback({
    helpfulness: 5, questionsClear: 'most', confusingAreas: ['money', 'study'], resultsAccurate: 'mostly',
    mostUseful: 'card_steps', willTryStep: 'this_week', length: 'about_right', improve: '  Shorter money questions  ',
  }, cards, ids);
  assert.ok(validate(full), JSON.stringify(validate.errors));
  assert.equal(full.improve, 'Shorter money questions');
  assert.deepEqual(Object.keys(full.results), AREAS.map(a => a.id));
  assert.ok(validate(buildFeedback(blank, cards, { ...ids, sessionId: null })), JSON.stringify(validate.errors));
});

test('"None" clears the confusing areas, and long text is cut to the limit', () => {
  const f = buildFeedback({ ...blank, confusingAreas: ['money', 'none'], improve: 'x'.repeat(FEEDBACK_TEXT_MAX + 50) }, cards, ids);
  assert.deepEqual(f.confusingAreas, []);
  assert.equal(f.improve.length, FEEDBACK_TEXT_MAX);
  assert.ok(validate(f));
});

test('helpfulness is required', () => {
  assert.throws(() => buildFeedback({ ...blank, helpfulness: null }, cards, ids));
  const ok = buildFeedback(blank, cards, ids);
  assert.ok(!validate({ ...ok, helpfulness: 0 }));
  assert.ok(!validate({ ...ok, helpfulness: 6 }));
});

test('unknown values, unknown fields and bad ids are rejected', () => {
  const ok = buildFeedback(blank, cards, ids);
  assert.ok(!validate({ ...ok, questionsClear: 'maybe' }));
  assert.ok(!validate({ ...ok, confusingAreas: ['nope'] }));
  assert.ok(!validate({ ...ok, confusingAreas: ['money', 'money'] }));
  assert.ok(!validate({ ...ok, results: { ...ok.results, classes: 'great' } }));
  assert.ok(!validate({ ...ok, name: 'Maya' }));
  assert.ok(!validate({ ...ok, submissionId: 'abc' }));
  assert.ok(!validate({ ...ok, improve: 'x'.repeat(FEEDBACK_TEXT_MAX + 1) }));
});

test('every choice in the form is allowed by the schema', () => {
  for (const q of FEEDBACK_QUESTIONS) {
    for (const [value] of q.choices) {
      const a: FeedbackAnswers = { ...blank };
      if (q.kind === 'scale') a.helpfulness = Number(value);
      else if (q.kind === 'many') a.confusingAreas = [value];
      else if (q.kind === 'one') (a as unknown as Record<string, string>)[q.id] = value;
      assert.ok(validate(buildFeedback(a, cards, ids)), `${q.id}=${value}: ${JSON.stringify(validate.errors)}`);
    }
  }
});
