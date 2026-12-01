// The "your choices and what if" view: every answer the student gave, which answers point to a gap,
// and what-if scenarios worked out by re-running the same gap rules with one answer changed.
import type { Answers } from './quiz';
import { findPathwayInsights, isPathwayComplete, pathwayFor, questionsFor } from './pathways';
import { mermaidSafe } from './insightPath';

const SHORT: Record<string, string> = {
  grade: 'Grade', activity: 'Interest', goal: 'Goal', do: 'What you do', duration: 'How long', progress: 'Progress',
  feedback: 'Feedback', school: 'Your week', exposure: 'Career look', support: 'Adult help', barrier: 'Hardest part',
};
const shortFor = (key: string, middle: boolean) => key === 'next' ? (middle ? 'Where to start' : 'College plan') : SHORT[key] ?? key;

// Answers worth changing in a what-if. Grade, interest, goal and how long aren't things to "fix".
const LEVERS = ['do', 'progress', 'feedback', 'school', 'exposure', 'support', 'next', 'barrier'];
// Options that would hide a gap without anything changing for the student.
const NOT_A_SCENARIO = new Set(['na', 'private']);
// Swapping one obstacle for another isn't a useful what-if; only "nothing in the way" is.
const scenario = (key: string, option: string) => !NOT_A_SCENARIO.has(option) && (key !== 'barrier' || option === 'none');

export interface Choice { id: string; short: string; answer: string; gaps: string[] }
export interface WhatIf { gap: string; short: string; answer: string; opens: string[] }
export interface GoalWhatIf { goal: string; gaps: string[] }
export interface ChoicesMap { choices: Choice[]; gaps: { id: string; title: string; step: string }[]; whatIfs: WhatIf[]; goals: GoalWhatIf[]; currentGoal: string }

const MAX_WHAT_IFS = 2;

export function choicesMap(A: Answers): ChoicesMap | null {
  if (!isPathwayComplete(A)) return null;
  const middle = pathwayFor(A) === 'middle';
  const prefix = middle ? 'm' : 'h';
  const questions = questionsFor(A);
  const label = (qid: string, oid = A[qid]) => questions.find(q => q.id === qid)?.options.find(o => o.id === oid)?.label ?? '';
  const insights = findPathwayInsights(A);
  const ids = new Set(insights.map(i => i.id));
  const keyOf = (qid: string) => qid === 'grade' ? 'grade' : qid.slice(2);

  const choices: Choice[] = questions.map(q => {
    const key = keyOf(q.id);
    const custom = key === 'activity' ? A[`${prefix}_activity_text`]?.trim().slice(0, 40) : '';
    return {
      id: key, short: shortFor(key, middle), answer: custom ? `${label(q.id)} (${custom})` : label(q.id),
      gaps: insights.filter(i => i.evidence.some(e => e.question === q.title)).map(i => i.id),
    };
  });

  // For each gap: which single change to a linked answer would close it. Changes that bring up no other gap come first.
  const whatIfs: WhatIf[] = [];
  for (const insight of insights) {
    const found: WhatIf[] = [];
    const levers = choices.filter(c => c.gaps.includes(insight.id) && LEVERS.includes(c.id))
      .sort((a, b) => Number(a.id === 'barrier') - Number(b.id === 'barrier'));
    for (const c of levers) {
      const qid = `${prefix}_${c.id}`;
      const best = questions.find(q => q.id === qid)!.options
        .filter(o => o.id !== A[qid] && scenario(c.id, o.id))
        .map(o => ({ o, after: findPathwayInsights({ ...A, [qid]: o.id }) }))
        .filter(x => !x.after.some(i => i.id === insight.id))
        .map(x => ({ answer: x.o.label, opens: x.after.filter(i => !ids.has(i.id)).map(i => i.title) }))
        .sort((a, b) => a.opens.length - b.opens.length)[0];
      if (best) found.push({ gap: insight.id, short: c.short, ...best });
      if (found.length === MAX_WHAT_IFS) break;
    }
    whatIfs.push(...found);
  }

  const goalQ = questions.find(q => q.id === `${prefix}_goal`)!;
  const goals = goalQ.options.filter(o => o.id !== A[goalQ.id])
    .map(o => ({ goal: o.label, gaps: findPathwayInsights({ ...A, [goalQ.id]: o.id }).map(i => i.title) }));

  return { choices, gaps: insights.map(i => ({ id: i.id, title: i.title, step: i.step })), whatIfs, goals, currentGoal: label(goalQ.id) };
}

const br = (lines: string[]) => lines.map(mermaidSafe).filter(Boolean).join('<br/>');

/**
 * Your choices → what may be missing → what if. On a computer each answer is its own box, linked to the gaps it
 * points to. `compact` (phones) lists the answers in one box and stacks each gap with its what-ifs.
 */
export function choicesMapCode(map: ChoicesMap, { compact = false } = {}): string {
  const { choices, gaps, whatIfs } = map;
  const linked = choices.filter(c => c.gaps.length);
  const desc = [
    `Your choices: ${choices.map(c => `${c.short}: ${mermaidSafe(c.answer)}`).join('; ')}.`,
    gaps.length ? gaps.map(g => {
      const from = choices.filter(c => c.gaps.includes(g.id)).map(c => c.short).join(', ');
      const ifs = whatIfs.filter(w => w.gap === g.id).map(w => `if ${w.short} were ${mermaidSafe(w.answer)}${w.opens.length ? ` (but that brings up ${w.opens.map(mermaidSafe).join(', ')})` : ''}`).join(', or ');
      return `Possible gap: ${mermaidSafe(g.title)}, from ${from}.${ifs ? ` It would close ${ifs}.` : ''}`;
    }).join(' ') : 'Nothing stands out as missing for your goal right now.',
  ].join(' ');
  const head = [
    '---', 'config:', '  flowchart:',
    `    wrappingWidth: ${compact ? 250 : 150}`,
    `    rankSpacing: ${compact ? 24 : 30}`,
    '    nodeSpacing: 12',
    '---',
    `flowchart ${compact ? 'TB' : 'LR'}`,
    '  accTitle: Your choices and what if',
    `  accDescr: ${desc}`,
  ];
  const whatIfNode = (w: WhatIf, i: number) => `w${i}["<b>What if</b><br/>${br([`${w.short}: ${w.answer}`])}<br/><i>${w.opens.length ? `This gap closes, but brings up: ${br(w.opens)}` : 'This gap closes'}</i>"]:::${w.opens.length ? 'neutral' : 'accent2'}`;

  if (compact) {
    const list = choices.map(c => (c.gaps.length ? '● ' : '') + `${c.short}: ${c.answer}`);
    return [...head,
      `  you["<b>Your choices</b><br/>${br(list)}"]:::neutral`,
      ...(gaps.length ? gaps.flatMap((g, gi) => [
        `  subgraph s${gi}["Gap ${gi + 1}"]`,
        '    direction TB',
        `    g${gi}["<b>What may be missing</b><br/>${mermaidSafe(g.title)}"]:::accent`,
        // One what-if box per gap, so nothing sits side by side on a narrow screen.
        ...(() => {
          const mine = whatIfs.filter(w => w.gap === g.id);
          if (!mine.length) return [];
          const lines = mine.map(w => `${mine.length > 1 ? '• ' : ''}${br([`${w.short}: ${w.answer}`])}${w.opens.length ? `<br/><i>closes it, but brings up: ${br(w.opens)}</i>` : ''}`);
          return [`    w${gi}["<b>What if</b><br/>${lines.join('<br/>')}<br/><i>${mine.every(w => w.opens.length) ? 'Trade-off' : 'This gap closes'}</i>"]:::${mine.every(w => w.opens.length) ? 'neutral' : 'accent2'}`, `    g${gi} -.-> w${gi}`];
        })(),
        '  end',
      ]) : ['  ok["<b>Nothing stands out</b><br/>Your answers fit your goal right now"]:::accent2']),
      gaps.length ? `  you --> ${gaps.map((_, i) => `s${i}`).join(' ~~~ ')}` : '  you --> ok',
    ].join('\n');
  }

  return [...head,
    '  subgraph yours["Your choices"]',
    ...choices.map(c => `    c_${c.id}["<b>${c.short}</b><br/>${mermaidSafe(c.answer)}"]:::${c.gaps.length ? 'neutral' : 'muted'}`),
    '  end',
    '  subgraph missing["What may be missing"]',
    ...(gaps.length ? gaps.map((g, i) => `    g${i}["${mermaidSafe(g.title)}"]:::accent`) : ['    ok["<b>Nothing stands out</b><br/>Your answers fit your goal right now"]:::accent2']),
    '  end',
    ...(whatIfs.length ? ['  subgraph ifs["What if"]', ...whatIfs.map((w, i) => `    ${whatIfNode(w, i)}`), '  end'] : []),
    ...linked.flatMap(c => c.gaps.map(id => `  c_${c.id} --> g${gaps.findIndex(g => g.id === id)}`)),
    ...whatIfs.map((w, i) => `  g${gaps.findIndex(g => g.id === w.gap)} -.-> w${i}`),
    ...(gaps.length ? [] : ['  yours ~~~ ok']),
  ].join('\n');
}

/** What if the goal were different: which gaps each other goal would bring up. */
export function goalWhatIfCode(map: ChoicesMap, { compact = false } = {}): string {
  const desc = map.goals.map(g => `If your goal were ${mermaidSafe(g.goal)}: ${g.gaps.length ? g.gaps.map(mermaidSafe).join(', ') : 'no clear gap'}.`).join(' ');
  return [
    '---', 'config:', '  flowchart:', `    wrappingWidth: ${compact ? 150 : 160}`, '    rankSpacing: 28', '    nodeSpacing: 10', '---',
    'flowchart LR',
    '  accTitle: What if your goal changed',
    `  accDescr: ${desc}`,
    `  now(["<b>Your goal now</b><br/>${mermaidSafe(map.currentGoal)}"]):::dark`,
    ...map.goals.flatMap((g, i) => compact ? [
      // On a phone the goal and what it brings up share one box, so the diagram is two columns, not three.
      `  o${i}["<b>If you wanted</b><br/>${mermaidSafe(g.goal)}<br/>${g.gaps.length ? br(g.gaps.map(t => '• ' + t)) : '<i>No clear gap</i>'}"]:::${g.gaps.length ? 'accent' : 'accent2'}`,
      `  now -.-> o${i}`,
    ] : [
      `  o${i}["<b>If you wanted</b><br/>${mermaidSafe(g.goal)}"]:::neutral`,
      `  r${i}["${g.gaps.length ? br(g.gaps.length > 1 ? g.gaps.map(t => '• ' + t) : g.gaps) : '<i>No clear gap</i>'}"]:::${g.gaps.length ? 'accent' : 'accent2'}`,
      `  now -.-> o${i} --> r${i}`,
    ]),
  ].join('\n');
}
