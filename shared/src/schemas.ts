// Request body schemas, written as JSON Schema draft 4 because that's what API Gateway validates with.
// The same objects become API Gateway "models" (infra/) and validate requests in the local mock API,
// so the rules can't drift apart. Answers are generated from the quiz questions: only known question
// keys and option numbers are accepted.
import { FLAT } from './gapfinderScore';
import type { Answers } from './gapfinderScore';

export type JsonSchema = Record<string, unknown>;

/** Longest first name a student can enter. */
export const NAME_MAX = 30;

const UUID = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const uuid = { type: 'string', pattern: UUID };
const obj = (properties: Record<string, JsonSchema>, required = Object.keys(properties)): JsonSchema =>
  ({ $schema: 'http://json-schema.org/draft-04/schema#', type: 'object', additionalProperties: false, required, properties });

/** A normal question's answer is an option number; a multi question's is a list of option numbers. */
export const answersSchema: JsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: Object.fromEntries(FLAT.map(({ key, q }) => {
    const option = { type: 'integer', minimum: 0, maximum: q.options.length - 1 };
    return [key, q.multi ? { type: 'array', items: option, uniqueItems: true, minItems: 1, maxItems: q.options.length } : option];
  })),
};

/** PUT /api/sessions: autosave of one student's quiz. The browser picks both ids; only the browser
 *  that created a session (same clientId) can update it. */
export const sessionPutSchema = obj({
  id: uuid,
  clientId: uuid,
  name: { type: 'string', minLength: 1, maxLength: NAME_MAX, pattern: '\\S' },
  answers: answersSchema,
  step: { type: 'integer', minimum: 0, maximum: FLAT.length - 1 },
  completed: { type: 'boolean' },
});

export interface SessionPut { id: string; clientId: string; name: string; answers: Answers; step: number; completed: boolean }

/** What GET /api/admin/sessions returns for each student. Times are epoch milliseconds. */
export interface SessionRow {
  id: string; name: string; answers: Answers; step: number;
  createdAt: number; updatedAt: number; completedAt: number | null;
}
