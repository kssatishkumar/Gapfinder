import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLAT, type Answers, type SessionRow } from '@mbq/shared';
import { csvCell, sessionsCsv } from './adminCsv';

test('cells are quoted, and formula-like names are defused', () => {
  assert.equal(csvCell('Maya'), 'Maya');
  assert.equal(csvCell('O"Neil, Jr'), '"O""Neil, Jr"');
  assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`);
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell(null), '');
});

test('one row per student with area results and answer labels', () => {
  const all: Answers = {};
  FLAT.forEach(f => { all[f.key] = f.q.multi ? [0, 1] : 0; });
  const rows: SessionRow[] = [
    { id: 'a', name: 'Maya', answers: all, step: 23, createdAt: Date.UTC(2026, 11, 1, 9), updatedAt: Date.UTC(2026, 11, 1, 9, 5), completedAt: Date.UTC(2026, 11, 1, 9, 5) },
    { id: 'b', name: 'Li', answers: { classes0: 1 }, step: 1, createdAt: Date.UTC(2026, 11, 2), updatedAt: Date.UTC(2026, 11, 2), completedAt: null },
  ];
  const lines = sessionsCsv(rows).replace(/^﻿/, '').trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Name,Status,Questions answered/);
  assert.match(lines[1], /^Maya,Finished,24 of 24,2026-12-01 09:00,2026-12-01 09:05,2026-12-01 09:05,strong,/);
  assert.match(lines[1], /Sports; Music, art, drama, or dance|"Sports; Music, art, drama, or dance"/);
  assert.match(lines[2], /^Li,In progress,1 of 24,/);
  assert.match(lines[2], /Grade-level math/);
});

test('feedback CSV: answer labels, the student name, and free text kept safe', async () => {
  const { feedbackCsv } = await import('./adminCsv');
  const results = { classes: 'partly', activities: 'strong', lead: 'missing', writing: 'partly', teachers: 'partly', study: 'partly', plans: 'partly', money: 'strong' } as const;
  const base = { schemaVersion: 1 as const, quizVersion: 'eoms-24q-v1', questionsClear: 'most', confusingAreas: ['money', 'study'], resultsAccurate: null,
    mostUseful: 'card_steps', willTryStep: 'this_week', length: 'about_right', results: { ...results } };
  const csv = feedbackCsv([
    { createdAt: Date.UTC(2026, 11, 3, 10), feedback: { ...base, submissionId: 'f1', sessionId: 'a', helpfulness: 4, improve: '=cmd|"x"\nmore' } },
    { createdAt: Date.UTC(2026, 11, 4, 10), feedback: { ...base, submissionId: 'f2', sessionId: null, helpfulness: 2, improve: '', confusingAreas: [] } },
  ], new Map([['a', 'Maya']]));
  const text = csv.replace(/^﻿/, '');
  assert.match(text, /^Sent \(UTC\),Student,How helpful were your results\?/);
  assert.match(text, /\r\n2026-12-03 10:00,Maya,4,Most of them,Paying for college and AI; Study habits,,The steps when I clicked a card,"Yes, this week",About right,/);
  assert.match(text, /"'=cmd\|""x""\nmore"/, 'formula defused, quotes doubled, newline kept inside quotes');
  assert.match(text, /\r\n2026-12-04 10:00,,2,Most of them,None,/);
});
