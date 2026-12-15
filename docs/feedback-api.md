# GapFinder feedback: backend contract

After the results, students can open **Give feedback** (or "Tell us what to improve") and answer 8 short questions.
The browser sends one JSON object to `POST /api/feedback`. **The endpoint isn't built yet.** This file is what it needs to accept.

The front end is done: `web/src/components/FeedbackForm.tsx`, `web/src/lib/feedback.ts`.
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

## Responses the front end expects

| Status | What the student sees |
|---|---|
| `2xx` (any body) | "Thank you!" |
| `400` | "Something in the form wasn't accepted", and they can resend |
| `403`, `404`, `429`, `5xx`, or no answer | "Thank you!" plus a test-mode note. The body is kept in `localStorage` under `gapfinder:feedback-outbox` (last 20) |

403/404 are treated as "not built yet", which is what API Gateway returns today for the unknown route.

## Suggested backend (same pattern as sessions: API Gateway → DynamoDB, no Lambda)

- A `GapFinderFeedback` table, key `submissionId`. Store a server timestamp (`createdAt`) too; don't trust the browser's clock.
- `PUT` the item with a condition that `submissionId` doesn't exist yet, so a resend doesn't make a duplicate.
- Add it to the admin page and its CSV export, joined to sessions by `sessionId`.
- Throttle the route (it's public and anonymous).
- Treat `improve` like personal data: only admins can read it, escape it when shown, and decide how long feedback is kept.
- Most students are under 13. Confirm the school's approval and parent notice before collecting feedback from real students.

## Trying the form without the backend

Run the app locally (`npm run dev:api` and `npm run dev:web`), finish a quiz, and send feedback. The mock API answers 404, so the form uses test mode. In the browser console:

```js
JSON.parse(localStorage.getItem('gapfinder:feedback-outbox'))
```
