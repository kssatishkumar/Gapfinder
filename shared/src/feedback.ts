// The post-quiz feedback form: its questions, the body the browser sends (POST /api/feedback), and the
// JSON Schema (draft 4) API Gateway validates it with. The API is described in docs/feedback-api.md.
import { AREAS } from './gapfinderData';
import type { Card, Level } from './gapfinderScore';

export type Choice = readonly [value: string, label: string];

export interface FeedbackQuestion {
  id: 'helpfulness' | 'questionsClear' | 'confusingAreas' | 'resultsAccurate' | 'mostUseful' | 'willTryStep' | 'length' | 'improve';
  kind: 'scale' | 'one' | 'many' | 'text';
  q: string;
  hint?: string;
  required?: boolean;
  choices: readonly Choice[];
}

export const FEEDBACK_TEXT_MAX = 500;
export const FEEDBACK_QUIZ_VERSION = 'eoms-24q-v1';

export const FEEDBACK_QUESTIONS: readonly FeedbackQuestion[] = [
  { id: 'helpfulness', kind: 'scale', required: true, q: 'How helpful were your results?',
    choices: [['1', 'Not helpful'], ['2', ''], ['3', 'Somewhat'], ['4', ''], ['5', 'Very helpful']] },
  { id: 'questionsClear', kind: 'one', q: 'Did the quiz questions make sense?',
    choices: [['all', 'All of them'], ['most', 'Most of them'], ['some', 'Some of them'], ['few', 'Only a few']] },
  { id: 'confusingAreas', kind: 'many', q: 'Which parts had confusing questions?', hint: 'Pick any that apply.',
    choices: [...AREAS.map(a => [a.id, a.label] as const), ['none', 'None, they all made sense']] },
  { id: 'resultsAccurate', kind: 'one', q: 'Did your results feel right for you?',
    choices: [['yes', 'Yes'], ['mostly', 'Mostly'], ['not_really', 'Not really'], ['not_sure', 'Not sure']] },
  { id: 'mostUseful', kind: 'one', q: 'Which part was most useful?',
    choices: [['map', 'The map with the colored cards'], ['missing', 'What you’re missing'], ['improve', 'How to improve'],
      ['card_steps', 'The steps when I clicked a card'], ['resources', 'The resource links'], ['nothing', 'None of them']] },
  { id: 'willTryStep', kind: 'one', q: 'Will you try one of the steps?',
    choices: [['this_week', 'Yes, this week'], ['later', 'Yes, later'], ['maybe', 'Maybe'], ['no', 'No']] },
  { id: 'length', kind: 'one', q: 'How did the length of the quiz feel?',
    choices: [['too_long', 'Too long'], ['about_right', 'About right'], ['too_short', 'Too short']] },
  { id: 'improve', kind: 'text', q: 'What would make GapFinder better?',
    hint: 'Optional. Please don’t include your name, email, or phone number.', choices: [] },
];

const choicesOf = (id: FeedbackQuestion['id']) => FEEDBACK_QUESTIONS.find(q => q.id === id)!.choices.map(c => c[0]);

/** What the form collects (before ids and results are added). */
export interface FeedbackAnswers {
  helpfulness: number | null;
  questionsClear: string | null;
  confusingAreas: string[];
  resultsAccurate: string | null;
  mostUseful: string | null;
  willTryStep: string | null;
  length: string | null;
  improve: string;
}

/** A saved feedback form, as GET /api/admin/feedback returns it. createdAt is the server's time. */
export interface FeedbackRow { createdAt: number; feedback: FeedbackPost }

/** POST /api/feedback body. */
export interface FeedbackPost extends Omit<FeedbackAnswers, 'helpfulness'> {
  schemaVersion: 1;
  submissionId: string;
  sessionId: string | null;
  quizVersion: string;
  helpfulness: number;
  results: Record<string, Level>;
}

export function buildFeedback(a: FeedbackAnswers, cards: Card[], ids: { submissionId: string; sessionId: string | null }): FeedbackPost {
  if (a.helpfulness === null) throw new Error('helpfulness is required');
  return {
    schemaVersion: 1,
    submissionId: ids.submissionId,
    sessionId: ids.sessionId,
    quizVersion: FEEDBACK_QUIZ_VERSION,
    helpfulness: a.helpfulness,
    questionsClear: a.questionsClear,
    // "None" means no confusing parts, so it's sent as an empty list.
    confusingAreas: a.confusingAreas.includes('none') ? [] : [...new Set(a.confusingAreas)],
    resultsAccurate: a.resultsAccurate,
    mostUseful: a.mostUseful,
    willTryStep: a.willTryStep,
    length: a.length,
    improve: a.improve.trim().slice(0, FEEDBACK_TEXT_MAX),
    results: Object.fromEntries(cards.map(c => [c.area.id, c.level])),
  };
}

const UUID = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
// anyOf instead of an enum containing null: CloudFormation templates can't hold null values.
const oneOrNull = (id: FeedbackQuestion['id']) => ({ anyOf: [{ type: 'string', enum: choicesOf(id) }, { type: 'null' }] });
const level = { type: 'string', enum: ['strong', 'partly', 'missing'] };

/** JSON Schema (draft 4) for POST /api/feedback, ready for an API Gateway model. */
export const feedbackPostSchema = {
  $schema: 'http://json-schema.org/draft-04/schema#',
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'submissionId', 'sessionId', 'quizVersion', 'helpfulness', 'questionsClear', 'confusingAreas',
    'resultsAccurate', 'mostUseful', 'willTryStep', 'length', 'improve', 'results'],
  properties: {
    schemaVersion: { type: 'integer', enum: [1] },
    submissionId: { type: 'string', pattern: UUID },
    sessionId: { anyOf: [{ type: 'string', pattern: UUID }, { type: 'null' }] },
    quizVersion: { type: 'string', minLength: 1, maxLength: 40 },
    helpfulness: { type: 'integer', minimum: 1, maximum: 5 },
    questionsClear: oneOrNull('questionsClear'),
    confusingAreas: { type: 'array', uniqueItems: true, maxItems: AREAS.length, items: { type: 'string', enum: AREAS.map(a => a.id) } },
    resultsAccurate: oneOrNull('resultsAccurate'),
    mostUseful: oneOrNull('mostUseful'),
    willTryStep: oneOrNull('willTryStep'),
    length: oneOrNull('length'),
    improve: { type: 'string', maxLength: FEEDBACK_TEXT_MAX },
    results: {
      type: 'object', additionalProperties: false, required: AREAS.map(a => a.id),
      properties: Object.fromEntries(AREAS.map(a => [a.id, level])),
    },
  },
};
