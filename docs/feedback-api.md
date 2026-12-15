# GapFinder feedback API

After the results, students can open **Give feedback** (or "Tell us what to improve") and answer 8 short questions.
The browser sends one JSON object to `POST /api/feedback`. API Gateway checks it against `feedbackPostSchema` and saves it to DynamoDB, with no Lambda, the same way quiz answers are saved.

Front end: `web/src/components/FeedbackForm.tsx`, `web/src/lib/feedback.ts`. Backend: the `GapFinderFeedback` table and routes in `infra/lib/mbq-stack.ts`, mapping templates in `infra/lib/templates.ts` (tested in `infra/test/templates.test.ts`), and the local stand-in in `mock-api/`.
The questions, body type, and a ready-made request schema are in `shared/src/feedback.ts` (`FEEDBACK_QUESTIONS`, `FeedbackPost`, `feedbackPostSchema`),
tested in `shared/src/feedback.test.ts`.

## Request

`POST /api/feedback` with `content-type: application/json`. No auth header. The browser gives up after 10 seconds.

```json
{
  "schemaVersion": 1,
  "submissionId": "a827255c-ec33-4d1e-89b6-a841081d8ce6",
  "sessionId": "9ae4057f-ce94-4cc2-818f-c9de436777f9",
  "quizVersion": "eoms-24q-v1",
  "helpfulness": 4,
  "questionsClear": "most",
  "confusingAreas": ["money", "study"],
  "resultsAccurate": "mostly",
  "mostUseful": "card_steps",
  "willTryStep": "this_week",
  "length": "about_right",
  "improve": "Shorter money questions",
  "results": { "classes": "partly", "activities": "partly", "lead": "partly", "writing": "partly",
               "teachers": "partly", "study": "partly", "plans": "partly", "money": "strong" }
}
```

| Field | Values | Notes |
|---|---|---|
| `schemaVersion` | `1` | |
| `submissionId` | UUID | Made by the browser, new for each submission. Use as the key; ignore repeats |
| `sessionId` | UUID or `null` | The quiz session (`PUT /api/sessions` id), so feedback can be joined to the student's answers and name in the admin page |
| `quizVersion` | string, currently `eoms-24q-v1` | Changes when the quiz questions change |
| `helpfulness` | integer 1 to 5 | Required |
| `questionsClear` | `all` `most` `some` `few` or `null` | |
| `confusingAreas` | list of area ids, no repeats, may be empty | `classes` `activities` `lead` `writing` `teachers` `study` `plans` `money`. Empty = none chosen or "they all made sense" |
| `resultsAccurate` | `yes` `mostly` `not_really` `not_sure` or `null` | |
| `mostUseful` | `map` `missing` `improve` `card_steps` `resources` `nothing` or `null` | |
| `willTryStep` | `this_week` `later` `maybe` `no` or `null` | |
| `length` | `too_long` `about_right` `too_short` or `null` | |
| `improve` | string, 0 to 500 characters | Free text. May contain personal details even though the form asks students not to include them |
| `results` | all 8 area ids → `strong` `partly` `missing` | The card colors the student saw |

All fields are always present. Unknown fields are not allowed. `feedbackPostSchema` encodes exactly this (JSON Schema draft 4), so it can be used as the API Gateway model the same way `sessionPutSchema` is.

## Responses

| Status | When | What the student sees |
|---|---|---|
| `200` `{"ok": true}` | Saved, or a resend of a `submissionId` already saved (it isn't stored twice) | "Thank you!" |
| `400` | The body doesn't match the schema | "Something in the form wasn't accepted", and they can resend |
| `429` | More than 5 forms a second (bursts of 20) across all students | Kept and sent later (below) |
| `5xx`, or no answer in 10 seconds | Server trouble or offline | Kept and sent later (below) |

When a form can't be sent, the browser keeps it in `localStorage` under `gapfinder:feedback-outbox` (the last 20) and tells the student it will be sent next time. It sends them the next time the results page opens, and after any successful send.

## How it's stored

Table `GapFinderFeedback`, one item per form:

| Attribute | |
|---|---|
| `submissionId` | Key. `PutItem` has the condition `attribute_not_exists(submissionId)`, so a resend can't overwrite or duplicate it |
| `sessionId` | The quiz session, when there is one |
| `createdAt` | Server time (ms), from API Gateway; the browser's clock isn't trusted |
| `data` | The whole validated body, as a JSON string |

On prod the table has deletion protection and point-in-time recovery, and is kept if the stack is deleted.

## Admin

`GET /api/admin/feedback` returns `[{ "createdAt": 1795000000000, "feedback": { ...the body above } }]`, and `DELETE /api/admin/feedback/{submissionId}` removes one. Both need the Cognito sign-in, like the other admin routes.

The admin page (`/admin`) shows a Feedback section: the number of forms and average helpfulness, how many picked each choice, and each form with the student's first name (joined by `sessionId`) and their "What would make GapFinder better?" text. Admins can delete a form, and **Download CSV** exports them all. A student's feedback also shows in their panel, and deleting the student deletes their feedback too.

## Privacy

`improve` is free text and may contain personal details, even though the form asks students not to include them. Only admins can read it; the admin page shows it as plain text. There's no automatic deletion yet. Most students are under 13: confirm the school's approval and parent notice before collecting feedback from real students.

## Trying it locally

Run `npm run dev:api` and `npm run dev:web`, finish a quiz, send feedback, then open http://localhost:5173/admin. The mock API keeps it in `.local/mock-db.json`.
