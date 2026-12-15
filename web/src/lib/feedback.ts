import type { FeedbackPost } from '@mbq/shared';

/* Sends the post-quiz feedback to POST /api/feedback (see docs/feedback-api.md).
   If the server can't be reached or is having trouble, the feedback is kept in this browser's
   localStorage and sent again later: the next time the results page opens, or after the next
   successful send. Each form has its own submissionId, so a resend never makes a duplicate. */
const OUTBOX = 'gapfinder:feedback-outbox';
const KEEP = 20;

export type SendResult = 'sent' | 'saved-locally';

function readOutbox(): FeedbackPost[] {
  try {
    const box = JSON.parse(localStorage.getItem(OUTBOX) || '[]');
    return Array.isArray(box) ? box : [];
  } catch { return []; }
}
function writeOutbox(box: FeedbackPost[]) {
  try {
    if (box.length) localStorage.setItem(OUTBOX, JSON.stringify(box.slice(-KEEP)));
    else localStorage.removeItem(OUTBOX);
  } catch { /* storage blocked: nothing else we can do */ }
}

type Outcome = 'sent' | 'rejected' | 'failed';
async function post(body: FeedbackPost): Promise<Outcome> {
  try {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return 'sent';
    return res.status === 400 ? 'rejected' : 'failed'; // 429, 5xx, or anything unexpected: try again later
  } catch {
    return 'failed'; // offline or timed out
  }
}

let flushing = false;
/** Sends feedback kept on this device earlier. Stops at the first failure and keeps the rest. */
export async function flushFeedbackOutbox() {
  if (flushing) return;
  flushing = true;
  try {
    for (const item of readOutbox()) {
      const outcome = await post(item);
      if (outcome === 'failed') return;
      // Sent, or rejected by the server (it will never be accepted): either way it leaves the outbox.
      writeOutbox(readOutbox().filter(x => x.submissionId !== item.submissionId));
    }
  } finally {
    flushing = false;
  }
}

/** Resolves when the feedback was sent or kept on this device. Rejects only if the server says the form
 *  itself is invalid (400), so the student can fix it. */
export async function sendFeedback(body: FeedbackPost): Promise<SendResult> {
  const outcome = await post(body);
  if (outcome === 'rejected') throw new Error('rejected');
  if (outcome === 'failed') {
    writeOutbox([...readOutbox().filter(x => x.submissionId !== body.submissionId), body]);
    return 'saved-locally';
  }
  void flushFeedbackOutbox();
  return 'sent';
}
