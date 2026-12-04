// The "how a plan changes" story: like a job explained as a set of tasks, a student's plan is a set of answers.
// Acting on GapFinder's suggestions leaves some answers as they are, gives some help, changes some, and adds new steps.
// Everything here is worked out by re-running the same gap rules the quiz uses, so the story matches the results.
import type { Answers } from './quiz';
import { findPathwayInsights, pathwayFor, questionsFor } from './pathways';
import { choicesMap } from './choicesMap';
import { firstSentence, mermaidSafe } from './insightPath';

export type Kind = 'keep' | 'help' | 'change' | 'new';
export const KINDS: { kind: Kind; label: string; text: string }[] = [
  { kind: 'keep', label: 'Stays the same', text: 'Answers no gap points to. These carry on as they are.' },
  { kind: 'help', label: 'Gets help', text: 'Answers behind a gap that stay, with a new step supporting them.' },
  { kind: 'change', label: 'Changes', text: 'Answers that could change if a step works, which closes a gap.' },
  { kind: 'new', label: 'New step', text: 'Things to try that weren’t in the plan before.' },
];

export interface StoryItem { id: string; kind: Kind; short: string; before: string; after: string; gaps: string[] }
export interface StoryGap { id: string; title: string; step: string }
export type ScenarioId = 'none' | 'one' | 'all';
export interface Scenario {
  id: ScenarioId; label: string; text: string;
  changed: { short: string; from: string; to: string }[];
  closed: string[]; open: string[]; opened: string[];
}
export interface PlanStory { items: StoryItem[]; gaps: StoryGap[]; scenarios: Scenario[] }

export function planStory(A: Answers): PlanStory | null {
  const map = choicesMap(A);
  if (!map) return null;
  const prefix = pathwayFor(A) === 'middle' ? 'm' : 'h';
  const questions = questionsFor(A);
  const gaps: StoryGap[] = map.gaps;
  const titleOf = (id: string) => gaps.find(g => g.id === id)?.title ?? id;

  // The single answer change that closes each gap. Prefer one that brings up no other gap.
  const changeFor = new Map<string, { key: string; option: string; short: string; from: string; to: string }>();
  for (const g of gaps) {
    const w = map.whatIfs.filter(w => w.gap === g.id).sort((a, b) => a.opens.length - b.opens.length)[0];
    const choice = w && map.choices.find(c => c.short === w.short);
    const option = choice && questions.find(q => q.id === `${prefix}_${choice.id}`)?.options.find(o => o.label === w.answer);
    if (choice && option) changeFor.set(g.id, { key: `${prefix}_${choice.id}`, option: option.id, short: choice.short, from: choice.answer, to: option.label });
  }
  const changes = [...changeFor.values()];

  const items: StoryItem[] = map.choices.map(c => {
    const change = changes.find(ch => ch.short === c.short);
    const kind: Kind = !c.gaps.length ? 'keep' : change ? 'change' : 'help';
    return { id: c.id, kind, short: c.short, before: c.answer, after: change ? change.to : c.answer, gaps: c.gaps.map(titleOf) };
  });
  items.push(...gaps.map(g => ({ id: 'step-' + g.id, kind: 'new' as const, short: 'New step', before: '', after: firstSentence(g.step), gaps: [g.title] })));

  // Scenarios: nothing changes, one step works, every step works. Each re-runs the gap rules with the changed answers.
  const run = (id: ScenarioId, label: string, text: string, apply: typeof changes): Scenario => {
    const after: Answers = { ...A };
    const used = apply.filter((ch, i) => apply.findIndex(x => x.key === ch.key) === i);
    for (const ch of used) after[ch.key] = ch.option;
    const now = findPathwayInsights(after).map(i => i.title);
    const before = gaps.map(g => g.title);
    return {
      id, label, text, changed: used.map(({ short, from, to }) => ({ short, from, to })),
      closed: before.filter(t => !now.includes(t)), open: before.filter(t => now.includes(t)), opened: now.filter(t => !before.includes(t)),
    };
  };
  const first = gaps.map(g => changeFor.get(g.id)).find(Boolean);
  const scenarios = [
    run('none', 'Nothing changes', 'The plan stays as it is today.', []),
    ...(first ? [run('one', 'One small step', 'Only the first suggestion is tried, and it works.', [first])] : []),
    ...(changes.length > 1 ? [run('all', 'Every step', 'Each suggestion is tried, one at a time, and each works.', changes)] : []),
  ];
  return { items, gaps, scenarios };
}

const CLASS: Record<Kind, string> = { keep: 'keep', help: 'help', change: 'change', new: 'fresh' };
const br = (lines: string[]) => lines.map(mermaidSafe).filter(Boolean).join('<br/>');

/** Before → after, coloured by kind. Answers that stay the same share one box on each side, so the diagram stays small. */
export function beforeAfterCode(story: PlanStory, { compact = false } = {}): string {
  const keep = story.items.filter(i => i.kind === 'keep');
  const moving = story.items.filter(i => i.kind === 'help' || i.kind === 'change');
  const fresh = story.items.filter(i => i.kind === 'new');
  const desc = [
    keep.length ? `Stays the same: ${keep.map(i => i.short).join(', ')}.` : '',
    ...moving.map(i => i.kind === 'change' ? `${i.short} changes from ${mermaidSafe(i.before)} to ${mermaidSafe(i.after)}.` : `${i.short} stays as ${mermaidSafe(i.before)}, with help from a new step.`),
    ...fresh.map(i => `New step: ${mermaidSafe(i.after)}`),
  ].filter(Boolean).join(' ');
  const keepList = br(keep.map(i => i.short));
  const node = (id: string, kind: Kind, head: string, body: string) => `    ${id}["<b>${mermaidSafe(head)}</b><br/>${body}"]:::${CLASS[kind]}`;
  return [
    '---', 'config:', '  flowchart:', `    wrappingWidth: ${compact ? 240 : 190}`, `    rankSpacing: ${compact ? 26 : 70}`, '    nodeSpacing: 12', '---',
    `flowchart ${compact ? 'TB' : 'LR'}`,
    '  accTitle: The plan before and after',
    `  accDescr: ${desc}`,
    '  subgraph sb["Before"]',
    '    direction TB',
    ...(keep.length ? [node('bk', 'keep', 'Stays the same', keepList)] : []),
    ...moving.map(i => node('b_' + i.id, i.kind, i.short, mermaidSafe(i.before))),
    '  end',
    '  subgraph sa["After"]',
    '    direction TB',
    ...(keep.length ? [node('ak', 'keep', 'Stays the same', keepList)] : []),
    ...moving.map(i => node('a_' + i.id, i.kind, i.short, (i.kind === 'help' ? '<i>with help</i><br/>' : '') + mermaidSafe(i.after))),
    ...fresh.map((i, n) => node('n' + n, 'new', 'New step', mermaidSafe(i.after))),
    '  end',
    ...(keep.length ? ['  bk --> ak'] : []),
    ...moving.map(i => `  b_${i.id} --> a_${i.id}`),
    ...(!keep.length && !moving.length && fresh.length ? ['  sb ~~~ sa'] : []),
  ].join('\n');
}

/** One scenario: the answers that change, then which gaps close and which stay open. */
export function scenarioCode(s: Scenario, { compact = false } = {}): string {
  const desc = [
    s.changed.length ? s.changed.map(c => `${c.short} changes to ${mermaidSafe(c.to)}.`).join(' ') : 'No answers change.',
    s.closed.length ? `Closes: ${s.closed.map(mermaidSafe).join(', ')}.` : '',
    s.open.length ? `Still open: ${s.open.map(mermaidSafe).join(', ')}.` : '',
    s.opened.length ? `Brings up: ${s.opened.map(mermaidSafe).join(', ')}.` : '',
  ].filter(Boolean).join(' ');
  const total = s.closed.length + s.open.length;
  return [
    '---', 'config:', '  flowchart:', `    wrappingWidth: ${compact ? 240 : 200}`, `    rankSpacing: ${compact ? 24 : 44}`, '    nodeSpacing: 12', '---',
    `flowchart ${compact ? 'TB' : 'LR'}`,
    `  accTitle: Scenario, ${mermaidSafe(s.label)}`,
    `  accDescr: ${desc}`,
    `  now(["<b>Today</b><br/>${total} possible ${total === 1 ? 'gap' : 'gaps'}"]):::dark`,
    ...(s.changed.length
      ? [`  ch["<b>What changes</b><br/>${br(s.changed.map(c => `${c.short}: ${c.to}`))}"]:::change`, '  now --> ch']
      : ['  ch["<b>What changes</b><br/><i>Nothing</i>"]:::keep', '  now --> ch']),
    ...(s.closed.length ? [`  closed["<b>Closes</b><br/>${br(s.closed)}"]:::fresh`, '  ch --> closed'] : []),
    ...(s.open.length ? [`  open["<b>Still open</b><br/>${br(s.open)}"]:::neutral`, '  ch --> open'] : []),
    ...(s.opened.length ? [`  opened["<b>Brings up</b><br/>${br(s.opened)}"]:::neutral`, '  ch -.-> opened'] : []),
  ].join('\n');
}
