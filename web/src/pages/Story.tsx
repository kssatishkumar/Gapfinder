import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PATHWAY_EXAMPLES, STUDENT_RESEARCH, planStory } from '@mbq/shared';
import { BeforeAfterCard, ItemCard, KindSections, Legend, Scenarios, StoryTabs } from '../components/PlanStory';
import { useNarrow } from '../lib/useNarrow';

// Fictional students, one per example in PATHWAY_EXAMPLES (same order). Their answers drive everything below.
const STUDENTS = [
  { name: 'Maya', grade: 'Grade 7', intro: 'Maya is in 7th grade and wants to try game design. So far that means watching videos and playing games at home. People are encouraging, but the nearest club is hard to get to.' },
  { name: 'Theo', grade: 'Grade 8', intro: 'Theo has played basketball on a team for over a year and wants to get better. Lately practice feels stuck, and Theo hasn’t asked anyone what to work on.' },
  { name: 'Priya', grade: 'Grade 11', intro: 'Priya is in 11th grade, works on environmental science projects, and wonders whether it could be a career. Everything Priya knows about the work comes from online, and no one has helped turn that curiosity into a next step.' },
  { name: 'Sam', grade: 'Grade 12', intro: 'Sam is in 12th grade, makes animation projects, and wants to study it in college. Sam has a few college names, but hasn’t compared what they teach, require, or cost.' },
].map((s, i) => ({ ...s, answers: PATHWAY_EXAMPLES[i].answers }));

export function Story() {
  const narrow = useNarrow();
  const [who, setWho] = useState('2');
  const [guess, setGuess] = useState<Record<string, string | 'skip'>>({});
  const student = STUDENTS[Number(who)];
  const story = planStory(student.answers)!;
  const answers = story.items.filter(i => i.kind !== 'new');
  const guessed = guess[who];
  const revealed = guessed !== undefined;
  const picked = answers.find(i => i.id === guessed);
  const behind = answers.filter(i => i.kind === 'help' || i.kind === 'change');

  return <main className="wrap page gap-88 story">
    <section className="story-hero stack gap-22">
      <span className="eyebrow">A GapFinder explainer</span>
      <h1 className="h-hero">How could a student’s plan change?</h1>
      <p className="lead">A plan is made of small parts: what you do, how it’s going, who helps, and what gets in the way. Follow four students through GapFinder and see which parts stay, which get help, which change, and what’s new.</p>
      <div className="row gap-10">
        <a href="#explorer" className="btn btn-primary btn-lg">Jump to the explorer</a>
        <Link to="/gapfinder" className="btn btn-secondary btn-lg">Find your own gaps</Link>
      </div>
      <Legend />
    </section>

    <section className="story-prose stack gap-14">
      <h2>A plan is made out of answers</h2>
      <p>Think of a job as a bundle of everyday tasks. A student’s plan works the same way. Each GapFinder question looks at one part of it: the interest you chose, what you do with it, whether you’re improving, who you can ask, and what makes the next step hard.</p>
      <p>A gap appears where those parts don’t fit together yet, like wanting to test a career without ever having seen the work up close. Closing a gap rarely means starting over. Usually most of the plan stays, a few parts get help, one or two change, and a new step or two appears.</p>
    </section>

    <section id="explorer" className="stack gap-28" style={{ scrollMarginTop: 16 }}>
      <div className="stack gap-10">
        <span className="eyebrow">The explorer</span>
        <h2 className="story-h2">Think of a week in the life of a student</h2>
        <p className="muted story-sub">Choose a student. Their answers are GapFinder’s own examples, and everything below is worked out by the same rules the quiz uses.</p>
      </div>
      <StoryTabs id="student" label="Choose a student" value={who} onChange={setWho} tabs={STUDENTS.map((s, i) => ({ id: String(i), label: s.name, sub: s.grade }))} />

      <div id="student-panel" role="tabpanel" aria-labelledby={`student-tab-${who}`} className="stack gap-36">
        <article className="insight-card">
          <div className="row gap-10"><span className="tag tag-accent-2">{student.grade}</span><span className="insight-index ml-auto">{answers.length} answers</span></div>
          <h2>Meet {student.name}</h2>
          <p>{student.intro}</p>
          <ul className="story-items">{answers.map(i => <ItemCard key={i.id} item={i} showKind={false} />)}</ul>
        </article>

        <article className="insight-card story-guess" aria-live="polite">
          <div className="row gap-10"><span className="tag tag-accent">Your turn</span></div>
          <h2>Guess first: which answer is holding {student.name} back?</h2>
          {!revealed ? <>
            <p>Pick the answer you think points to a gap. Then see what GapFinder found.</p>
            <div className="guess-options">
              {answers.filter(i => i.id !== 'grade').map(i => <button key={i.id} className="guess-option" onClick={() => setGuess(g => ({ ...g, [who]: i.id }))}><strong>{i.short}</strong><span>{i.before}</span></button>)}
            </div>
            <button className="btn btn-ghost self-start" onClick={() => setGuess(g => ({ ...g, [who]: 'skip' }))}>Skip and show me</button>
          </> : <>
            <p className="guess-result">
              {picked ? (picked.kind === 'change' ? <><strong>Spot on.</strong> {picked.short} is the answer that could change and close a gap.</>
                : picked.kind === 'help' ? <><strong>Close.</strong> {picked.short} is part of a gap, but it stays. Another answer is the one that changes.</>
                : <><strong>Not this time.</strong> No gap points to {picked.short}. It stays as it is.</>) : <>Here’s what GapFinder found.</>}
              {' '}{behind.length} of {answers.length} answers are behind {story.gaps.length === 1 ? 'a gap' : `${story.gaps.length} gaps`}: {behind.map(i => i.short).join(', ')}.
            </p>
            <button className="btn btn-ghost self-start" onClick={() => setGuess(g => { const { [who]: _, ...rest } = g; return rest; })}>Guess again</button>
          </>}
        </article>

        {revealed && <>
          <KindSections story={story} name={student.name} />
          <BeforeAfterCard story={story} name={student.name} narrow={narrow} />
          <Scenarios key={who} story={story} name={student.name} narrow={narrow} />
        </>}
      </div>
    </section>

    <section className="story-cta stack gap-14">
      <h2>Now find yours</h2>
      <p>Twelve questions for your stage of school. You’ll see your own plan before and after, split into the same four kinds, with a next step for each gap.</p>
      <Link to="/gapfinder" className="btn btn-primary btn-lg self-start">Start GapFinder</Link>
    </section>

    <section className="story-prose stack gap-14">
      <h2>What this can’t tell you</h2>
      <ul className="story-limits">
        <li>The students are fictional. Their answers are GapFinder’s built-in examples.</li>
        <li>The gaps come from simple rules about how answers fit together, not from AI or a score.</li>
        <li>Scenarios assume a step works. Real progress is slower and less tidy, and that’s fine.</li>
        <li>Nothing here estimates admission chances or says what any college requires.</li>
      </ul>
      <span className="eyebrow">Research behind the questions</span>
      <div className="source-links">{(['interests', 'access', 'support', 'exposure'] as const).map(key => <a key={key} href={STUDENT_RESEARCH[key].url} target="_blank" rel="noopener noreferrer">{STUDENT_RESEARCH[key].name}<span>{STUDENT_RESEARCH[key].theme}</span></a>)}</div>
    </section>
  </main>;
}
