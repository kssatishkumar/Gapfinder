import { useState } from 'react';
import { Link } from 'react-router-dom';

const PROMPTS = [
  { title: 'Are the questions easy to answer honestly?', detail: 'Would a middle or high school student understand them without trying to guess which answer sounds impressive?' },
  { title: 'Does the finding add something useful?', detail: 'Does connecting several answers reveal a specific issue, or does the result simply repeat what the student already said?' },
  { title: 'Is the next step realistic?', detail: 'Does it fit a student’s age, existing responsibilities, available help, and access to opportunities?' },
  { title: 'What should we change next?', detail: 'Which wording, example, or missing question would you improve first? Is “gap” the right word for students?' },
];
// Preserve notes across in-app demo navigation, without storage or API calls.
let meetingNotes = '';

export function SchoolReview() {
  const [notes, setNotes] = useState(() => meetingNotes);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`My Big Quest — principal feedback\n\n${notes}`);
      setCopied(true); setCopyError(false);
    } catch { setCopyError(true); }
  };
  return <main className="wrap school-review">
    <section className="sr-hero">
      <div className="stack gap-18">
        <span className="eyebrow">My Big Quest · school feedback preview</span>
        <h1>A useful next step starts with understanding the student.</h1>
        <p>GapFinder connects what students do, what they want, and what gets in the way. A few focused follow-ups help check for a specific issue before suggesting a next step.</p>
        <div className="row gap-10"><Link className="btn btn-primary btn-lg" to="/gapfinder?preview=1&example=drawing&review=1">Explore the middle school example</Link><Link className="btn btn-secondary btn-lg" to="/gapfinder?preview=1&example=portfolio&review=1">Explore the high school example</Link></div>
      </div>
      <aside className="sr-ask"><span className="eyebrow">The purpose of this meeting</span><h2>We’d like your feedback.</h2><p>Do the questions and findings feel useful for students? What should we improve?</p><div className="rule"/><p className="sr-status">Working prototype · fictional demo examples</p></aside>
    </section>

    <section className="sr-section">
      <div className="sr-section-heading"><span className="eyebrow">What makes the idea worth discussing</span><h2>Go beyond a checklist.</h2><p>The goal is a connection the student can check, followed by a small action they can try.</p></div>
      <div className="sr-connection">
        <div><span className="eyebrow">The student’s goal</span><h3>“I want my drawings to improve.”</h3><p>They already draw regularly and ask for specific feedback.</p></div>
        <div><span className="eyebrow">The follow-ups reveal</span><h3>Every suggestion goes into a different drawing.</h3><p>They start a new piece and judge progress from memory.</p></div>
        <div><span className="eyebrow">A possible missing step</span><h3>Test one revision on the same piece.</h3><p>Save the original, revise one issue, and compare the versions. Check whether the advice helped.</p></div>
      </div>
    </section>

    <section className="sr-walkthrough sr-section">
      <div><span className="eyebrow">A short walkthrough</span><h2>Try to challenge the finding.</h2><p>Open an example, read the starting context, then select <strong>Try different answers</strong>. Change an answer that supports the result. The mock should withdraw that particular finding and ask for more detail.</p></div>
      <div className="sr-walkthrough-card"><strong>Two stages of school</strong><p>Middle school examples focus on exploring and improving interests. High school examples connect interests with everyday career tasks and preparation for a chosen program.</p><strong>One standard</strong><p>A useful finding should explain a specific mismatch and show the answers behind it.</p></div>
    </section>

    <section className="sr-section">
      <div className="sr-section-heading"><span className="eyebrow">Questions for the principal</span><h2>Where would you make it better?</h2></div>
      <div className="sr-prompts">{PROMPTS.map(p=><article key={p.title}><h3>{p.title}</h3><p>{p.detail}</p></article>)}</div>
    </section>

    <section className="sr-scope sr-section">
      <div><span className="eyebrow">What works today</span><ul><li>Separate 12-question paths for grades 6–8 and 9–12.</li><li>Four interactive examples with three targeted follow-ups each.</li><li>Visible supporting answers, a possible explanation, and a next step.</li><li>Findings that disappear when their supporting answers change.</li></ul></div>
      <div><span className="eyebrow">What we’re still developing</span><ul><li>The detailed follow-ups currently cover four fictional scenarios; they are separate from the general questionnaire.</li><li>The rules are authored interpretations, not a validated assessment or a prediction of college admission.</li><li>We still need feedback on wording, usefulness, and how well the examples reflect students’ lives.</li></ul></div>
    </section>

    <section className="sr-notes sr-section">
      <div className="sr-section-heading"><span className="eyebrow">Keep track during the conversation</span><h2>Feedback notes</h2><p>These notes stay in this page’s memory and clear when it reloads. Copy them if you want to keep them. This review and its fictional demos don’t collect names or responses. The separate student questionnaire currently saves the name and answers supplied there.</p></div>
      <label htmlFor="principal-notes">What seemed useful? What was confusing? What should change first?</label>
      <textarea id="principal-notes" className="input" value={notes} onChange={e=>{meetingNotes=e.target.value;setNotes(e.target.value);setCopied(false);setCopyError(false);}} placeholder="Write feedback here during the meeting…" maxLength={10000}/>
      <div className="row gap-14"><button className="btn btn-secondary" disabled={!notes.trim()} onClick={copy}>Copy notes</button><span role="status">{copied?'Copied. Paste them somewhere you want to keep them.':copyError?'Select the notes and copy them manually.':''}</span></div>
    </section>
  </main>;
}
