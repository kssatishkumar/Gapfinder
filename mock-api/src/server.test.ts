// Checks the mock behaves like the real API contract the web app relies on.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createMockApi } from './server';

const server = createMockApi(null).listen(0);
const base = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => server.close());

const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const res = await fetch(base() + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: await res.json() };
};
const clientId = randomUUID();
const id = randomUUID();
const admin = { 'x-auth': 'dev' };

test('autosave, ownership and validation', async () => {
  assert.equal((await call('PUT', '/api/sessions', { id, clientId, name: 'Maya', answers: { classes0: 0 }, step: 1, completed: false })).status, 200);
  assert.equal((await call('PUT', '/api/sessions', { id, clientId, name: 'Maya', answers: { classes0: 0, classes1: 2 }, step: 23, completed: true })).status, 200);
  assert.equal((await call('PUT', '/api/sessions', { id, clientId: randomUUID(), name: 'X', answers: {}, step: 0, completed: false })).status, 403);
  const bad = await call('PUT', '/api/sessions', { id, clientId, name: 'Maya', answers: { classes0: 9 }, step: 1, completed: false });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.error, 'Invalid request');
});

test('admin list needs X-Auth, hides the client secret, and can delete', async () => {
  assert.equal((await call('GET', '/api/admin/sessions')).status, 401);
  const rows = (await call('GET', '/api/admin/sessions', undefined, admin)).json;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'Maya');
  assert.equal(rows[0].step, 23);
  assert.deepEqual(rows[0].answers, { classes0: 0, classes1: 2 });
  assert.ok(rows[0].completedAt);
  assert.equal(rows[0].clientId, undefined, 'clientId is the ownership secret and never leaves the API');

  assert.equal((await call('DELETE', `/api/admin/sessions/${id}`)).status, 401);
  assert.equal((await call('DELETE', `/api/admin/sessions/${id}`, undefined, admin)).status, 200);
  assert.equal((await call('DELETE', `/api/admin/sessions/${id}`, undefined, admin)).status, 404);
  assert.equal((await call('GET', '/api/admin/sessions', undefined, admin)).json.length, 0);
});

test('feedback: validated, a resend is stored once, admin can list and delete', async () => {
  const results = { classes: 'partly', activities: 'strong', lead: 'missing', writing: 'partly', teachers: 'partly', study: 'partly', plans: 'partly', money: 'strong' };
  const body = { schemaVersion: 1, submissionId: randomUUID(), sessionId: null, quizVersion: 'eoms-24q-v1', helpfulness: 5,
    questionsClear: 'all', confusingAreas: [], resultsAccurate: 'yes', mostUseful: 'map', willTryStep: 'maybe', length: 'about_right', improve: 'More examples', results };
  assert.equal((await call('POST', '/api/feedback', body)).status, 200);
  assert.equal((await call('POST', '/api/feedback', body)).status, 200, 'a resend is still a success');
  assert.equal((await call('POST', '/api/feedback', { ...body, submissionId: randomUUID(), helpfulness: 9 })).status, 400);
  assert.equal((await call('POST', '/api/feedback', { ...body, submissionId: randomUUID(), extra: 1 })).status, 400);

  assert.equal((await call('GET', '/api/admin/feedback')).status, 401);
  const rows = (await call('GET', '/api/admin/feedback', undefined, admin)).json;
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].feedback, body);
  assert.equal(typeof rows[0].createdAt, 'number');
  assert.equal((await call('DELETE', `/api/admin/feedback/${body.submissionId}`, undefined, admin)).status, 200);
  assert.equal((await call('DELETE', `/api/admin/feedback/${body.submissionId}`, undefined, admin)).status, 404);
});
