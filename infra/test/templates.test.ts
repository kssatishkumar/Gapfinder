// Renders the API Gateway mapping templates with a Velocity engine and a mock of API Gateway's
// $input / $util / $context, then checks the DynamoDB requests and the API responses are valid JSON
// and that the name survives the round trip unchanged (quotes, apostrophes, newlines, unicode, VTL syntax).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import velocity from 'velocityjs';
import * as T from '../lib/templates';

// Java's String.contains, used by the error templates.
(String.prototype as unknown as { contains: (s: string) => boolean }).contains = function (this: string, s: string) { return this.includes(s); };

/** API Gateway's $util.escapeJavaScript (Apache StringEscapeUtils.escapeJavaScript). */
function escapeJavaScript(s: unknown): string {
  return String(s ?? '').replace(/[\\"'/\u0000-\u001f\u007f-￿]/g, c => {
    const map: Record<string, string> = { '\\': '\\\\', '"': '\\"', "'": "\\'", '/': '\\/', '\b': '\\b', '\f': '\\f', '\n': '\\n', '\r': '\\r', '\t': '\\t' };
    return map[c] ?? '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
  });
}
/** Wraps a string so .replaceAll(javaRegex, replacement) behaves like Java's (pattern is a regex). */
const javaString = (s: string) => ({ toString: () => s, replaceAll: (re: string, rep: string) => javaString(s.replace(new RegExp(re, 'g'), rep)) });

const jsonPath = (obj: unknown, path: string) => path.replace(/^\$\.?/, '').split('.').filter(Boolean).reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);
/** Like API Gateway, $input.path hands JSON nulls to the template as empty strings, and API Gateway's
 *  #if treats an empty string as true. velocityjs treats '' as false, so use a truthy value that prints as ''. */
const AWS_EMPTY = { toString: () => '' };
const nullsAsEmpty = (v: unknown): unknown =>
  v === null ? AWS_EMPTY : Array.isArray(v) ? v.map(nullsAsEmpty) : typeof v === 'object' && v ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, nullsAsEmpty(x)])) : v;

function render(template: string, body: unknown, extra: { params?: Record<string, string> } = {}) {
  const context = { requestId: 'req-123', requestTimeEpoch: 1795000000000, responseOverride: { status: undefined as number | undefined } };
  const out = velocity.render(template, {
    input: {
      path: (p: string) => nullsAsEmpty(jsonPath(body, p)),
      json: (p: string) => JSON.stringify(jsonPath(body, p)),
      params: (name: string) => extra.params?.[name] ?? '',
    },
    util: { escapeJavaScript: (s: unknown) => javaString(escapeJavaScript(s)) },
    context,
  });
  return { text: out, json: () => JSON.parse(out), status: context.responseOverride.status };
}

/** Turns a DynamoDB request's attribute map into what Scan would return later. */

const NASTY = `He said "hi" & it's \\fine\\ — <b>ok</b>\nline 2\ttab 🙂 $util #set($x = 1) ${'{'}'}`;
const ids = { s: "3f2b8c1e-5a6d-4e7f-8a9b-0c1d2e3f4a5b", c: "11111111-2222-4333-8444-555555555555" };

test('session PUT → UpdateItem with ownership condition; answers and name round-trip through a scan', () => {
  const answers = { classes0: 0, classes1: 3, activities0: [0, 2, 5] };
  const body = { id: ids.s, clientId: ids.c, name: NASTY, answers, step: 23, completed: true };
  const req = render(T.sessionPutRequest('Sessions'), body).json();
  assert.equal(req.TableName, 'Sessions');
  assert.deepEqual(req.Key, { id: { S: ids.s } });
  assert.equal(req.ConditionExpression, 'attribute_not_exists(id) OR clientId = :c');
  assert.match(req.UpdateExpression, /completedAt = if_not_exists\(completedAt, :t\)/);
  assert.match(req.UpdateExpression, /#n = :n/);
  assert.deepEqual(req.ExpressionAttributeNames, { '#n': 'name' }, 'name is a DynamoDB reserved word');
  assert.equal(req.ExpressionAttributeValues[':s'].N, '23');
  assert.equal(req.ExpressionAttributeValues[':n'].S, NASTY);
  assert.deepEqual(JSON.parse(req.ExpressionAttributeValues[':a'].S), answers, 'answers stored as exact JSON');

  const notDone = render(T.sessionPutRequest('Sessions'), { ...body, completed: false, step: 3 }).json();
  assert.doesNotMatch(notDone.UpdateExpression, /completedAt/);

  const stored = { id: { S: ids.s }, clientId: { S: ids.c }, name: { S: NASTY }, answers: { S: req.ExpressionAttributeValues[':a'].S }, step: { N: '23' }, createdAt: { N: '1' }, updatedAt: { N: '2' }, completedAt: { N: '2' } };
  const inProgress = { id: { S: 'x' }, clientId: { S: ids.c }, name: { S: 'Li' }, answers: { S: '{}' }, step: { N: '0' }, createdAt: { N: '1' }, updatedAt: { N: '1' } };
  const scan = render(T.sessionsScanResponse, { Items: [stored, inProgress] });
  const rows = scan.json();
  assert.deepEqual(rows[0], { id: ids.s, name: NASTY, answers, step: 23, createdAt: 1, updatedAt: 2, completedAt: 2 });
  assert.equal(rows[1].completedAt, null);
  assert.doesNotMatch(scan.text, /clientId|11111111/, 'the ownership secret never leaves the API');
  assert.deepEqual(render(T.sessionsScanResponse, { Items: [] }).json(), []);
});

test('session PUT errors: failed ownership condition → 403, other 400s stay 400', () => {
  const owned = render(T.sessionPutClientError, { __type: 'com.amazonaws.dynamodb.v20120810#ConditionalCheckFailedException' });
  assert.equal(owned.status, 403);
  assert.equal(owned.json().error, 'This session belongs to someone else');
  const other = render(T.sessionPutClientError, { __type: 'com.amazonaws.dynamodb.v20120810#ValidationException' });
  assert.equal(other.status, undefined);
  assert.equal(other.json().error, 'Invalid request');
});

test('session DELETE → conditional DeleteItem; a crafted id cannot break out; missing → 404', () => {
  const req = render(T.sessionDeleteRequest('Sessions'), {}, { params: { id: ids.s } }).json();
  assert.deepEqual(req, { TableName: 'Sessions', Key: { id: { S: ids.s } }, ConditionExpression: 'attribute_exists(id)' });
  const evil = render(T.sessionDeleteRequest('Sessions'), {}, { params: { id: `x"}, "TableName": "Other` } }).json();
  assert.equal(evil.TableName, 'Sessions');
  assert.equal(evil.Key.id.S, `x"}, "TableName": "Other`);
  const missing = render(T.sessionDeleteClientError, { __type: 'x#ConditionalCheckFailedException' });
  assert.equal(missing.status, 404);
});

test('scan request and fixed responses are valid JSON', () => {
  assert.deepEqual(render(T.scanRequest('Sessions'), {}).json(), { TableName: 'Sessions' });
  for (const t of [T.okResponse, T.serverError]) assert.doesNotThrow(() => JSON.parse(t));
});

test('feedback POST → conditional PutItem; the whole form, free text included, round-trips through a scan', () => {
  const body = {
    schemaVersion: 1, submissionId: ids.s, sessionId: ids.c, quizVersion: 'eoms-24q-v1', helpfulness: 4,
    questionsClear: 'most', confusingAreas: ['money', 'study'], resultsAccurate: null, mostUseful: 'card_steps',
    willTryStep: 'this_week', length: 'about_right', improve: NASTY,
    results: { classes: 'partly', activities: 'strong', lead: 'missing', writing: 'partly', teachers: 'partly', study: 'partly', plans: 'partly', money: 'strong' },
  };
  const req = render(T.feedbackPostRequest('Feedback'), body).json();
  assert.equal(req.TableName, 'Feedback');
  assert.equal(req.ConditionExpression, 'attribute_not_exists(submissionId)');
  assert.deepEqual(req.Item.submissionId, { S: ids.s });
  assert.deepEqual(req.Item.sessionId, { S: ids.c });
  assert.deepEqual(req.Item.createdAt, { N: '1795000000000' }, 'server time, not the browser clock');
  assert.deepEqual(JSON.parse(req.Item.data.S), body, 'stored exactly');

  const noSession = render(T.feedbackPostRequest('Feedback'), { ...body, sessionId: null }).json();
  assert.equal(noSession.Item.sessionId, undefined, 'no empty sessionId attribute');

  const scan = render(T.feedbackScanResponse, { Items: [req.Item] }).json();
  assert.deepEqual(scan, [{ createdAt: 1795000000000, feedback: body }]);
  assert.deepEqual(render(T.feedbackScanResponse, { Items: [] }).json(), []);
});

test('feedback errors: a resend is a success, other 400s stay 400; DELETE is conditional', () => {
  const dup = render(T.feedbackPostClientError, { __type: 'x#ConditionalCheckFailedException' });
  assert.equal(dup.status, 200);
  assert.deepEqual(dup.json(), { ok: true });
  const other = render(T.feedbackPostClientError, { __type: 'x#ValidationException' });
  assert.equal(other.status, undefined);
  assert.equal(other.json().error, 'Invalid request');
  const del = render(T.feedbackDeleteRequest('Feedback'), {}, { params: { id: `x"}, "TableName": "Other` } }).json();
  assert.equal(del.TableName, 'Feedback');
  assert.equal(del.Key.submissionId.S, `x"}, "TableName": "Other`);
  assert.equal(del.ConditionExpression, 'attribute_exists(submissionId)');
});
