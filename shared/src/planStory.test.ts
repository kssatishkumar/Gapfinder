import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHWAY_EXAMPLES } from './pathways';
import { beforeAfterCode, planStory, scenarioCode } from './planStory';

const [explore, improve, careers] = PATHWAY_EXAMPLES.map(p => p.answers);

test('every answer gets a kind, and each gap adds a new step', () => {
  const story = planStory(careers)!;
  const kind = (id: string) => story.items.find(i => i.id === id)!.kind;
  assert.equal(kind('progress'), 'keep');
  assert.equal(kind('activity'), 'help');
  assert.equal(kind('exposure'), 'change');
  assert.equal(story.items.find(i => i.id === 'exposure')!.after, 'I’ve tried a related task, class, visit, or work experience');
  assert.equal(story.items.filter(i => i.kind === 'new').length, story.gaps.length);
});

test('scenarios re-run the gap rules: nothing, one step, every step', () => {
  const story = planStory(careers)!;
  assert.deepEqual(story.scenarios.map(s => s.id), ['none', 'one', 'all']);
  const [none, one, all] = story.scenarios;
  assert.equal(none.open.length, 2);
  assert.equal(none.closed.length, 0);
  assert.equal(one.closed.length, 1);
  assert.equal(one.open.length, 1);
  assert.equal(all.open.length, 0);
  assert.equal(all.changed.length, 2);
});

test('with one gap there is no separate "every step" scenario', () => {
  assert.deepEqual(planStory(improve)!.scenarios.map(s => s.id), ['none', 'one']);
});

test('a change that brings up another gap is shown as a trade-off', () => {
  const one = planStory(explore)!.scenarios.find(s => s.id === 'one')!;
  assert.deepEqual(one.closed.length, 1);
  assert.equal(one.opened.length, 1);
  assert.match(scenarioCode(one), /opened\["<b>Brings up<\/b>/);
});

test('diagram code: before and after side by side on a computer, stacked on a phone', () => {
  const story = planStory(careers)!;
  const wide = beforeAfterCode(story);
  assert.match(wide, /flowchart LR/);
  assert.match(wide, /subgraph sb\["Before"\]/);
  assert.match(wide, /b_exposure --> a_exposure/);
  assert.match(wide, /a_exposure\[.*\]:::change/);
  assert.match(wide, /n0\["<b>New step<\/b>/);
  assert.match(wide, /bk --> ak/);
  assert.match(beforeAfterCode(story, { compact: true }), /flowchart TB/);
});

test('incomplete answers give no story', () => {
  assert.equal(planStory({ grade: '7' }), null);
});
