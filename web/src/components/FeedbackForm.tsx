import { useEffect, useRef, useState, type FormEvent } from 'react';
import '../styles/feedback.css';
import { buildFeedback, FEEDBACK_QUESTIONS, FEEDBACK_TEXT_MAX, type Card, type FeedbackAnswers } from '@mbq/shared';
import { sendFeedback, type SendResult } from '../lib/feedback';

const EMPTY: FeedbackAnswers = {
  helpfulness: null, questionsClear: null, confusingAreas: [], resultsAccurate: null,
  mostUseful: null, willTryStep: null, length: null, improve: '',
};

/* The post-quiz feedback form, shown over the results. One short question per row, all optional
   except how helpful it was. Sends to POST /api/feedback (see lib/feedback.ts). */
export function FeedbackForm({ cards, sessionId, onClose, onSent }: {
  cards: Card[]; sessionId: string | null; onClose: () => void; onSent: () => void;
}) {
  const [a, setA] = useState<FeedbackAnswers>(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<SendResult | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); last?.focus?.(); };
  }, [onClose]);

  const set = <K extends keyof FeedbackAnswers>(k: K, v: FeedbackAnswers[K]) => setA(prev => ({ ...prev, [k]: v }));
  const toggleArea = (v: string) => setA(prev => {
    const on = prev.confusingAreas.includes(v);
    if (v === 'none') return { ...prev, confusingAreas: on ? [] : ['none'] };
    const rest = prev.confusingAreas.filter(x => x !== 'none' && x !== v);
    return { ...prev, confusingAreas: on ? rest : [...rest, v] };
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (a.helpfulness === null) { setError('Please choose how helpful your results were (1 to 5).'); return; }
    setError(''); setBusy(true);
    try {
      const result = await sendFeedback(buildFeedback(a, cards, { submissionId: crypto.randomUUID(), sessionId }));
      setDone(result);
      onSent();
    } catch {
      setError('Something in the form wasn’t accepted. Please check your answers and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fb-scrim" onClick={onClose}>
      <div className="fb-card" role="dialog" aria-modal="true" aria-labelledby="fb-title" onClick={e => e.stopPropagation()}>
        <button type="button" className="fb-close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="fb-title" tabIndex={-1} ref={titleRef}>{done ? 'Thank you!' : 'How did GapFinder do?'}</h2>

        {done ? (
          <div className="fb-done">
            <p>Your feedback helps us make GapFinder better for other students.</p>
            {done === 'saved-locally' && <p className="fb-hint">We couldn’t reach GapFinder just now, so your feedback is saved on this device and will be sent next time.</p>}
            <button type="button" className="gf-btn gf-primary" onClick={onClose}>Back to my results</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="fb-hint">About 1 minute. Only the first question is required.</p>
            {FEEDBACK_QUESTIONS.map(q => (
              <fieldset key={q.id} className="fb-q">
                <legend>{q.q}{q.required && <span className="fb-req"> *</span>}</legend>
                {q.hint && <p className="fb-hint">{q.hint}</p>}
                {q.kind === 'text' ? (
                  <>
                    <textarea aria-label={q.q} maxLength={FEEDBACK_TEXT_MAX} rows={3} value={a.improve}
                      onChange={e => set('improve', e.target.value)} />
                    <p className="fb-count">{a.improve.length} / {FEEDBACK_TEXT_MAX}</p>
                  </>
                ) : (
                  <div className={q.kind === 'scale' ? 'fb-scale' : 'fb-chips'}>
                    {q.choices.map(([value, label]) => {
                      const checked = q.kind === 'many' ? a.confusingAreas.includes(value)
                        : q.kind === 'scale' ? a.helpfulness === Number(value)
                        : a[q.id as 'questionsClear'] === value;
                      return (
                        <label key={value} className={`fb-chip${checked ? ' on' : ''}`}>
                          <input type={q.kind === 'many' ? 'checkbox' : 'radio'} name={q.id} value={value} checked={checked}
                            onChange={() => {
                              if (q.kind === 'many') toggleArea(value);
                              else if (q.kind === 'scale') set('helpfulness', Number(value));
                              else set(q.id as 'questionsClear', value);
                            }} />
                          {q.kind === 'scale' ? <><span className="fb-num">{value}</span>{label && <span className="fb-cap">{label}</span>}</> : label}
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>
            ))}
            <p className="fb-hint">Your answers are linked to your saved results, so the GapFinder team can see what helped.</p>
            {error && <p className="fb-error" role="alert">{error}</p>}
            <button type="submit" className="gf-btn gf-primary fb-send" disabled={busy}>{busy ? 'Sending…' : 'Send feedback'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
