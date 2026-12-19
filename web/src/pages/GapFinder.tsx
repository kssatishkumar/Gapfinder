import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import '../styles/gapfinder.css';
import {
  AREAS, RESOURCES, NAME_MAX, BADGE, COLOR, FLAT, bestAnswer, edgesFor, evaluate, hasAnswer, improveTips, isComplete, pick,
  type Answers, type Card,
} from '@mbq/shared';
import { loadSaved, save, startFresh } from '../lib/gapfinderStore';
import { api } from '../lib/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FeedbackForm } from '../components/FeedbackForm';
import { Summary } from '../components/Summary';
import { flushFeedbackOutbox } from '../lib/feedback';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function GapFinder() {
  const [saved] = useState(loadSaved);
  const [ids, setIds] = useState({ sessionId: saved.sessionId, clientId: saved.clientId });
  const [name, setName] = useState(saved.name);
  const [answers, setAnswers] = useState<Answers>(saved.answers);
  const [showResults, setShowResults] = useState(saved.showResults);
  const [step, setStep] = useState(saved.step);
  const [retakeArea, setRetakeArea] = useState<number | null>(null);
  const [openArea, setOpenArea] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackAsked, setFeedbackAsked] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  // Keep a copy on this device right away...
  useEffect(() => { save({ ...ids, name, answers, step, showResults }); }, [ids, name, answers, step, showResults]);

  // ...and save to the server shortly after each change (one request per pause, not per click).
  const completed = isComplete(answers);
  useEffect(() => {
    if (!name) return;
    setSaveStatus('saving');
    let cancelled = false;
    const t = setTimeout(() => {
      api.saveSession({ id: ids.sessionId, clientId: ids.clientId, name, answers, step, completed })
        .then(() => { if (!cancelled) setSaveStatus('saved'); })
        .catch(() => { if (!cancelled) setSaveStatus('error'); });
    }, 700);
    return () => { cancelled = true; clearTimeout(t); };
  }, [ids, name, answers, step, completed]);

  const cards = useMemo(() => (showResults ? evaluate(answers) : []), [answers, showResults]);

  const closeDrawer = useCallback(() => setOpenArea(null), []);
  const closeFeedback = useCallback(() => setFeedbackOpen(false), []);
  // Feedback that couldn't be sent earlier (offline, server trouble) goes out when the results are shown.
  useEffect(() => { if (showResults) void flushFeedbackOutbox(); }, [showResults]);
  const finishQuiz = () => {
    // Ask for feedback once, the first time the whole quiz is finished (not after a single-area retake),
    // a moment after the results appear so the student sees them first.
    if (retakeArea === null && !feedbackAsked && !feedbackSent) {
      setFeedbackAsked(true);
      setTimeout(() => setFeedbackOpen(true), 1500);
    }
    setRetakeArea(null);
    setShowResults(true);
    window.scrollTo(0, 0);
  };
  const [asking, setAsking] = useState<{ title: string; message: string } | null>(null);
  const restart = () => {
    setAsking(null);
    const s = startFresh();
    setIds({ sessionId: s.sessionId, clientId: s.clientId });
    setName(''); setAnswers({}); setStep(0); setRetakeArea(null); setShowResults(false); setSaveStatus('idle'); setFeedbackOpen(false); setFeedbackSent(false); setFeedbackAsked(false); setShowSummary(false);
    window.scrollTo(0, 0);
  };
  const retake = (areaId: string) => {
    const idx = AREAS.findIndex(a => a.id === areaId);
    setOpenArea(null);
    setRetakeArea(idx);
    setStep(FLAT.findIndex(f => f.areaIndex === idx));
    setShowResults(false);
    setShowSummary(false);
    window.scrollTo(0, 0);
  };

  if (!name) return <div className="gf"><NameStep onStart={n => { setName(n); window.scrollTo(0, 0); }} /></div>;

  return (
    <div className="gf">
      {showResults && showSummary ? (
        <Summary name={name} cards={cards} onBack={() => { setShowSummary(false); window.scrollTo(0, 0); }} onOpen={setOpenArea} />
      ) : showResults ? (
        <Results name={name} cards={cards} saveStatus={saveStatus} onOpen={setOpenArea}
          feedbackSent={feedbackSent} onFeedback={() => setFeedbackOpen(true)} onSummary={() => setShowSummary(true)}
          onRestart={() => setAsking({ title: 'Start a new quiz?', message: 'This clears your answers from this device. Your saved results stay with the GapFinder team.' })} />
      ) : (
        <Quiz
          name={name}
          answers={answers}
          step={step}
          retakeArea={retakeArea}
          saveStatus={saveStatus}
          onPick={(key, a) => setAnswers(prev => ({ ...prev, [key]: a }))}
          onBack={() => setStep(s => Math.max(0, s - 1))}
          onNext={() => setStep(s => s + 1)}
          onFinish={finishQuiz}
          onNotMe={() => setAsking({ title: `Not ${name}?`, message: `This starts a new quiz on this device. ${name}’s saved answers stay with the GapFinder team.` })}
        />
      )}
      {asking && <ConfirmDialog {...asking} confirmLabel="Start a new quiz" onConfirm={restart} onCancel={() => setAsking(null)} />}
      {showResults && openArea && (
        <Drawer card={cards.find(c => c.area.id === openArea)!} onClose={closeDrawer} onRetake={retake} />
      )}
      {showResults && feedbackOpen && (
        <FeedbackForm cards={cards} sessionId={ids.sessionId} onClose={closeFeedback} onSent={() => setFeedbackSent(true)} />
      )}
    </div>
  );
}

/* ===================== NAME ===================== */
function NameStep({ onStart }: { onStart: (name: string) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = value.trim().replace(/\s+/g, ' ');
    if (!n) { setError('Please type your first name.'); return; }
    if (/[@\d]/.test(n)) { setError('Just your first name, please: no email or numbers.'); return; }
    onStart(n);
  };
  return (
    <section className="gf-quiz">
      <form className="gf-qcard" onSubmit={submit} noValidate>
        <p className="gf-qprog">Before you start</p>
        <h1 className="gf-qtext">What’s your first name?</h1>
        <label className="gf-label" htmlFor="gf-name">First name only</label>
        <input id="gf-name" className="gf-input" value={value} autoComplete="given-name" autoFocus maxLength={NAME_MAX}
          aria-invalid={!!error} aria-describedby="gf-name-help gf-name-error"
          onChange={e => { setValue(e.target.value); setError(''); }} />
        <p id="gf-name-error" className="gf-error" role="alert">{error}</p>
        <div className="gf-qnav gf-qnav-end">
          <button type="submit" className="gf-btn gf-primary">Start the quiz</button>
        </div>
        <p id="gf-name-help" className="gf-qnote">
          We save your first name and your answers so the GapFinder team can see how students are doing and help.
          Please don’t type your last name, email, or anything else about you.
        </p>
      </form>
    </section>
  );
}

const SAVE_TEXT: Record<SaveStatus, string> = {
  idle: '', saving: 'Saving…', saved: 'Saved',
  error: 'Couldn’t save to the server. Your answers are still on this device, and we’ll try again with your next answer.',
};

/* ===================== QUIZ ===================== */
function Quiz(props: {
  name: string; answers: Answers; step: number; retakeArea: number | null; saveStatus: SaveStatus;
  onPick: (key: string, a: number | number[]) => void; onBack: () => void; onNext: () => void; onFinish: () => void; onNotMe: () => void;
}) {
  const { answers, step, retakeArea } = props;
  const item = FLAT[step];
  const { q } = item;
  const a = answers[item.key];
  const isLast = step === FLAT.length - 1;
  const lastOfRetake = retakeArea !== null && (isLast || FLAT[step + 1].areaIndex !== retakeArea);
  const finish = isLast || lastOfRetake;
  const ready = hasAnswer(item, answers);

  return (
    <section className="gf-quiz">
      <div className="gf-qcard">
        <p className="gf-qprog">
          Question {step + 1} of {FLAT.length} · {item.area.label} (area {item.areaIndex + 1} of {AREAS.length})
        </p>
        <div className="gf-qbar"><span style={{ width: `${(step / FLAT.length) * 100}%` }} /></div>
        <h1 className="gf-qtext" id="gf-qtext">{q.q}</h1>
        {q.hint && <p className="gf-qhint">{q.hint}</p>}
        <div role={q.multi ? 'group' : 'radiogroup'} aria-labelledby="gf-qtext">
          {q.options.map((opt, i) => {
            const on = q.multi ? Array.isArray(a) && a.includes(i) : a === i;
            return (
              <button key={i} type="button" className="gf-qopt" role={q.multi ? 'checkbox' : 'radio'} aria-checked={on}
                onClick={() => props.onPick(item.key, pick(q, a, i))}>
                {q.multi && <span className="gf-box" aria-hidden="true">{on ? '✓' : ''}</span>}
                {opt.label}
              </button>
            );
          })}
        </div>
        <div className="gf-qnav">
          <button type="button" className="gf-btn" disabled={step === 0} onClick={props.onBack}>Back</button>
          <button type="button" className="gf-btn gf-primary" disabled={!ready}
            onClick={() => (finish ? props.onFinish() : props.onNext())}>
            {finish ? 'See my results' : 'Next'}
          </button>
        </div>
        <p className="gf-qnote">This is not a test. There are no right or wrong answers.</p>
        <p className="gf-qwho">
          <span>Answering as <b>{props.name}</b> · <button type="button" className="gf-link" onClick={props.onNotMe}>Not you?</button></span>
          <span className={`gf-save ${props.saveStatus}`} role="status">{SAVE_TEXT[props.saveStatus]}</span>
        </p>
      </div>
    </section>
  );
}

/* ===================== RESULTS DIAGRAM ===================== */
function Results({ name, cards, saveStatus, onOpen, onRestart, feedbackSent, onFeedback, onSummary }: {
  name: string; cards: Card[]; saveStatus: SaveStatus; onOpen: (id: string) => void; onRestart: () => void;
  feedbackSent: boolean; onFeedback: () => void; onSummary: () => void;
}) {
  const strong = cards.filter(c => c.level === 'strong');
  const partly = cards.filter(c => c.level === 'partly');
  const missing = cards.filter(c => c.level === 'missing');
  const tips = improveTips(cards);
  const shown = tips.slice(0, 4), more = tips.slice(4);

  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const downloadPdf = async () => {
    setPdfBusy(true); setPdfError('');
    try {
      // Loaded only when needed, so the quiz itself stays small.
      const { downloadResultsPdf } = await import('../lib/gapfinderPdf');
      await downloadResultsPdf(cards, name);
    } catch {
      setPdfError('Sorry, the PDF could not be made. Please try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const diagramRef = useRef<HTMLElement>(null);
  const [wires, setWires] = useState('');
  const edges = useMemo(() => edgesFor(cards), [cards]);

  const drawWires = useCallback(() => {
    const diagram = diagramRef.current;
    if (!diagram) return;
    const svg = diagram.querySelector('svg');
    if (!svg || getComputedStyle(svg).display === 'none') { setWires(''); return; }
    const box = diagram.getBoundingClientRect();
    const node = (id: string) => diagram.querySelector<HTMLElement>(`[data-node="${id}"]`);
    const incoming: Record<string, number[]> = {};
    edges.forEach((e, i) => (incoming[e[1]] ||= []).push(i));
    const colors = [...new Set(edges.map(e => e[2]))];
    const defs = colors.map((c, i) =>
      `<marker id="gf-arrow${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`);
    const paths = edges.map((e, idx) => {
      const a = node(e[0]), b = node(e[1]);
      if (!a || !b) return '';
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const list = incoming[e[1]], i = list.indexOf(idx), n = list.length;
      const x1 = ra.right - box.left, y1 = ra.top + ra.height / 2 - box.top, x2 = rb.left - box.left - 4;
      const spread = n > 1 ? Math.min(rb.height - 24, n * 10) : 0;
      const y2 = rb.top - box.top + rb.height / 2 + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
      const dx = Math.max(40, (x2 - x1) * 0.5);
      return `<path d="M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}" fill="none" stroke="${e[2]}" stroke-width="2.6" stroke-linecap="round" opacity=".9" marker-end="url(#gf-arrow${colors.indexOf(e[2])})"/>` +
        `<circle cx="${x1 + 22}" cy="${y1}" r="3" fill="${e[2]}" opacity=".9"/>`;
    });
    setWires(`<defs>${defs.join('')}</defs>${paths.join('')}`);
  }, [edges]);

  useLayoutEffect(() => {
    drawWires();
    const diagram = diagramRef.current;
    if (!diagram) return;
    // Redraw when anything in the diagram changes size (window resize, fonts loading, "+ more" opening).
    const ro = new ResizeObserver(() => drawWires());
    ro.observe(diagram);
    diagram.querySelectorAll('.gf-node').forEach(n => ro.observe(n));
    return () => ro.disconnect();
  }, [drawWires]);

  const openKey = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(id); }
  };
  const seg = (n: number, color: string) => (n ? <span style={{ flex: n, background: color }} /> : null);
  const list = (cs: Card[]) => <ul>{cs.map(c => <li key={c.area.id}>{c.area.title}</li>)}</ul>;

  return (
    <div className="gf-results">
      <header className="gf-top">
        <div>
          <h1>{name}’s GapFinder results</h1>
          <p className="gf-lead">End of middle school. Each line connects your answer to what colleges look for, then to your next steps.</p>
          {saveStatus === 'error' && <p className="gf-error" role="alert">{SAVE_TEXT.error}</p>}
          <p className="gf-feedback-invite">{feedbackSent ? 'Thanks for your feedback!'
            : <>Was this helpful? <button type="button" onClick={onFeedback}>Tell us what to improve</button> (1 minute)</>}</p>
        </div>
        <div className="gf-actions">
          <button type="button" className="gf-btn gf-primary" onClick={onSummary}>My plan and resources</button>
          <button type="button" className="gf-btn" onClick={downloadPdf} disabled={pdfBusy}>
            {pdfBusy ? 'Making your PDF…' : 'Download PDF'}
          </button>
          <button type="button" className="gf-btn" onClick={onFeedback} disabled={feedbackSent}>{feedbackSent ? 'Feedback sent' : 'Give feedback'}</button>
          <button type="button" className="gf-btn" onClick={onRestart}>New quiz</button>
        </div>
        {pdfError && <p className="gf-error" role="alert">{pdfError}</p>}
      </header>

      <main className="gf-diagram" ref={diagramRef}>
        <svg className="gf-wires" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wires }} />
        <div className="gf-node gf-answer gf-grade" data-node="grade">
          <span className="gf-kicker">Your grade</span><span className="gf-value">8th grade</span><span className="gf-chev">›</span>
        </div>
        {cards.map((c, i) => (
          <div key={'a' + c.area.id} className="gf-node gf-answer" role="button" tabIndex={0} data-node={'a-' + c.area.id}
            aria-label={`See how to improve ${c.area.title}`} style={{ '--gf-row': i + 2, '--gf-order': 2 * i + 1 } as CSSProperties}
            onClick={() => onOpen(c.area.id)} onKeyDown={e => openKey(e, c.area.id)}>
            <span className="gf-kicker">You · {c.area.label}</span>
            <span className="gf-value gf-small-value">{c.summary}</span>
            <span className="gf-chev">›</span>
          </div>
        ))}
        {cards.map((c, i) => (
          <article key={'s' + c.area.id} className={`gf-node gf-status ${c.level}`} role="button" tabIndex={0} data-node={'s-' + c.area.id}
            aria-label={`${c.area.title}, ${c.level}. See how to make it green`} style={{ '--gf-row': i + 2, '--gf-order': 2 * i + 2 } as CSSProperties}
            onClick={e => { if (!(e.target as HTMLElement).closest('a')) onOpen(c.area.id); }}
            onKeyDown={e => openKey(e, c.area.id)}>
            <p className="gf-badge">{BADGE[c.level]}</p>
            <h3>{c.area.title}</h3>
            <p className="gf-line">What colleges look for: {c.area.look}</p>
            <p className="gf-line">You: {c.summary}</p>
            <p className="gf-src">{c.area.note} (<a href={c.area.src[1]} target="_blank" rel="noopener">{c.area.src[0]}</a>)</p>
            <p className="gf-open-hint">{c.level === 'strong' ? 'See resources to go further ›' : 'See how to make this green ›'}</p>
          </article>
        ))}

        <div className="gf-col-summary">
          <section className="gf-node gf-summary" data-node="summary">
            <p className="gf-kicker">You vs what colleges look for</p>
            <p className="gf-big">{strong.length} of {cards.length} areas strong</p>
            <div className="gf-segbar">{seg(strong.length, COLOR.strong)}{seg(partly.length, COLOR.partly)}{seg(missing.length, COLOR.missing)}</div>
            <p className="gf-smallnote">{partly.length} partly there · {missing.length} missing · 8th grade</p>
          </section>
          <section className="gf-node gf-panel gf-missing-panel" data-node="missing">
            <h2>What you’re missing</h2>
            {missing.length ? list(missing) : <p>Nothing is missing. Nice work.</p>}
          </section>
          <section className="gf-node gf-panel gf-improve-panel" data-node="improve">
            <h2>How to improve</h2>
            {shown.length ? (
              <>
                <ol>{shown.map(t => <li key={t}>{t}</li>)}</ol>
                {more.length > 0 && (
                  <details>
                    <summary>+ {more.length} more</summary>
                    <ol start={5}>{more.map(t => <li key={t}>{t}</li>)}</ol>
                  </details>
                )}
              </>
            ) : <p>You are strong in every area. Keep it up.</p>}
          </section>
          <section className="gf-node gf-panel gf-strengths-panel" data-node="strengths">
            <h2>Your strengths</h2>
            {strong.length ? list(strong) : <p>Everyone starts somewhere. Try one step above this month.</p>}
          </section>
        </div>
      </main>

      <p className="gf-legend">Teal = strong, amber = partly there, coral = missing. Notes quote college and Washington state pages.
        Rules change every year, so check the links and talk with your counselor.</p>
      <p className="gf-legend">Tip: click any card to see how to make it green.</p>
    </div>
  );
}

/* ===================== "MAKE IT GREEN" PANEL ===================== */
function Drawer({ card, onClose, onRetake }: { card: Card; onClose: () => void; onRetake: (id: string) => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const lastFocus = document.activeElement as HTMLElement | null;
    titleRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); lastFocus?.focus?.(); };
  }, [onClose]);

  const { area } = card;
  const first = card.weak[0];

  return (
    <>
      <div className="gf-scrim" onClick={onClose} />
      <aside className={`gf-drawer ${card.level}`} role="dialog" aria-modal="true" aria-labelledby="gf-ptitle">
        <div className="gf-dhead">
          <p className="gf-badge">{BADGE[card.level]}</p>
          <h2 id="gf-ptitle" tabIndex={-1} ref={titleRef}>{area.title}</h2>
          <p className="gf-look"><strong>What colleges look for:</strong> {area.look}</p>
          <button type="button" className="gf-close" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="gf-dbody">
          {first ? (
            <div className="gf-week"><p className="gf-week-kicker">Start this week</p><p>{first.q.tip}</p></div>
          ) : (
            <div className="gf-week gf-ok-week"><p className="gf-week-kicker">You’re green here</p>
              <p>Keep doing what you’re doing. The resources below can take you further.</p></div>
          )}

          <h3>How to make this green</h3>
          <p className="gf-muted">The card turns green when most of your answers below reach the green answer.</p>
          <ol className="gf-steps">
            {card.qs.map(x => {
              const done = x.score === 2, skipped = x.score === null;
              return (
                <li key={x.q.q} className={`gf-step ${done ? 'done' : skipped ? 'na' : 'todo'}`}>
                  <span className="gf-mark" aria-hidden="true">{done ? '✓' : skipped ? '–' : '→'}</span>
                  <div>
                    <p className="gf-sq">{x.q.q}</p>
                    <p><strong>You:</strong> {x.label}{done && <span className="gf-ok"> Already green</span>}</p>
                    {skipped && <p className="gf-muted">Not counted in your score.</p>}
                    {!done && !skipped && (
                      <>
                        <p><strong>Green answer:</strong> {bestAnswer(x.q)}</p>
                        <p className="gf-tip"><strong>What to do:</strong> {x.q.tip}</p>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          <h3>Resources from colleges, experts, and college students</h3>
          <ul className="gf-res">
            {(RESOURCES[area.id] || []).map(x => (
              <li key={x.url}>
                <a href={x.url} target="_blank" rel="noopener">
                  <span className="gf-rname">{x.name} ↗</span>
                  <span className="gf-rby">{x.by}</span>
                  <span className="gf-rwhy">{x.why}</span>
                </a>
              </li>
            ))}
          </ul>
          <button type="button" className="gf-retake" onClick={() => onRetake(area.id)}>I’ve worked on this. Update my answers</button>
        </div>
      </aside>
    </>
  );
}
