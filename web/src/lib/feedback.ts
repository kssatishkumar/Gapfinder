import type { FeedbackPost } from '@mbq/shared';

/* Sends the post-quiz feedback to POST /api/feedback.
   That endpoint isn't built yet (see docs/feedback-api.md). Until it is, API Gateway answers 403 or 404
   for the unknown route, and the form keeps the feedback in this browser's localStorage instead, so the
   form can still be tested. To read what was kept: JSON.parse(localStorage.getItem('gapfinder:feedback-outbox')) */
const OUTBOX = 'gapfinder:feedback-outbox';

export type SendResult = 'sent' | 'saved-locally';

function keepLocally(body: FeedbackPost) {
  try {
    const box = JSON.parse(localStorage.getItem(OUTBOX) || '[]') as FeedbackPost[];
    box.push(body);
    localStorage.setItem(OUTBOX, JSON.stringify(box.slice(-20)));
  } catch { /* storage blocked: nothing else we can do */ }
}

/** Resolves when the feedback was sent or kept on this device. Rejects only if the server says the form
 *  itself is invalid (400), so the student can fix it. */
export async function sendFeedback(body: FeedbackPost): Promise<SendResult> {
  let res: Response;
  try {
    res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    keepLocally(body);
    return 'saved-locally';
  }
  if (res.ok) return 'sent';
  if (res.status === 400) throw new Error('rejected');
  keepLocally(body); // 403/404: endpoint not built yet; 5xx or 429: server trouble
  return 'saved-locally';
}
