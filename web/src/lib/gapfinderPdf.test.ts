import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { FLAT, evaluate, type Answers } from '@mbq/shared';
import { buildResultsPdf } from './gapfinderPdf';

test('PDF report builds for mixed results and has the summary and every area', () => {
  const a: Answers = {};
  FLAT.forEach((f, i) => { a[f.key] = f.q.multi ? [0, 3] : Math.min(i % 3, f.q.options.length - 1); });
  const cards = evaluate(a);
  const doc = buildResultsPdf(cards, 'Zoë', new Date('2026-12-15T12:00:00Z'));
  const bytes = doc.output('arraybuffer');
  const text = Buffer.from(bytes).toString('latin1');
  assert.ok(doc.getNumberOfPages() >= 2);
  assert.match(text, /Zoe's GapFinder results/, 'name in the title, accents simplified for the PDF font');
  for (const c of cards) assert.ok(text.includes(c.area.title.replace(/\u2019/g, "'")), c.area.title);
  assert.match(text, /\/URI \(https:\/\/admit\.washington\.edu/);
  if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, Buffer.from(bytes));
});
