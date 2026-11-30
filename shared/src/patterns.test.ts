import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE_PROFILES, PATTERN_QUESTIONS, COLLEGE_SOURCES, findInsights } from './patterns';
import { cleanAnswers, summarize } from './quiz';

test('profiles surface different findings from combinations of practical answers', () => {
  assert.deepEqual(findInsights(EXAMPLE_PROFILES[0].answers).map(i => i.id), ['inquiry', 'transfer']);
  assert.deepEqual(findInsights(EXAMPLE_PROFILES[1].answers).map(i => i.id), ['invisible']);
  assert.deepEqual(findInsights(EXAMPLE_PROFILES[2].answers).map(i => i.id), ['perspective', 'meaning']);
});

test('one isolated answer never becomes a blind spot', () => {
  assert.deepEqual(findInsights({}), []);
  for (const q of PATTERN_QUESTIONS) for (const o of q.options) {
    assert.deepEqual(findInsights({ [q.id]: o.id }), [], q.id + ':' + o.id);
  }
});

test('changing corroborating answers removes findings; limited course choices are not a gap', () => {
  const A = EXAMPLE_PROFILES[0].answers;
  assert.ok(!findInsights({ ...A, p_apply: 'a0' }).some(i => i.id === 'inquiry'));
  assert.ok(!findInsights({ ...A, p_options: 'a3' }).some(i => i.id === 'transfer'));
  assert.ok(!findInsights({ ...A, p_classes: 'a2' }).some(i => i.id === 'transfer'));
});

test('constraints adapt suggestions without penalizing work or family responsibilities', () => {
  const A = EXAMPLE_PROFILES[0].answers;
  const base = findInsights(A);
  for (const constraint of ['a0', 'a1']) {
    const constrained = findInsights({ ...A, p_time: constraint });
    assert.deepEqual(constrained.map(i => i.id), base.map(i => i.id));
  }
  assert.match(findInsights({ ...A, p_time: 'a0' })[0].step, /no new commitment/);
  assert.match(findInsights({ ...A, p_time: 'a1' })[0].step, /doesn’t require a paid program/);
});

test('each finding exposes real supporting answers and an official source', () => {
  for (const p of EXAMPLE_PROFILES) {
    assert.deepEqual(cleanAnswers(p.answers), p.answers);
    for (const i of findInsights(p.answers)) {
      assert.ok(i.evidence.length >= 2);
      assert.ok(i.evidence.every(e => e.answer && e.question));
      assert.match(COLLEGE_SOURCES[i.source].url, /^https:\/\/(mitadmissions.org|admissions.yale.edu|admission.stanford.edu)\//);
    }
  }
});

test('no forced gaps, no blanket covered label, and no recommendation concerns for middle school', () => {
  const A = { ...EXAMPLE_PROFILES[2].answers, p_progress: 'a0', p_teachers: 'a1' };
  assert.deepEqual(findInsights(A), []);
  const summary = summarize(A);
  assert.equal(summary.gapCount, 0);
  assert.equal(summary.coveredCount, 0);
  assert.equal(summary.statuses.rigor, undefined);
  assert.ok(!findInsights({ ...EXAMPLE_PROFILES[2].answers, grade: '8' }).some(i => i.id === 'perspective'));
});

test('unused feedback and a plateau produce one coherent activity suggestion', () => {
  const A = { ...EXAMPLE_PROFILES[2].answers, p_feedback: 'a1' };
  const findings = findInsights(A);
  assert.ok(findings.some(i => i.id === 'listening'));
  assert.ok(!findings.some(i => i.id === 'meaning'));
});
