import { isComplete, FLAT, NAME_MAX, type Answers } from '@mbq/shared';

/* A student's GapFinder progress. It's kept in this browser (localStorage) so they can stop and come
   back, and saved to the server (PUT /api/sessions) as they go. sessionId names the quiz on the
   server; clientId is a secret only this browser knows, so nobody else can overwrite it. */
const KEY = 'gapfinder:v1';

export interface Saved {
  sessionId: string; clientId: string; name: string;
  answers: Answers; step: number; showResults: boolean; savedAt: string | null;
}

const fresh = (): Saved => ({
  sessionId: crypto.randomUUID(), clientId: crypto.randomUUID(), name: '',
  answers: {}, step: 0, showResults: false, savedAt: null,
});

const isUuid = (v: unknown) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);

export function loadSaved(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<Saved> | null;
    if (!s || typeof s.answers !== 'object' || !s.answers) return fresh();
    const base = fresh();
    const step = Number.isInteger(s.step) ? Math.min(Math.max(0, s.step as number), FLAT.length - 1) : 0;
    return {
      // Progress saved before names were asked has no ids yet: give it new ones.
      sessionId: isUuid(s.sessionId) ? s.sessionId! : base.sessionId,
      clientId: isUuid(s.clientId) ? s.clientId! : base.clientId,
      name: typeof s.name === 'string' ? s.name.slice(0, NAME_MAX) : '',
      answers: s.answers, step,
      showResults: !!s.showResults && isComplete(s.answers),
      savedAt: s.savedAt ?? null,
    };
  } catch {
    return fresh();
  }
}

export function save(s: Omit<Saved, 'savedAt'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, savedAt: new Date().toISOString() }));
  } catch { /* storage full or blocked: the server copy still saves */ }
}

/** Forget this device's quiz and start a new one (the server copy is kept). */
export function startFresh(): Saved {
  const s = fresh();
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return s;
}

/** What the home page should offer: start, continue, or see results. */
export function savedState(): { state: 'none' | 'in-progress' | 'done'; name: string } {
  const s = loadSaved();
  const state = s.showResults ? 'done' : Object.keys(s.answers).length ? 'in-progress' : 'none';
  return { state, name: s.name };
}
