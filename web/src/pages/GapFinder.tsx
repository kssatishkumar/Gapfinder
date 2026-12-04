import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PATHWAY_AREAS as PATTERN_AREAS, COLLEGE_SOURCES, STUDENT_RESEARCH, PATHWAY_EXAMPLES as EXAMPLE_PROFILES, findInsights, fullPlanCode, insightPathCode, choicesMap, choicesMapCode, goalWhatIfCode, planStory, questionsFor, pathwayFor, isPathwayComplete, NAME_MAX, QUESTION_COUNT, TEXT_MAX, RATINGS, type Answers, type Insight, type Question } from '@mbq/shared';
import { useQuiz } from '../lib/quizState';
import { clientId } from '../lib/storage';
import { SHOW_MENTORS } from '../lib/features';
import { api } from '../lib/api';
import { Icon } from '../components/Icon';
import { Mermaid } from '../components/Mermaid';
import { DiagnosticMock } from './DiagnosticMock';
import { useNarrow } from '../lib/useNarrow';
import { BeforeAfterCard, KindSections, Scenarios } from '../components/PlanStory';

type Quiz = ReturnType<typeof useQuiz>;

export function GapFinder() {
  const [params] = useSearchParams();
  return params.get('preview') === '1' ? <DiagnosticMock /> : <LiveGapFinder />;
}

function LiveGapFinder() {
  const quiz = useQuiz();
  const [fb, setFb] = useState<null | 'form' | 'sent'>(null);

  // Keep the view at the top between screens.
  useEffect(() => { window.scrollTo(0, 0); }, [quiz.started, quiz.pos, quiz.done, fb]);

  const answer = (q: Question, id: string) => quiz.update(p => ({ answers: { ...p.answers, [q.id]: id } }));
  const setPos = (i: number) => { setFb(null); quiz.update({ pos: i, started: true }); };
  const restart = () => { setFb(null); quiz.reset(); };

  let body;
  // Older saved progress has no name: ask for it before carrying on.
  if (!quiz.started || !quiz.name.trim()) body = <Intro quiz={quiz} onRestart={restart} />;
  else if (!quiz.done) body = <QuizPaged quiz={quiz} onAnswer={answer} />;
  else if (fb === 'form') body = <FeedbackForm quiz={quiz} onClose={() => setFb(null)} onSent={() => setFb('sent')} />;
  else if (fb === 'sent') body = <FeedbackSent onClose={() => setFb(null)} onRestart={restart} />;
  else body = <Results name={quiz.name.trim()} answers={quiz.answers} onFeedback={() => setFb('form')} onEdit={() => setPos(0)} onRestart={restart} />;

  return <main className="wrap stack gap-28" style={{ paddingTop: 4, paddingBottom: 56 }}>{body}</main>;
}

function Intro({ quiz, onRestart }: { quiz: Quiz; onRestart: () => void }) {
  const hasProgress = quiz.pos > 0;
  const [tried, setTried] = useState(false);
  const hasName = !!quiz.name.trim();
  const start = (e: FormEvent) => {
    e.preventDefault();
    if (!hasName) { setTried(true); document.getElementById('quiz-name')?.focus(); return; }
    quiz.update(p => ({ name: p.name.trim(), started: true }));
  };
  return (
    <section className="grid auto-380" style={{ gap: 48, paddingTop: 20 }}>
      <div className="stack gap-22 mw-600">
        <span className="tag tag-accent-2 self-start" style={{ fontSize: 13, padding: '5px 14px' }}>For students in grades 6–12</span>
        <h1 style={{ margin: 0, fontSize: 'clamp(40px,7vw,58px)' }}>GapFinder</h1>
        <p className="lead">Start with what you do and what you want. Get questions for your stage of school, then find a next step that fits your interests and your life.</p>
        <ol className="steps">
          <li><span className="num" style={{ background: 'var(--color-accent)' }}>1</span><span>Choose your grade. Grades 6–8 explore interests; grades 9–12 connect interests with skills, careers, and college plans.</span></li>
          <li><span className="num" style={{ background: 'var(--color-accent-2)' }}>2</span><span>Discover up to three possible blind spots, with the answers behind each one.</span></li>
        </ol>
        <div className="row gap-8"><span className="tag tag-neutral">{QUESTION_COUNT} questions</span><span className="tag tag-neutral">About 4 minutes</span><span className="tag tag-neutral">No sign-up</span></div>
        <form className="stack gap-14" style={{ marginTop: 4 }} onSubmit={start} noValidate>
          <div className="field mw-560">
            <label htmlFor="quiz-name">Your name</label>
            <input id="quiz-name" className="input" value={quiz.name} maxLength={NAME_MAX} autoComplete="given-name" placeholder="First name is fine"
              aria-invalid={tried && !hasName} aria-describedby={tried && !hasName ? 'quiz-name-err' : undefined}
              onChange={e => { const v = e.target.value; quiz.update({ name: v }); }} style={{ minHeight: 52, fontSize: 16 }} />
            {tried && !hasName && <span id="quiz-name-err" className="small" style={{ color: 'var(--color-accent-800)', fontWeight: 600 }}>Enter your name to start.</span>}
          </div>
          <div className="row gap-10">
            <button type="submit" className="btn btn-primary btn-lg">{hasProgress ? 'Continue where I left off' : 'Find my patterns'}</button>
            {hasProgress && <button type="button" className="btn btn-ghost" style={{ fontSize: 16 }} onClick={onRestart}>Start over</button>}
          </div>
        </form>
        <Link to="/gapfinder?preview=1" className="example-link">See example results</Link>
        <p className="tiny muted" style={{ margin: 0 }}>We save your name and answers to improve GapFinder. Your progress is also kept on this device.</p>
      </div>
      <div className="stack gap-16">
        <div className="pattern-intro-art">
          <span className="eyebrow">A closer look at your experiences</span>
          <h2>There’s more to your story<br />than a checklist.</h2>
          <div className="connection-map" aria-hidden="true"><span>What you notice</span><i /><span>What you try</span><i /><span>What changes</span></div>
          <p>You may already have the experience. The opportunity is noticing what connects it all.</p>
        </div>
        <div className="card source-intro">
          <span className="eyebrow">Built around student research</span>
          {(['interests', 'access', 'exposure'] as const).map(key => <a key={key} href={STUDENT_RESEARCH[key].url} target="_blank" rel="noopener noreferrer"><strong>{key === 'access' ? 'Access' : key === 'exposure' ? 'Direction' : 'Interests'}</strong><span>{STUDENT_RESEARCH[key].theme}</span></a>)}
          <p className="source-note">The research guides our questions. Each suggestion is a possible interpretation of your answers, not a validated admissions score.</p>
        </div>
      </div>
    </section>
  );
}

function TextInput({ q, answers, update }: { q: Question; answers: Answers; update: Quiz['update'] }) {
  if (!q.text) return null;
  return (
    <div className="field">
      <label htmlFor={'text-' + q.id}>{q.text.label} (optional)</label>
      <input id={'text-' + q.id} className="input" value={answers[q.id + '_text'] || ''} maxLength={TEXT_MAX} placeholder={q.text.ph}
        onChange={e => { const v = e.target.value; update(p => ({ answers: { ...p.answers, [q.id + '_text']: v } })); }}
        style={{ minHeight: 52, fontSize: 16 }} />
    </div>
  );
}

function QuizPaged({ quiz, onAnswer }: { quiz: Quiz; onAnswer: (q: Question, id: string) => void }) {
  const q = quiz.questions[quiz.pos];
  const count = quiz.questions.length;
  const prev = () => quiz.update(p => (p.pos === 0 ? { started: false } : { pos: p.pos - 1 }));
  return (
    <section className="stack gap-22 mw-640">
      <div className="row gap-10">
        <button className="btn btn-ghost btn-back" onClick={prev}><Icon name="back" />Back</button>
        <span className="ml-auto small muted">{pathwayFor(quiz.answers) === 'middle' ? 'Middle school' : pathwayFor(quiz.answers) === 'high' ? 'High school' : 'Choose your path'} · Question {quiz.pos + 1}{pathwayFor(quiz.answers) ? ` of ${count}` : ''}</span>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={count} aria-valuenow={quiz.pos}><div style={{ width: Math.round(quiz.pos / count * 100) + '%' }} /></div>
      <div className="stack gap-10">
        <span className="eyebrow">{q.section}</span>
        <h2 className="h-q">{q.title}</h2>
        {q.help && <p className="muted" style={{ margin: 0, fontSize: 15 }}>{q.help}</p>}
      </div>
      {q.source && <details className="prompt-source"><summary>Research behind this question</summary><p>{COLLEGE_SOURCES[q.source].theme} <a href={COLLEGE_SOURCES[q.source].url} target="_blank" rel="noopener noreferrer">Read the source</a>. This question and its choices were written for GapFinder.</p></details>}
      <p className="muted question-hint">Pick the closest fit. There isn’t a “best” option, and you can change your answers.</p>
      <TextInput q={q} answers={quiz.answers} update={quiz.update} />
      <div className="stack gap-10">
        {q.options.map(o => (
          <button key={o.id} className="opt" aria-pressed={quiz.answers[q.id] === o.id} onClick={() => onAnswer(q, o.id)}>
            <span className="opt-check">{quiz.answers[q.id] === o.id && <Icon name="check" size={14} />}</span>
            <span className="opt-label">{o.label}</span>
          </button>
        ))}
      </div>
      <button className="btn btn-primary btn-lg self-start" disabled={!quiz.answers[q.id]} onClick={() => quiz.update({ pos: quiz.pos + 1 })}>{quiz.pos === count - 1 && q.id !== 'grade' ? 'See my next steps' : 'Continue'}</button>
    </section>
  );
}

function ResultsPreview() {
  const [params] = useSearchParams();
  const [profile, setProfile] = useState(params.get('stage') === 'high' ? 2 : 0);
  const [questions, setQuestions] = useState(false);
  const example = EXAMPLE_PROFILES[profile];
  const QUESTIONS = questionsFor(example.answers);
  return <main className="wrap stack gap-28" style={{ paddingBottom: 64 }}>
    <section className="preview-strip">
      <div><span className="eyebrow">Interactive mock · sample answers</span><p>Two school stages. A next step for your goal.</p></div>
      <div className="row gap-8">{EXAMPLE_PROFILES.map((p, i) => <button key={p.name} className="filter" aria-pressed={profile === i} onClick={() => setProfile(i)}>{p.name}</button>)}</div>
      <span className="sample-detail">{example.detail} · Nothing in this preview is saved.</span>
      <div className="row gap-8"><button className="filter" aria-pressed={questions} onClick={() => setQuestions(true)}>Review the questions</button><button className="filter" aria-pressed={!questions} onClick={() => setQuestions(false)}>See sample results</button></div>
    </section>
    {questions ? <section className="stack gap-22"><div className="stack gap-10"><h1 className="h-page">{pathwayFor(example.answers) === 'middle' ? 'Middle school: room to explore.' : 'High school: direction and next steps.'}</h1><p className="lead">{QUESTIONS.length} practical questions about interests, goals, experience, and what gets in the way. Switch profiles to review the other path.</p></div><div className="grid auto-380" style={{ gap: 22 }}>{QUESTIONS.map((q, i) => <article key={q.id} className="insight-card"><span className="eyebrow">Question {i + 1} · {q.section}</span><h2 style={{ fontSize: 24 }}>{q.title}</h2>{q.help && <p className="muted">{q.help}</p>}<ul className="question-options">{q.options.map(o => <li key={o.id}>{o.label}</li>)}</ul>{q.source && <a className="source-note" href={COLLEGE_SOURCES[q.source].url} target="_blank" rel="noopener noreferrer">Research: {COLLEGE_SOURCES[q.source].name}</a>}</article>)}</div><button className="btn btn-primary btn-lg self-start" onClick={() => { setQuestions(false); window.scrollTo(0, 0); }}>See sample results</button></section> : <Results name="Sample student" answers={example.answers} preview onFeedback={() => {}} onEdit={() => {}} onRestart={() => {}} />}
  </main>;
}

type Tab = 'gaps' | 'plan' | 'map' | 'change' | 'choices';
const TABS: { id: Tab; label: (n: number) => string }[] = [
  { id: 'gaps', label: n => `Your gaps (${n})` },
  { id: 'plan', label: () => 'How to close them' },
  { id: 'map', label: () => 'Full plan' },
  { id: 'change', label: () => 'Before & after' },
  { id: 'choices', label: () => 'Choices & what if' },
];
const num = (i: number) => String(i + 1).padStart(2, '0');

/** Results split into what the gaps are and how to close them. Follows the WAI-ARIA tabs pattern (arrow keys move between tabs). */
/** Every answer, which ones point to a gap, and what would change if an answer or the goal were different. */
function ChoicesWhatIf({ answers, narrow, show = true }: { answers: Answers; narrow: boolean; show?: boolean }) {
  const map = choicesMap(answers);
  if (!map) return null;
  return <>
    <p className="lead" style={{ margin: 0 }}>All your answers in one place. {narrow ? 'Answers marked ● are' : 'The darker boxes are'} behind a gap. “What if” shows what one different answer would change. It’s a way to think things through, not a score.</p>
    <article className="insight-card">
      <div className="row gap-10"><span className="tag tag-accent-2">Your choices</span><span className="insight-index ml-auto">{map.gaps.length ? `${map.gaps.length} possible ${map.gaps.length === 1 ? 'gap' : 'gaps'}` : 'No clear gap'}</span></div>
      <h2>What you told us, and what if</h2>
      {show && <Mermaid code={choicesMapCode(map, { compact: narrow })} minHeight={narrow ? 700 : 600} />}
    </article>
    <article className="insight-card">
      <div className="row gap-10"><span className="tag tag-accent">What if</span></div>
      <h2>What if your goal changed?</h2>
      <p>Your other answers stay the same. Each goal brings up different things to work on.</p>
      {show && <Mermaid code={goalWhatIfCode(map, { compact: narrow })} minHeight={300} />}
    </article>
  </>;
}

/** Your plan before and after the suggested steps, the parts that stay, get help, change or are new, and scenarios. */
function BeforeAfter({ answers, narrow, show }: { answers: Answers; narrow: boolean; show: boolean }) {
  const story = planStory(answers);
  if (!story) return null;
  return <>
    <p className="lead" style={{ margin: 0 }}>What your plan could look like if the steps work. Most of it stays as it is. <Link to="/how-plans-change">See how plans change for other students</Link>.</p>
    <BeforeAfterCard story={story} narrow={narrow} show={show} />
    <KindSections story={story} />
    <Scenarios story={story} narrow={narrow} id="your-scenario" show={show} />
  </>;
}

function GapTabs({ answers, insights, middleSchool, narrow }: { answers: Answers; insights: Insight[]; middleSchool: boolean; narrow: boolean }) {
  const [tab, setTab] = useState<Tab>('gaps');
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ gaps: null, plan: null, map: null, change: null, choices: null });
  const select = (t: Tab, focus = false) => { setTab(t); if (focus) tabRefs.current[t]?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    const i = TABS.findIndex(t => t.id === tab);
    const next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    select(TABS[next].id, true);
  };
  // "How to close this gap" opens the plan tab at that gap. It scrolls once the diagrams above it have drawn,
  // so they don't push it down afterwards (or after a short wait, if a diagram never draws).
  const [target, setTarget] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(0);
  const before = target ? insights.findIndex(i => i.id === target) : -1;
  useEffect(() => { if (tab !== 'plan') setDrawn(0); }, [tab]);
  useEffect(() => {
    if (tab !== 'plan' || !target) return;
    const go = () => { document.getElementById('close-' + target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTarget(null); };
    if (drawn > before) { go(); return; }
    const wait = setTimeout(go, 1500);
    return () => clearTimeout(wait);
  }, [tab, target, drawn, before]);

  return <div className="stack gap-22">
    <div className="result-tabs" role="tablist" aria-label="Your results" onKeyDown={onKey}>
      {TABS.map(t => <button key={t.id} ref={el => { tabRefs.current[t.id] = el; }} role="tab" id={'tab-' + t.id} aria-controls={'panel-' + t.id} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className="result-tab" onClick={() => select(t.id)}>{t.label(insights.length)}</button>)}
    </div>

    <div role="tabpanel" id="panel-gaps" aria-labelledby="tab-gaps" hidden={tab !== 'gaps'} className="stack gap-22">
      {insights.map((insight, index) => <article key={insight.id} className="insight-card">
        <div className="row gap-10"><span className="tag tag-accent-2">Possible gap for your goal</span><span className="insight-index ml-auto">{num(index)}</span></div>
        <h2>{insight.title}</h2>
        <p className="insight-observation">{insight.observation}</p>
        <div className="insight-why"><span className="eyebrow">The connection</span><p>{insight.why}</p></div>
        <details className="evidence"><summary>See the {insight.evidence.length} answers behind this</summary><div className="stack gap-14">{insight.evidence.map(e => <div key={e.question}><p className="evidence-question">{e.question}</p><p className="evidence-answer">{e.answer}</p></div>)}</div></details>
        <button className="btn btn-secondary btn-md self-start" onClick={() => { setTarget(insight.id); select('plan'); }}>How to close this gap</button>
      </article>)}
    </div>

    <div role="tabpanel" id="panel-plan" aria-labelledby="tab-plan" hidden={tab !== 'plan'} className="stack gap-22">
      <p className="lead" style={{ margin: 0 }}>{insights.length === 1 ? 'One thing to try. ' : `${insights.length} things to try. Start with whichever fits your week. `}{middleSchool ? 'Small experiments count.' : 'You don’t need to do them all at once.'}</p>
      {insights.map((insight, index) => <article key={insight.id} id={'close-' + insight.id} className="insight-card" style={{ scrollMarginTop: 16 }}>
        <div className="row gap-10"><span className="tag tag-accent">How to close this gap</span><span className="insight-index ml-auto">{num(index)}</span></div>
        <h2>{insight.title}</h2>
        {tab === 'plan' && <Mermaid code={insightPathCode(insight, { compact: narrow })} minHeight={narrow ? 300 : 120} onDone={() => setDrawn(n => n + 1)} />}
        <div className="insight-step"><span className="eyebrow">{middleSchool ? 'One small thing to try' : 'Try this next'}</span><p>{insight.step}</p></div>
        <details className="prompt-source"><summary>Research behind this suggestion</summary><p>{insight.sourceContext}</p><a href={COLLEGE_SOURCES[insight.source].url} target="_blank" rel="noopener noreferrer">Read the research source</a></details>
      </article>)}
    </div>

    <div role="tabpanel" id="panel-map" aria-labelledby="tab-map" hidden={tab !== 'map'} className="stack gap-22">
      <p className="lead" style={{ margin: 0 }}>The whole plan on one page: one gap at a time, then look back. {middleSchool ? 'Go at your own pace.' : 'Move on when a step feels done, not on a deadline.'}</p>
      <article className="insight-card">
        <div className="row gap-10"><span className="tag tag-accent">Your full plan</span><span className="insight-index ml-auto">{insights.length} {insights.length === 1 ? 'step' : 'steps'}</span></div>
        {tab === 'map' && <Mermaid code={fullPlanCode(insights, { compact: narrow, middleSchool })} minHeight={220 + insights.length * (narrow ? 230 : 120)} />}
        <button className="btn btn-secondary btn-md self-start" onClick={() => select('plan')}>See each step in detail</button>
      </article>
    </div>

    <div role="tabpanel" id="panel-change" aria-labelledby="tab-change" hidden={tab !== 'change'} className="stack gap-36">
      <BeforeAfter answers={answers} narrow={narrow} show={tab === 'change'} />
    </div>

    <div role="tabpanel" id="panel-choices" aria-labelledby="tab-choices" hidden={tab !== 'choices'} className="stack gap-22">
      <ChoicesWhatIf answers={answers} narrow={narrow} show={tab === 'choices'} />
    </div>
  </div>;
}

function Results({ name, answers, onFeedback, onEdit, onRestart, preview = false }: { name: string; answers: Answers; onFeedback: () => void; onEdit: () => void; onRestart: () => void; preview?: boolean }) {
  const complete = isPathwayComplete(answers);
  const insights = complete ? findInsights(answers) : [];
  const narrow = useNarrow();
  const middleSchool = Number(answers.grade) < 9;
  const prefix = middleSchool ? 'm' : 'h';
  const goal = questionsFor(answers).find(q => q.id === `${prefix}_goal`)?.options.find(o => o.id === answers[`${prefix}_goal`])?.label;
  const focus = answers[`${prefix}_activity_text`] || questionsFor(answers).find(q => q.id === `${prefix}_activity`)?.options.find(o => o.id === answers[`${prefix}_activity`])?.label;
  return <>
    <section className="results-heading">
      <div className="stack gap-14">
        <span className="eyebrow">{middleSchool ? 'Middle school · exploration' : 'High school · direction'} · {preview ? 'Sample results' : `${name}’s next steps`}</span>
        <h1>{!complete ? 'A little more context first.' : insights.length ? 'A next step that fits you.' : 'Keep following your interests.'}</h1>
        <p>{!complete ? 'Finish the remaining questions so we can connect your answers.' : insights.length ? 'We connected what you do, what you want, and what gets in the way.' : 'Your answers don’t point to a clear gap for your goal right now. You can keep exploring and check in as your goals change.'}</p>
        {complete && <div className="goal-summary"><span><strong>Your focus</strong>{focus}</span><span><strong>You want</strong>{goal}</span></div>}
      </div>
      <div className="results-count"><span>{insights.length.toString().padStart(2, '0')}</span><p>possible {insights.length === 1 ? 'gap' : 'gaps'}<br />for your goal</p></div>
    </section>
    <div className="results-layout">
      <div className="stack gap-22">
        {insights.length > 0 ? <GapTabs answers={answers} insights={insights} middleSchool={middleSchool} narrow={narrow} /> : complete && <div className="stack gap-22"><ChoicesWhatIf answers={answers} narrow={narrow} /></div>}
        {!insights.length && complete && <article className="insight-card"><span className="eyebrow">Keep exploring</span><h2>A useful question to take with you</h2><p>Which recent experience changed what you did next? Try talking it through with someone who knows you. You don’t need to invent a problem or add an activity.</p></article>}
        {preview ? <div className="row gap-10"><Link className="btn btn-primary btn-lg" to="/gapfinder">Try it with my own answers</Link><Link className="btn btn-ghost" to="/">Back to home</Link></div> : <>
          <section className="band" style={{ background: 'var(--color-accent-100)' }}><div className="stack gap-8" style={{ flex: 1 }}><h3 style={{ margin: 0 }}>Does this sound like you?</h3><p style={{ margin: 0 }}>Tell us if a connection helped or missed the mark.</p></div><button className="btn btn-primary" onClick={onFeedback}>Give feedback</button></section>
          <div className="row gap-10"><button className="btn btn-secondary btn-md" onClick={onEdit}>Change my answers</button><button className="btn btn-ghost" onClick={onRestart}>Start over</button>{SHOW_MENTORS && <Link to="/mentors?from=results" className="btn btn-ghost">Talk to a mentor</Link>}</div>
        </>}
      </div>
      <aside className="results-aside stack gap-22">
        <section><span className="eyebrow">A reflection, not a rating</span><h3>You’re more than your answers.</h3><p>These are possible patterns from several answers together. They aren’t college requirements, an admissions score, or a judgment of your potential.</p><p>{middleSchool ? 'In middle school, this is about trying things and noticing what you enjoy. There’s no need to build a college résumé now.' : 'Choose one useful idea. You don’t need to act on every suggestion.'}</p></section>
        <section><span className="eyebrow">Research behind the questions</span><div className="source-links">{(['interests', 'access', 'exposure'] as const).map(key => <a key={key} href={STUDENT_RESEARCH[key].url} target="_blank" rel="noopener noreferrer">{STUDENT_RESEARCH[key].name}<span>Student goals, access, and guidance</span></a>)}</div><p className="source-note">The findings guide what we ask. They don’t establish what every student wants or validate our gap rules.</p></section>
      </aside>
    </div>
  </>;
}

function FeedbackForm({ quiz, onClose, onSent }: { quiz: Quiz; onClose: () => void; onSent: () => void }) {
  const [rating, setRating] = useState<(typeof RATINGS)[number] | null>(null);
  const [useful, setUseful] = useState<string | null>(null);
  const [wrong, setWrong] = useState('');
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    if (!rating) return;
    setBusy(true); setError('');
    try {
      await api.sendFeedback({ clientId, sessionId: quiz.sessionId, rating, useful, wrong, wish });
      onSent();
    } catch {
      setError('Couldn’t send just now. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="stack mw-640" style={{ gap: 26, paddingTop: 4 }}>
      <button className="btn btn-ghost btn-back self-start" onClick={onClose}><Icon name="back" />Back to my results</button>
      <div className="stack gap-8">
        <h1 style={{ margin: 0, fontSize: 'clamp(32px,5.4vw,46px)' }}>Give feedback</h1>
        <p className="muted" style={{ margin: 0, fontSize: 16 }}>GapFinder is still a first version. Your answers help us decide what to fix.</p>
      </div>
      <div className="stack gap-10">
        <h4 style={{ margin: 0 }}>How helpful was GapFinder?</h4>
        <div className="row gap-8">{RATINGS.map(l => <button key={l} className="pill" aria-pressed={rating === l} onClick={() => setRating(l)}>{l}</button>)}</div>
      </div>
      <div className="stack gap-10">
        <h4 style={{ margin: 0 }}>Which part was most useful?</h4>
        <div className="row gap-8">{PATTERN_AREAS.map(a => <button key={a.k} className="pill" aria-pressed={useful === a.k} onClick={() => setUseful(useful === a.k ? null : a.k)}>{a.title}</button>)}</div>
      </div>
      <div className="field"><label htmlFor="fb-wrong">Did anything feel wrong or confusing?</label><textarea id="fb-wrong" className="input" value={wrong} maxLength={2000} onChange={e => setWrong(e.target.value)} placeholder="Optional" style={{ minHeight: 110, borderRadius: 22, fontSize: 15 }} /></div>
      <div className="field"><label htmlFor="fb-wish">What do you wish GapFinder explained?</label><textarea id="fb-wish" className="input" value={wish} maxLength={2000} onChange={e => setWish(e.target.value)} placeholder="Optional" style={{ minHeight: 110, borderRadius: 22, fontSize: 15 }} /></div>
      <div className="row gap-14">
        <button className="btn btn-primary" style={{ fontSize: 16, padding: '13px 26px' }} disabled={!rating || busy} onClick={send}>{busy ? 'Sending…' : 'Send feedback'}</button>
        {!rating && <span className="small muted">Pick how helpful it was to send.</span>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

function FeedbackSent({ onClose, onRestart }: { onClose: () => void; onRestart: () => void }) {
  return (
    <section className="stack gap-18 mw-560" style={{ paddingTop: 40 }}>
      <span style={{ width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--color-accent-2)', color: 'var(--color-bg)' }}><Icon name="check" size={30} /></span>
      <h1 style={{ margin: 0, fontSize: 'clamp(32px,5.4vw,46px)' }}>Thanks for the feedback</h1>
      <p className="muted" style={{ margin: 0, fontSize: 17 }}>It’s saved, and it helps us make GapFinder better for the next student.</p>
      <div className="row gap-10"><button className="btn btn-secondary btn-md" onClick={onClose}>Back to my results</button><button className="btn btn-ghost" style={{ fontSize: 15 }} onClick={onRestart}>Start over</button></div>
    </section>
  );
}
