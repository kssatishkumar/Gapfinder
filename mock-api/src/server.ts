// Local stand-in for the AWS API (API Gateway → DynamoDB), for development only. Never deployed.
// Same routes, validation (the shared JSON schema) and responses as the real API.
// Data is kept in .local/mock-db.json. Admin routes accept any X-Auth header, since the
// local admin page runs without Cognito (web/public/config.json says {"mode":"dev"}).
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv-draft-04';
import { feedbackPostSchema, sessionPutSchema, type FeedbackPost, type FeedbackRow, type SessionPut, type SessionRow } from '@mbq/shared';

type StoredSession = SessionRow & { clientId: string };
interface Db { sessions: StoredSession[]; feedback: FeedbackRow[] }

const ajv = new Ajv({ allErrors: true });
const validateSession = ajv.compile(sessionPutSchema);
const validateFeedback = ajv.compile(feedbackPostSchema);

export function createMockApi(dbFile: string | null) {
  let db: Db = { sessions: [], feedback: [] };
  if (dbFile && existsSync(dbFile)) {
    const loaded = JSON.parse(readFileSync(dbFile, 'utf8'));
    // Older mock databases held other tables; keep only GapFinder sessions in the current shape.
    db.sessions = Array.isArray(loaded.sessions) ? loaded.sessions.filter((s: StoredSession) => typeof s.step === 'number') : [];
    db.feedback = Array.isArray(loaded.feedback) ? loaded.feedback.filter((f: FeedbackRow) => f?.feedback?.submissionId) : [];
  }
  const persist = () => {
    if (!dbFile) return;
    mkdirSync(dirname(dbFile), { recursive: true });
    writeFileSync(dbFile, JSON.stringify(db, null, 2));
  };

  const send = (res: ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  async function readJson(req: IncomingMessage): Promise<unknown> {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 64 * 1024) throw new Error('too large');
    }
    return JSON.parse(raw || 'null');
  }

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const path = (req.url ?? '').split('?')[0];
    const method = req.method ?? 'GET';
    const now = Date.now();

    if (method === 'PUT' && path === '/api/sessions') {
      let b: unknown;
      try { b = await readJson(req); } catch { return send(res, 400, { error: 'Invalid request', detail: 'Body is not JSON' }); }
      if (!validateSession(b)) return send(res, 400, { error: 'Invalid request', detail: ajv.errorsText(validateSession.errors) });
      const s = b as SessionPut;
      const existing = db.sessions.find(x => x.id === s.id);
      if (existing && existing.clientId !== s.clientId) return send(res, 403, { error: 'This session belongs to someone else' });
      const row: StoredSession = existing ?? { id: s.id, clientId: s.clientId, name: s.name, answers: {}, step: 0, createdAt: now, updatedAt: now, completedAt: null };
      Object.assign(row, { name: s.name, answers: s.answers, step: s.step, updatedAt: now });
      if (s.completed && !row.completedAt) row.completedAt = now;
      if (!existing) db.sessions.push(row);
      persist();
      return send(res, 200, { ok: true });
    }

    if (method === 'POST' && path === '/api/feedback') {
      let b: unknown;
      try { b = await readJson(req); } catch { return send(res, 400, { error: 'Invalid request', detail: 'Body is not JSON' }); }
      if (!validateFeedback(b)) return send(res, 400, { error: 'Invalid request', detail: ajv.errorsText(validateFeedback.errors) });
      const f = b as unknown as FeedbackPost;
      // A resend of the same submission is accepted but not stored twice.
      if (!db.feedback.some(x => x.feedback.submissionId === f.submissionId)) {
        db.feedback.push({ createdAt: now, feedback: f });
        persist();
      }
      return send(res, 200, { ok: true });
    }

    if (path.startsWith('/api/admin/')) {
      if (!req.headers['x-auth']) return send(res, 401, { error: 'Not signed in' });
      if (method === 'GET' && path === '/api/admin/sessions') {
        return send(res, 200, db.sessions.map(({ clientId: _secret, ...row }) => row));
      }
      if (method === 'GET' && path === '/api/admin/feedback') return send(res, 200, db.feedback);
      const fm = /^\/api\/admin\/feedback\/([^/]+)$/.exec(path);
      if (method === 'DELETE' && fm) {
        const id = decodeURIComponent(fm[1]);
        const before = db.feedback.length;
        db.feedback = db.feedback.filter(x => x.feedback.submissionId !== id);
        if (db.feedback.length === before) return send(res, 404, { error: 'Not found' });
        persist();
        return send(res, 200, { ok: true });
      }
      const m = /^\/api\/admin\/sessions\/([^/]+)$/.exec(path);
      if (method === 'DELETE' && m) {
        const id = decodeURIComponent(m[1]);
        const before = db.sessions.length;
        db.sessions = db.sessions.filter(x => x.id !== id);
        if (db.sessions.length === before) return send(res, 404, { error: 'Not found' });
        persist();
        return send(res, 200, { ok: true });
      }
    }

    return send(res, 404, { error: 'Not found' });
  }

  return createServer((req, res) => {
    handle(req, res).catch(e => { console.error(e); send(res, 500, { error: 'Something went wrong' }); });
  });
}

// Started directly (npm run dev:api): listen on :3001 and keep data in .local/mock-db.json.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dbFile = resolve(fileURLToPath(import.meta.url), '../../../.local/mock-db.json');
  const port = Number(process.env.PORT || 3001);
  createMockApi(dbFile).listen(port, '127.0.0.1', () => console.log(`Mock API on http://127.0.0.1:${port} (data: ${dbFile})`));
}
