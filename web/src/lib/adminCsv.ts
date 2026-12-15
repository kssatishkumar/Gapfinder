import { AREAS, FEEDBACK_QUESTIONS, FLAT, answeredCount, evaluateArea, type Answers, type FeedbackQuestion, type FeedbackRow, type Question, type SessionRow } from '@mbq/shared';

/* CSV of every saved quiz, built in the browser. Opens in Excel or Google Sheets. */

/** Quotes a cell, and stops spreadsheet apps running a name like "=HYPERLINK(...)" as a formula. */
export function csvCell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const csvDate = (ms: number | null) => (ms ? new Date(ms).toISOString().replace('T', ' ').slice(0, 16) : '');

function answerLabel(q: Question, a: Answers[string] | undefined): string {
  if (a === undefined) return '';
  return Array.isArray(a) ? a.map(i => q.options[i]?.label ?? '?').join('; ') : (q.options[a]?.label ?? '?');
}

export function sessionsCsv(rows: SessionRow[]): string {
  const header = [
    'Name', 'Status', 'Questions answered', 'Started (UTC)', 'Last saved (UTC)', 'Finished (UTC)',
    ...AREAS.map(a => a.label),
    ...FLAT.map(f => `${f.area.label} Q${Number(f.key.slice(f.area.id.length)) + 1}: ${f.q.q}`),
  ];
  const lines = rows.map(r => [
    r.name,
    r.completedAt ? 'Finished' : 'In progress',
    `${answeredCount(r.answers)} of ${FLAT.length}`,
    csvDate(r.createdAt), csvDate(r.updatedAt), csvDate(r.completedAt),
    ...AREAS.map(a => evaluateArea(a, r.answers)?.level ?? ''),
    ...FLAT.map(f => answerLabel(f.q, r.answers[f.key])),
  ]);
  // A byte-order mark so Excel reads names with accents correctly.
  return '﻿' + [header, ...lines].map(l => l.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export { answerLabel };

/** The label a feedback answer was shown with, e.g. 'most' → 'Most of them'. Lists are joined with "; ". */
export function feedbackLabel(id: FeedbackQuestion['id'], v: unknown): string {
  if (v === null || v === undefined || v === '') return '';
  const q = FEEDBACK_QUESTIONS.find(x => x.id === id)!;
  if (q.kind === 'text') return String(v);
  if (q.kind === 'scale') return String(v);
  const label = (c: string) => q.choices.find(x => x[0] === c)?.[1] || c;
  return Array.isArray(v) ? (v.length ? v.map(label).join('; ') : 'None') : label(String(v));
}

/** CSV of feedback forms. names maps quiz session ids to first names (blank if the quiz was deleted). */
export function feedbackCsv(rows: FeedbackRow[], names: Map<string, string>): string {
  const header = ['Sent (UTC)', 'Student', ...FEEDBACK_QUESTIONS.map(q => q.q), ...AREAS.map(a => `Result: ${a.label}`), 'Quiz version'];
  const lines = rows.map(({ createdAt, feedback: f }) => [
    csvDate(createdAt),
    f.sessionId ? names.get(f.sessionId) ?? '' : '',
    ...FEEDBACK_QUESTIONS.map(q => feedbackLabel(q.id, f[q.id])),
    ...AREAS.map(a => f.results[a.id] ?? ''),
    f.quizVersion,
  ]);
  return '\ufeff' + [header, ...lines].map(l => l.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
