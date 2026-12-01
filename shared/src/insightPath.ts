// Mermaid code for the small "how your answers connect" diagram on each results card:
// your answers → the possible gap → what to try next.

export interface InsightPathInput {
  title: string;
  step: string;
  evidence: { question: string; answer: string }[];
}

/** Answers can include text the student typed, so strip anything that means something inside a Mermaid label. */
export const mermaidSafe = (s: string) => s.replace(/["`<>{}[\]|#;&\\]/g, '').replace(/\s+/g, ' ').trim();

/** The first sentence, so the step node stays short. The card shows the full step below. A quote that spans sentences is kept whole. */
export function firstSentence(s: string): string {
  let out = s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s;
  const open = (out.match(/“/g) ?? []).length, close = (out.match(/”/g) ?? []).length;
  if (open > close) { const end = s.indexOf('”', out.length); if (end >= 0) out = s.slice(0, end + 1); }
  return out.trim();
}

const MAX_ANSWERS = 3;

/** `compact` stacks the boxes top to bottom for phone-width screens. */
export function insightPathCode(insight: InsightPathInput, { compact = false } = {}): string {
  const answers = insight.evidence.map(e => mermaidSafe(e.answer)).filter(Boolean);
  const title = mermaidSafe(insight.title);
  const step = mermaidSafe(firstSentence(insight.step));
  const desc = [answers.length ? `You said: ${answers.join('; ')}.` : '', `Possible gap: ${title}.`, `Try this next: ${step}`].filter(Boolean).join(' ');
  // The card lists every answer below, so the box shows the first few.
  const shown = answers.length > MAX_ANSWERS ? [...answers.slice(0, MAX_ANSWERS - 1), `+ ${answers.length - MAX_ANSWERS + 1} more`] : answers;
  return [
    '---',
    'config:',
    '  flowchart:',
    `    wrappingWidth: ${compact ? 260 : 170}`,
    `    rankSpacing: ${compact ? 22 : 34}`,
    '---',
    `flowchart ${compact ? 'TB' : 'LR'}`,
    '  accTitle: How your answers connect',
    `  accDescr: ${desc}`,
    ...(answers.length ? [`  said["<b>You said</b><br/>${shown.join('<br/>')}"]:::neutral`] : []),
    `  gap["<b>Possible gap</b><br/>${title}"]:::accent`,
    `  step["<b>Try this next</b><br/>${step}"]:::accent2`,
    answers.length ? '  said --> gap --> step' : '  gap --> step',
  ].join('\n');
}

/**
 * Mermaid code for the whole plan on one map: where you are now, then one stage per gap
 * (the gap and what to try for it), then a check-in at the end.
 * `compact` stacks each stage's boxes for phone-width screens.
 */
export function fullPlanCode(insights: Omit<InsightPathInput, 'evidence'>[], { compact = false, middleSchool = false } = {}): string {
  const stages = insights.map((insight, i) => ({
    title: mermaidSafe(insight.title),
    step: mermaidSafe(firstSentence(insight.step)),
    label: i === 0 ? '1 · Start here' : `${i + 1} · Then`,
  }));
  const end = middleSchool ? 'Notice what you enjoyed, then update your answers' : 'Look back at what changed, then update your answers';
  const desc = [
    'Start with your answers.',
    ...stages.map((s, i) => `Step ${i + 1}: ${s.title}. Try: ${s.step}`),
    `Finally: ${end}.`,
  ].join(' ');
  return [
    '---',
    'config:',
    '  flowchart:',
    `    wrappingWidth: ${compact ? 240 : 220}`,
    `    rankSpacing: ${compact ? 22 : 30}`,
    '    nodeSpacing: 24',
    '---',
    'flowchart TB',
    '  accTitle: Your full plan',
    `  accDescr: ${desc}`,
    '  start(["Your answers today"]):::dark',
    ...stages.flatMap((s, i) => [
      `  subgraph stage${i}["${s.label}"]`,
      `    direction ${compact ? 'TB' : 'LR'}`,
      `    gap${i}["<b>Gap</b><br/>${s.title}"]:::accent --> step${i}["<b>Try this</b><br/>${s.step}"]:::accent2`,
      '  end',
    ]),
    `  finish(["${end}"]):::neutral`,
    `  ${['start', ...stages.map((_, i) => `stage${i}`), 'finish'].join(' --> ')}`,
  ].join('\n');
}
