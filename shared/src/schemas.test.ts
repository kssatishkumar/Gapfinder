import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import Ajv from 'ajv-draft-04';
import { sessionPutSchema, NAME_MAX } from './schemas';

const validate = new Ajv({ allErrors: true }).compile(sessionPutSchema);
const ok = { id: randomUUID(), clientId: randomUUID(), name: 'Maya', answers: { classes0: 1, activities0: [0, 2] }, step: 4, completed: false };

test('a normal autosave is accepted, including partly answered quizzes', () => {
  assert.ok(validate(ok), JSON.stringify(validate.errors));
  assert.ok(validate({ ...ok, answers: {} }));
});

test('unknown questions, out-of-range options and bad multi answers are rejected', () => {
  assert.ok(!validate({ ...ok, answers: { nope0: 1 } }));
  assert.ok(!validate({ ...ok, answers: { classes0: 3 } }), 'classes0 has 3 options (0-2)');
  assert.ok(!validate({ ...ok, answers: { classes0: '1' } }));
  assert.ok(!validate({ ...ok, answers: { activities0: [] } }));
  assert.ok(!validate({ ...ok, answers: { activities0: [1, 1] } }));
  assert.ok(!validate({ ...ok, answers: { activities0: 1 } }));
});

test('name, ids, step and extra fields are checked', () => {
  assert.ok(!validate({ ...ok, name: '' }));
  assert.ok(!validate({ ...ok, name: '   ' }));
  assert.ok(!validate({ ...ok, name: 'x'.repeat(NAME_MAX + 1) }));
  assert.ok(validate({ ...ok, name: 'Zoë-Ann O’Neil' }));
  assert.ok(!validate({ ...ok, id: 'not-a-uuid' }));
  assert.ok(!validate({ ...ok, step: 24 }));
  assert.ok(!validate({ ...ok, extra: 1 }));
});
