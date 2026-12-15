import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../styles/admin.css';
import { AREAS, BADGE, FEEDBACK_QUESTIONS, FLAT, answeredCount, evaluateArea, type FeedbackRow, type Level, type SessionRow } from '@mbq/shared';
import { api, ApiError } from '../lib/api';
import { completeSignIn, currentToken, fetchAuthConfig, forgetToken, signIn, signOut, type AuthConfig } from '../lib/auth';
import { answerLabel, feedbackCsv, feedbackLabel, sessionsCsv } from '../lib/adminCsv';
import { ConfirmDialog } from '../components/ConfirmDialog';

const when = (ms: number | null) => (ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');
const LEVELS: Level[] = ['strong', 'partly', 'missing'];

function downloadCsv(text: string, name: string) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function Admin() {
  const [cfg, setCfg] = useState<AuthConfig | null>(null);
  const [user, setUser] = useState<{ token: string; email: string | null } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const c = await fetchAuthConfig();
        setCfg(c);
        await completeSignIn(c);
        setUser(currentToken(c));
      } catch (e) {
        setCfg(prev => prev ?? { mode: 'none' });
        setError(e instanceof Error ? e.message : 'Could not load sign-in settings.');
      }
    })();
  }, []);

  if (!cfg) return <main className="ad"><p className="ad-muted">Loading…</p></main>;
  if (cfg.mode === 'none') return <main className="ad"><div className="ad-card"><h1>Admin</h1><p>Admin sign-in isn’t set up for this site.</p></div></main>;
  if (!user) {
    return (
      <main className="ad ad-center">
        <div className="ad-card ad-signin">
          <h1>GapFinder admin</h1>
          <p>See the students who took GapFinder, their results, and download them as a spreadsheet.</p>
          {error && <p className="ad-error" role="alert">{error}</p>}
          {cfg.mode === 'cognito' && <button type="button" className="ad-btn ad-primary" onClick={() => signIn(cfg)}>Sign in</button>}
        </div>
      </main>
    );
  }
  return <Dashboard cfg={cfg} user={user} onSignedOut={() => { forgetToken(); setUser(null); }} />;
}

function Dashboard({ cfg, user, onSignedOut }: { cfg: AuthConfig; user: { token: string; email: string | null }; onSignedOut: () => void }) {
  const [rows, setRows] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<'all' | 'finished' | 'in-progress'>('all');
  const [open, setOpen] = useState<SessionRow | null>(null);
  const [deleting, setDeleting] = useState<SessionRow | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [deletingFeedback, setDeletingFeedback] = useState<FeedbackRow | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const [data, fb] = await Promise.all([api.admin.sessions(user.token), api.admin.feedback(user.token)]);
      setRows(data.sort((a, b) => b.updatedAt - a.updatedAt));
      setFeedback(fb.sort((a, b) => b.createdAt - a.createdAt));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onSignedOut();
      setError('Could not load the results. Try again in a moment.');
    }
  }, [user.token, onSignedOut]);
  useEffect(() => { load(); }, [load]);

  const finished = useMemo(() => (rows ?? []).filter(r => r.completedAt), [rows]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter(r =>
      (show === 'all' || (show === 'finished') === !!r.completedAt) && (!q || r.name.toLowerCase().includes(q)));
  }, [rows, query, show]);

  // Across finished quizzes: how many students are strong / partly there / missing in each area.
  const byArea = useMemo(() => AREAS.map(area => {
    const counts = { strong: 0, partly: 0, missing: 0 };
    finished.forEach(r => { const c = evaluateArea(area, r.answers); if (c) counts[c.level]++; });
    return { area, counts };
  }), [finished]);

  const download = () => downloadCsv(sessionsCsv(visible), 'gapfinder-students');
  const names = useMemo(() => new Map((rows ?? []).map(r => [r.id, r.name])), [rows]);
  const feedbackOf = (id: string) => feedback.filter(f => f.feedback.sessionId === id);

  const removeFeedback = async (f: FeedbackRow) => {
    setDeletingFeedback(null);
    try {
      await api.admin.deleteFeedback(f.feedback.submissionId, user.token);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onSignedOut();
      if (!(e instanceof ApiError && e.status === 404)) return setError('Could not delete that feedback. Try again.');
    }
    setFeedback(prev => prev.filter(x => x.feedback.submissionId !== f.feedback.submissionId));
  };

  const remove = async (r: SessionRow) => {
    setDeleting(null);
    try {
      await api.admin.deleteSession(r.id, user.token);
      setRows(prev => (prev ?? []).filter(x => x.id !== r.id));
      // Their feedback goes too, so "delete this student" removes everything about them.
      for (const f of feedbackOf(r.id)) await removeFeedback(f);
      setOpen(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onSignedOut();
      if (e instanceof ApiError && e.status === 404) { setOpen(null); return load(); }
      setError(`Could not delete ${r.name}’s quiz. Try again.`);
    }
  };

  return (
    <main className="ad">
      <header className="ad-head">
        <div>
          <h1>GapFinder admin</h1>
          <p className="ad-muted">Signed in as {user.email ?? 'admin'}</p>
        </div>
        <div className="ad-actions">
          <button type="button" className="ad-btn" onClick={load}>Refresh</button>
          <button type="button" className="ad-btn" onClick={() => { onSignedOut(); signOut(cfg); }}>Sign out</button>
        </div>
      </header>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {!rows ? <p className="ad-muted">Loading results…</p> : (
        <>
          <section className="ad-stats">
            <div className="ad-stat ad-night"><span>Students</span><b>{rows.length}</b></div>
            <div className="ad-stat"><span>Finished</span><b>{finished.length}</b></div>
            <div className="ad-stat"><span>In progress</span><b>{rows.length - finished.length}</b></div>
          </section>

          <section className="ad-card">
            <h2>By area <span className="ad-muted">(finished quizzes)</span></h2>
            {finished.length === 0 ? <p className="ad-muted">No finished quizzes yet.</p> : (
              <ul className="ad-areas">
                {byArea.map(({ area, counts }) => (
                  <li key={area.id}>
                    <span className="ad-area-name">{area.title}</span>
                    <span className="ad-bar" aria-label={`${counts.strong} strong, ${counts.partly} partly there, ${counts.missing} missing`}>
                      {LEVELS.map(l => counts[l] ? <span key={l} className={l} style={{ flex: counts[l] }} /> : null)}
                    </span>
                    <span className="ad-counts">{counts.strong} · {counts.partly} · {counts.missing}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="ad-legend"><i className="strong" /> strong <i className="partly" /> partly there <i className="missing" /> missing</p>
          </section>

          <section className="ad-card">
            <div className="ad-tools">
              <h2>Students</h2>
              <input className="ad-input" type="search" placeholder="Search by name" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search by name" />
              <select className="ad-input" value={show} onChange={e => setShow(e.target.value as typeof show)} aria-label="Show">
                <option value="all">All</option>
                <option value="finished">Finished</option>
                <option value="in-progress">In progress</option>
              </select>
              <button type="button" className="ad-btn ad-primary" onClick={download} disabled={!visible.length}>Download CSV</button>
            </div>
            {visible.length === 0 ? <p className="ad-muted">{rows.length ? 'No students match.' : 'Nobody has taken GapFinder yet.'}</p> : (
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Name</th><th>Progress</th><th>Last saved</th>
                      <th>Areas <span className="ad-muted">({AREAS.map(a => a.label.split(' ')[0]).join(', ')})</span></th>
                      <th><span className="ad-sr">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(r => (
                      <tr key={r.id}>
                        <td><button type="button" className="ad-name" onClick={() => setOpen(r)}>{r.name}</button></td>
                        <td>{r.completedAt ? <span className="ad-done">Finished</span> : `${answeredCount(r.answers)} of ${FLAT.length}`}</td>
                        <td>{when(r.updatedAt)}</td>
                        <td>
                          <span className="ad-dots">
                            {AREAS.map(a => {
                              const level = evaluateArea(a, r.answers)?.level;
                              return <i key={a.id} className={level ?? 'none'} title={`${a.title}: ${level ? BADGE[level] : 'not answered yet'}`} />;
                            })}
                          </span>
                        </td>
                        <td className="ad-row-actions">
                          <button type="button" className="ad-btn ad-small" onClick={() => setOpen(r)}>View</button>
                          <button type="button" className="ad-btn ad-small ad-danger" onClick={() => setDeleting(r)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="ad-muted ad-note">The CSV includes the students shown above, with each area’s result and every answer.</p>
          </section>
        </>
      )}
      {rows && <FeedbackSection rows={feedback} names={names} onDelete={setDeletingFeedback} />}
      {open && <StudentPanel row={open} feedback={feedbackOf(open.id)} onClose={() => setOpen(null)} onDelete={() => setDeleting(open)} />}
      {deletingFeedback && <ConfirmDialog title="Delete this feedback?" message="It’s removed for good. This can’t be undone."
        confirmLabel="Delete" danger onConfirm={() => removeFeedback(deletingFeedback)} onCancel={() => setDeletingFeedback(null)} />}
      {deleting && <ConfirmDialog title={`Delete ${deleting.name}’s quiz?`} message="Their name, all their answers and any feedback they sent are removed for good. This can’t be undone."
        confirmLabel="Delete" danger onConfirm={() => remove(deleting)} onCancel={() => setDeleting(null)} />}
    </main>
  );
}

function StudentPanel({ row, feedback, onClose, onDelete }: { row: SessionRow; feedback: FeedbackRow[]; onClose: () => void; onDelete: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); last?.focus?.(); };
  }, [onClose]);

  return (
    <>
      <div className="ad-scrim" onClick={onClose} />
      <aside className="ad-panel" role="dialog" aria-modal="true" aria-labelledby="ad-ptitle">
        <div className="ad-phead">
          <h2 id="ad-ptitle" tabIndex={-1} ref={titleRef}>{row.name}</h2>
          <p className="ad-muted">
            Started {when(row.createdAt)} · {row.completedAt ? `finished ${when(row.completedAt)}` : `${answeredCount(row.answers)} of ${FLAT.length} answered`}
          </p>
          <button type="button" className="ad-close" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="ad-pbody">
          {AREAS.map(area => {
            const card = evaluateArea(area, row.answers);
            return (
              <section key={area.id} className={`ad-area ${card?.level ?? 'none'}`}>
                <h3><span>{card ? BADGE[card.level] : 'Not finished'}</span>{area.title}</h3>
                <ol>
                  {area.questions.map((q, i) => (
                    <li key={i}><span className="ad-q">{q.q}</span> {answerLabel(q, row.answers[area.id + i]) || <em className="ad-muted">no answer yet</em>}</li>
                  ))}
                </ol>
              </section>
            );
          })}
          {feedback.map(f => (
            <section key={f.feedback.submissionId} className="ad-area none">
              <h3><span>Feedback · {when(f.createdAt)}</span>How GapFinder did for {row.name}</h3>
              <FeedbackAnswers f={f} />
            </section>
          ))}
          <button type="button" className="ad-btn ad-danger ad-wide" onClick={onDelete}>Delete {row.name}’s quiz</button>
        </div>
      </aside>
    </>
  );
}

/** Every answer in one feedback form, as the student saw the choices. */
function FeedbackAnswers({ f }: { f: FeedbackRow }) {
  return (
    <ol>
      {FEEDBACK_QUESTIONS.map(q => {
        const v = feedbackLabel(q.id, f.feedback[q.id]);
        return <li key={q.id}><span className="ad-q">{q.q}</span> {v ? (q.kind === 'scale' ? `${v} of 5` : v) : <em className="ad-muted">no answer</em>}</li>;
      })}
    </ol>
  );
}

function FeedbackSection({ rows, names, onDelete }: { rows: FeedbackRow[]; names: Map<string, string>; onDelete: (f: FeedbackRow) => void }) {
  const avg = rows.length ? rows.reduce((n, r) => n + r.feedback.helpfulness, 0) / rows.length : 0;
  // How many forms picked each choice, for every multiple-choice question.
  const tallies = useMemo(() => FEEDBACK_QUESTIONS.filter(q => q.kind !== 'text').map(q => {
    const counts = new Map<string, number>();
    rows.forEach(r => {
      const v = r.feedback[q.id];
      (Array.isArray(v) ? v : v === null ? [] : [String(v)]).forEach(c => counts.set(c, (counts.get(c) ?? 0) + 1));
    });
    return { q, counts: q.choices.filter(c => c[0] !== 'none').map(c => ({ label: q.kind === 'scale' ? c[0] : c[1], n: counts.get(c[0]) ?? 0 })) };
  }), [rows]);

  return (
    <section className="ad-card">
      <div className="ad-tools">
        <h2>Feedback <span className="ad-muted">({rows.length}{rows.length ? `, helpfulness ${avg.toFixed(1)} of 5` : ''})</span></h2>
        <button type="button" className="ad-btn ad-primary" disabled={!rows.length}
          onClick={() => downloadCsv(feedbackCsv(rows, names), 'gapfinder-feedback')}>Download CSV</button>
      </div>
      {rows.length === 0 ? <p className="ad-muted">No feedback yet. Students are asked for it after their results.</p> : (
        <>
          <dl className="ad-tally">
            {tallies.map(({ q, counts }) => (
              <div key={q.id}>
                <dt>{q.q}</dt>
                <dd>{counts.map(c => <span key={c.label} className={c.n ? '' : 'zero'}>{c.label} <b>{c.n}</b></span>)}</dd>
              </div>
            ))}
          </dl>
          <ul className="ad-fb-list">
            {rows.map(r => {
              const f = r.feedback;
              const who = f.sessionId ? names.get(f.sessionId) : undefined;
              return (
                <li key={f.submissionId}>
                  <div className="ad-fb-head">
                    <b>{who ?? (f.sessionId ? 'Deleted quiz' : 'Unknown student')}</b>
                    <span className="ad-muted">{when(r.createdAt)} · helpful {f.helpfulness} of 5
                      {f.resultsAccurate && ` · results felt right: ${feedbackLabel('resultsAccurate', f.resultsAccurate).toLowerCase()}`}
                      {f.willTryStep && ` · will try a step: ${feedbackLabel('willTryStep', f.willTryStep).toLowerCase()}`}</span>
                    <button type="button" className="ad-btn ad-small ad-danger" onClick={() => onDelete(r)}>Delete</button>
                  </div>
                  {f.improve && <blockquote>{f.improve}</blockquote>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
