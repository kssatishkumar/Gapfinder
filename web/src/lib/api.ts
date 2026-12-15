import type { FeedbackRow, SessionPut, SessionRow } from '@mbq/shared';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function call<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      // Admin calls carry the Cognito access token in X-Auth (CloudFront forwards it to API Gateway).
      ...(token ? { 'x-auth': token } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Request failed');
  return data as T;
}

export const api = {
  saveSession: (b: SessionPut) => call<{ ok: true }>('PUT', '/sessions', b),
  admin: {
    sessions: (token: string) => call<SessionRow[]>('GET', '/admin/sessions', undefined, token),
    deleteSession: (id: string, token: string) => call<{ ok: true }>('DELETE', '/admin/sessions/' + encodeURIComponent(id), undefined, token),
    feedback: (token: string) => call<FeedbackRow[]>('GET', '/admin/feedback', undefined, token),
    deleteFeedback: (id: string, token: string) => call<{ ok: true }>('DELETE', '/admin/feedback/' + encodeURIComponent(id), undefined, token),
  },
};
