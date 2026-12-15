import { AREAS, type Area, type Question, type Score } from './gapfinderData';

export type Level = 'strong' | 'partly' | 'missing';
/** A normal question's answer is an option index; a multi question's answer is a list of option indexes. */
export type Answer = number | number[];
export type Answers = Record<string, Answer>;

export interface QuestionResult { q: Question; score: Score; short: string; label: string }
export interface Card { area: Area; level: Level; qs: QuestionResult[]; summary: string; weak: QuestionResult[] }

export const BADGE: Record<Level, string> = { strong: '✓ Strong', partly: '◐ Partly there', missing: '● Missing' };
export const COLOR = { strong: '#5fc2b5', partly: '#ecb94f', missing: '#ef8264', purple: '#a48cf5' };

/** Every question in order, with the key its answer is stored under. */
export const FLAT = AREAS.flatMap((area, areaIndex) =>
  area.questions.map((q, qi) => ({ key: area.id + qi, area, areaIndex, q })));
export type FlatItem = (typeof FLAT)[number];

const noneIndex = (q: Question) => q.options.length - 1;

function scoreOf(q: Question, a: Answer): Score {
  if (q.multi) return (a as number[]).includes(noneIndex(q)) ? 0 : 2;
  return q.options[a as number].score;
}

function shortOf(q: Question, a: Answer): string {
  if (q.multi) {
    const list = a as number[];
    if (list.includes(noneIndex(q))) return q.options[noneIndex(q)].short;
    return list.length === 1 ? q.options[list[0]].short : list.length + ' kinds of activities';
  }
  return q.options[a as number].short;
}

export function hasAnswer(item: FlatItem, answers: Answers): boolean {
  const a = answers[item.key];
  return item.q.multi ? Array.isArray(a) && a.length > 0 : a !== undefined;
}

export function isComplete(answers: Answers): boolean {
  return FLAT.every(item => hasAnswer(item, answers));
}

/** Toggle an option. For multi questions the last option ("None right now") clears the others. */
export function pick(q: Question, current: Answer | undefined, i: number): Answer {
  if (!q.multi) return i;
  const none = noneIndex(q);
  const cur = Array.isArray(current) ? current : [];
  if (i === none) return cur.includes(none) ? [] : [none];
  const rest = cur.filter(x => x !== none);
  return rest.includes(i) ? rest.filter(x => x !== i) : [...rest, i];
}

/** Scores one area, or returns null if any of its questions is still unanswered. */
export function evaluateArea(area: Area, answers: Answers): Card | null {
  const qs: QuestionResult[] = [];
  for (let i = 0; i < area.questions.length; i++) {
    const q = area.questions[i];
    const a = answers[area.id + i];
    if (q.multi ? !Array.isArray(a) || !a.length : typeof a !== 'number') return null;
    const label = q.multi ? (a as number[]).map(j => q.options[j].label).join(', ') : q.options[a as number].label;
    qs.push({ q, score: scoreOf(q, a), short: shortOf(q, a), label });
  }
  const counted = qs.filter(x => x.score !== null);
  const avg = counted.length ? counted.reduce((t, x) => t + (x.score ?? 0), 0) / counted.length : 1;
  const level: Level = avg >= 1.5 ? 'strong' : avg >= 0.75 ? 'partly' : 'missing';
  const weak = counted.filter(x => (x.score ?? 0) < 2).sort((a, b) => (a.score ?? 0) - (b.score ?? 0));
  return { area, level, qs, summary: qs.map(x => x.short).join(' \u00b7 '), weak };
}

/** Scores every area. All questions must be answered (see isComplete). */
export function evaluate(answers: Answers): Card[] {
  return AREAS.map(area => {
    const card = evaluateArea(area, answers);
    if (!card) throw new Error(`Area ${area.id} is not fully answered`);
    return card;
  });
}

/** How many questions have an answer. */
export function answeredCount(answers: Answers): number {
  return FLAT.filter(item => hasAnswer(item, answers)).length;
}

/** How to improve: the weakest question in each Missing area, then each Partly area; other weak questions after that. */
export function improveTips(cards: Card[]): string[] {
  const ordered = [...cards.filter(c => c.level === 'missing'), ...cards.filter(c => c.level === 'partly')];
  const first: string[] = [], rest: string[] = [];
  ordered.forEach(c => c.weak.forEach((w, i) => (i === 0 ? first : rest).push(w.q.tip)));
  return [...first, ...rest];
}

export function bestAnswer(q: Question): string {
  if (q.multi) return 'Doing at least one activity';
  return q.options.filter(x => x.score === 2).map(x => x.label).join(' or ');
}

/** Wires in the results diagram: [from node, to node, color]. */
export function edgesFor(cards: Card[]): [string, string, string][] {
  const edges: [string, string, string][] = [];
  cards.forEach(c => {
    edges.push(['a-' + c.area.id, 's-' + c.area.id, COLOR[c.level]]);
    if (c.level === 'strong') edges.push(['s-' + c.area.id, 'strengths', COLOR.strong]);
    if (c.level === 'partly') edges.push(['s-' + c.area.id, 'improve', COLOR.purple]);
    if (c.level === 'missing') {
      edges.push(['s-' + c.area.id, 'missing', COLOR.missing]);
      edges.push(['s-' + c.area.id, 'improve', COLOR.purple]);
    }
  });
  return edges;
}
