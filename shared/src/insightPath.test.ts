import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findInsights } from './patterns';
import { PATHWAY_EXAMPLES } from './pathways';
import { firstSentence, fullPlanCode, insightPathCode, mermaidSafe } from './insightPath';

const insight = {
  title: 'Use feedback before adding more practice',
  step: 'Pick one suggestion you were given. Try it next time.',
  evidence: [{ question: 'Q1', answer: 'More than a year' }, { question: 'Q2', answer: 'Yes, but I haven’t tried their suggestions yet' }],
};

test('connects your answers to the gap and the next step', () => {
  const code = insightPathCode(insight);
  assert.match(code, /flowchart LR/);
  assert.match(code, /said\["<b>You said<\/b><br\/>More than a year<br\/>Yes, but I haven’t tried their suggestions yet"\]:::neutral/);
  assert.match(code, /gap\["<b>Possible gap<\/b><br\/>Use feedback before adding more practice"\]:::accent/);
  assert.match(code, /step\["<b>Try this next<\/b><br\/>Pick one suggestion you were given\."\]:::accent2/);
  assert.match(code, /said --> gap --> step/);
});

test('shows at most 3 answers, the rest as a count', () => {
  const evidence = ['A', 'B', 'C', 'D', 'E'].map(answer => ({ question: 'Q', answer }));
  const code = insightPathCode({ ...insight, evidence });
  assert.match(code, /You said<\/b><br\/>A<br\/>B<br\/>\+ 3 more"/);
  assert.match(code, /accDescr: You said: A; B; C; D; E\./);
});

test('compact stacks top to bottom', () => {
  assert.match(insightPathCode(insight, { compact: true }), /flowchart TB/);
});

test('without answers it starts at the gap', () => {
  const code = insightPathCode({ ...insight, evidence: [] });
  assert.doesNotMatch(code, /said/);
  assert.match(code, /gap --> step/);
});

test('text a student typed cannot break out of a label', () => {
  const code = insightPathCode({ ...insight, evidence: [{ question: 'Q', answer: 'Tech (robots"] --> x[<img src=x>' }] });
  assert.match(code, /^  said\["<b>You said<\/b><br\/>Tech \(robots -- ximg src=x"\]:::neutral$/m);
  assert.equal(mermaidSafe('a "b" <c> [d] {e} #f; g&h'), 'a b c d e f gh');
});

test('firstSentence keeps only the first sentence', () => {
  assert.equal(firstSentence('Do this. Then that.'), 'Do this.');
  assert.equal(firstSentence('No full stop'), 'No full stop');
  assert.equal(firstSentence('Ask an adult: “I want to try X. Can you help?” Then try it.'), 'Ask an adult: “I want to try X. Can you help?”');
});

test('every sample profile builds a path for each insight', () => {
  for (const p of PATHWAY_EXAMPLES) for (const i of findInsights(p.answers)) {
    const code = insightPathCode(i);
    assert.match(code, /:::accent2/);
    assert.ok(!/"[^"\n]*"[^:\]]*"/.test(code.split('\n').filter(l => l.includes('["')).join('\n')), 'no stray quotes');
  }
});

test('the full plan runs from your answers through each gap to a check-in', () => {
  const code = fullPlanCode([insight, { title: 'Second gap', step: 'Do the second thing. Later.' }]);
  assert.match(code, /subgraph stage0\["1 · Start here"\]/);
  assert.match(code, /subgraph stage1\["2 · Then"\]/);
  assert.match(code, /direction LR/);
  assert.match(code, /step1\["<b>Try this<\/b><br\/>Do the second thing\."\]:::accent2/);
  assert.match(code, /start --> stage0 --> stage1 --> finish/);
  assert.match(fullPlanCode([insight], { compact: true }), /direction TB/);
  assert.match(fullPlanCode([insight], { middleSchool: true }), /Notice what you enjoyed/);
});

test('every sample profile builds a full plan', () => {
  for (const p of PATHWAY_EXAMPLES) {
    const code = fullPlanCode(findInsights(p.answers));
    assert.match(code, /--> finish/);
  }
});
