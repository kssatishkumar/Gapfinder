import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHWAY_EXAMPLES } from './pathways';
import { choicesMap, choicesMapCode, goalWhatIfCode } from './choicesMap';

const [explore, improve, careers] = PATHWAY_EXAMPLES.map(p => p.answers);

test('lists every choice and links the ones behind each gap', () => {
  const map = choicesMap(careers)!;
  assert.equal(map.choices.length, 12);
  assert.deepEqual(map.choices.find(c => c.id === 'exposure')!.gaps, ['exposure']);
  assert.deepEqual(map.choices.find(c => c.id === 'progress')!.gaps, []);
  assert.match(map.choices.find(c => c.id === 'activity')!.answer, /\(environmental science\)$/);
});

test('a what-if closes the gap by changing one answer', () => {
  const map = choicesMap(careers)!;
  assert.deepEqual(map.whatIfs.find(w => w.gap === 'exposure'), { gap: 'exposure', short: 'Career look', answer: 'I’ve tried a related task, class, visit, or work experience', opens: [] });
  assert.ok(map.whatIfs.every(w => w.short !== 'Grade' && w.short !== 'Goal'));
});

test('a what-if that brings up another gap says so, and obstacles are never swapped for another', () => {
  const w = choicesMap(explore)!.whatIfs;
  assert.deepEqual(w, [{ gap: 'access', short: 'Hardest part', answer: 'Nothing major right now', opens: ['Make a small first try in game design'] }]);
});

test('goal what-ifs cover every other goal', () => {
  const map = choicesMap(improve)!;
  assert.equal(map.goals.length, 3);
  assert.deepEqual(map.goals.find(g => g.goal === 'Finding something new to try')!.gaps, []);
  assert.match(goalWhatIfCode(map), /No clear gap/);
});

test('diagram code: answers on a computer, a single list on a phone', () => {
  const map = choicesMap(careers)!;
  const wide = choicesMapCode(map);
  assert.match(wide, /flowchart LR/);
  assert.match(wide, /c_exposure\["<b>Career look<\/b><br\/>I’ve mainly seen it online or heard about it"\]:::neutral/);
  assert.match(wide, /c_progress\[.*\]:::muted/);
  assert.match(wide, /c_exposure --> g0/);
  assert.match(wide, /g0 -.-> w0/);
  const phone = choicesMapCode(map, { compact: true });
  assert.match(phone, /flowchart TB/);
  assert.match(phone, /● Career look/);
  assert.match(phone, /you --> s0 ~~~ s1/);
});

test('no gaps still shows the choices', () => {
  const map = choicesMap({ ...improve, m_progress: 'growing' })!;
  assert.equal(map.gaps.length, 0);
  assert.match(choicesMapCode(map), /Nothing stands out/);
});

test('incomplete answers give no map', () => {
  assert.equal(choicesMap({ grade: '7' }), null);
});

test('on a phone each gap gets one what-if box, and each goal one box', () => {
  const map = choicesMap(careers)!;
  const phone = choicesMapCode(map, { compact: true });
  assert.match(phone, /w1\["<b>What if<\/b><br\/>• Adult help: .*<br\/>• Hardest part: Nothing major right now<br\/><i>This gap closes<\/i>"\]:::accent2/);
  assert.equal((phone.match(/-\.->/g) ?? []).length, 2);
  const goals = goalWhatIfCode(map, { compact: true });
  assert.match(goals, /o0\["<b>If you wanted<\/b><br\/>Finding an activity that fits my interests<br\/>• Find someone/);
  assert.doesNotMatch(goals, /r0\[/);
});
