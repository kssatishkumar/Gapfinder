import { AREAS, FLAT, answeredCount, evaluateArea, type Answers, type Question, type SessionRow } from '@mbq/shared';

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
