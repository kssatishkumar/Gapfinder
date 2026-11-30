import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FOLLOWUP_CASES, evaluateFollowup, type FollowupCase } from '@mbq/shared';

export function DiagnosticMock() {
  const [params] = useSearchParams();
  const initial = FOLLOWUP_CASES.find(c=>c.id===params.get('example')) ?? (params.get('stage') === 'high' ? FOLLOWUP_CASES[2] : FOLLOWUP_CASES[0]);
  const [example, setExample] = useState<FollowupCase>(initial);
  const [answers, setAnswers] = useState<number[]>([...initial.sample]);
  const [screen, setScreen] = useState<'result' | 'questions'>('result');
  const [position, setPosition] = useState(0);
  const result = evaluateFollowup(example, answers);
  const select = (next: FollowupCase) => { setExample(next); setAnswers([...next.sample]); setPosition(0); setScreen('result'); window.scrollTo(0,0); };
  const start = () => { setAnswers([]); setPosition(0); setScreen('questions'); window.scrollTo(0,0); };
  const edit = (index:number) => { setPosition(index);setScreen('questions');window.scrollTo(0,0); };
  const current = example.questions[position];

  return <main className="wrap diagnostic-mock">
    {params.get('review') === '1' && <div className="dm-review-link"><Link to="/school-review">Back to the school feedback page</Link><span>Try changing an answer to check the finding.</span></div>}
    <section className="dm-toolbar">
      <div><span className="eyebrow">Interactive concept · fictional student examples</span><p>See what a closer look can reveal.</p></div>
      <div className="dm-stage" aria-label="School stage">
        <button aria-pressed={example.stage==='middle'} onClick={()=>select(FOLLOWUP_CASES[0])}>Middle school <span>Grades 6–8</span></button>
        <button aria-pressed={example.stage==='high'} onClick={()=>select(FOLLOWUP_CASES[2])}>High school <span>Grades 9–12</span></button>
      </div>
    </section>
    <div className="dm-examples"><span>Explore an example</span>{FOLLOWUP_CASES.filter(c=>c.stage===example.stage).map(c=><button className="filter" key={c.id} aria-pressed={c.id===example.id} onClick={()=>select(c)}>{c.label}</button>)}<span className="dm-unsaved">Your changes stay in this preview.</span></div>
    <section className="dm-heading">
      <div><span className="eyebrow">{example.stage==='middle'?'Middle school · discover and try':'High school · test and plan'}</span><h1>{screen==='questions'?'Let’s look a little closer.':'Find the missing link.'}</h1><p>{screen==='questions'?'Three concrete questions about what is happening in this example.':'A useful finding starts with the details of what you do and what you want.'}</p></div>
      <div className="dm-flow" aria-label="Reflection steps"><span>Your context</span><i/><span className={screen==='questions'?'active':''}>A closer look</span><i/><span className={screen==='result'?'active':''}>Your next step</span></div>
    </section>
    <div className="dm-layout">
      <aside className="dm-context">
        <span className="eyebrow">What you already told us</span>
        <div className="dm-person"><span>{example.grade}</span><div><strong>Grade {example.grade}</strong><p>{example.focus}</p></div></div>
        <dl><div><dt>I want to</dt><dd>{example.goal}</dd></div><div><dt>What I do now</dt><dd>{example.context}</dd></div><div><dt>What needs to fit</dt><dd>{example.constraint}</dd></div></dl>
        <p className="source-note">These are sample starting answers. The follow-ups help check what is actually missing.</p>
      </aside>
      {screen==='questions'?<section className="dm-question" aria-live="polite">
        <div className="row gap-14"><span className="eyebrow">A closer look</span><span className="dm-question-count">Question {position+1} of {example.questions.length}</span></div>
        <div className="dm-progress">{example.questions.map((q,i)=><span key={q.title} className={i<=position?'active':''}/>)}</div>
        <h2>{current.title}</h2>
        <p className="muted">Pick what fits. Different answers can change or remove the finding.</p>
        <div className="stack gap-14">{current.options.map((option,i)=><button key={option} className="opt" aria-pressed={answers[position]===i} onClick={()=>setAnswers(previous=>{const next=[...previous];next[position]=i;return next;})}><span className="dm-radio"/><span>{option}</span></button>)}</div>
        <div className="dm-question-actions"><button className="btn btn-ghost" onClick={()=>position>0?setPosition(position-1):setScreen('result')}>{position>0?'Back':'Back to the example'}</button><button className="btn btn-primary btn-lg" disabled={answers[position]===undefined} onClick={()=>{if(position<example.questions.length-1)setPosition(position+1);else {setScreen('result');window.scrollTo(0,0);}}}>{position===example.questions.length-1?'See what connects':'Continue'}</button></div>
      </section>:<section className="dm-results" aria-live="polite">
        <article className="dm-finding">
          <div className="row gap-14"><span className="dm-finding-tag">{result.supported?'A possible gap worth checking':'More context needed'}</span><span className="dm-evidence-label">{result.supported?'Based on 3 connected answers':'A finding is never forced'}</span></div>
          <h2>{result.finding?.title || 'These answers don’t support the same finding.'}</h2>
          <p className="dm-connection">{result.finding?.connection || 'Changing the answers changes what we can reasonably infer. This example needs a more specific account before we suggest a bottleneck.'}</p>
          <div className="dm-first-step"><span className="eyebrow">{result.supported?'One focused next step':'A useful follow-up'}</span><p>{result.finding?.step || result.nextQuestion}</p></div>
          {result.finding && <details className="dm-check"><summary>What could change this finding?</summary><p>{result.finding.check}</p></details>}
        </article>
        <section className="dm-evidence"><div className="row gap-14"><h3>The answers behind the connection</h3><button className="btn btn-ghost" onClick={start}>Try different answers</button></div>{example.questions.map((question,i)=><div key={question.title} className="dm-evidence-row"><span className="dm-answer-marker">{String.fromCharCode(65+i)}</span><div><p>{question.title}</p><strong>{question.options[answers[i]] ?? 'Not answered yet'}</strong></div><button onClick={()=>edit(i)} aria-label={`Change answer to: ${question.title}`}>Change</button></div>)}</section>
      </section>}
    </div>
    <section className="dm-bottom"><div><strong>A possible explanation, grounded in your answers.</strong><p>We check a specific bottleneck before suggesting a next step. This mock shows four examples, not a complete assessment or an admissions prediction.</p></div><Link className="btn btn-secondary" to="/gapfinder">Open the current questionnaire</Link></section>
  </main>;
}
