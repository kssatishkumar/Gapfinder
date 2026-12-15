import { Link } from 'react-router-dom';
import '../styles/home.css';
import { AREAS } from '@mbq/shared';
import { FLAT } from '@mbq/shared';
import { savedState } from '../lib/gapfinderStore';

const STEPS = [
  { n: '1', title: 'Answer 24 quick questions', body: 'About your classes, activities, helping others, reading and writing, teachers, study habits, plans, and paying for college.' },
  { n: '2', title: 'See your gap map', body: 'Each area turns teal (strong), amber (partly there), or coral (missing), next to what colleges say they look for.' },
  { n: '3', title: 'Make it green', body: 'Click any area for small steps to start this week, plus resources from colleges, experts, and college students.' },
];

const SOURCES = ['UW', 'Stanford', 'Harvard', 'Yale', 'MIT', 'Washington OSPI', 'WSAC (College Bound)'];

export function Home() {
  const { state, name } = savedState();
  const cta = state === 'done' ? 'See my results' : state === 'in-progress' ? 'Continue GapFinder' : 'Start GapFinder';

  return (
    <main className="hm">
      <section className="hm-hero">
        <div className="hm-hero-text">
          <span className="hm-pill">For students finishing middle school in Washington</span>
          <h1>Find the gaps in your college prep while there’s still time to fix them.</h1>
          <p className="hm-lead">
            GapFinder compares what you do now with what colleges say they look for, then shows you the next small step for each area.
            It takes about 5 minutes.
          </p>
          <div className="hm-cta">
            <Link to="/gapfinder" className="hm-btn hm-primary">{cta}</Link>
            {state !== 'none' && <span className="hm-saved">Welcome back{name ? `, ${name}` : ''}. Your answers are saved.</span>}
          </div>
          <p className="hm-note">This is not a test. There are no right or wrong answers, and no sign-up: just your first name.</p>
        </div>

        {/* A small, static preview of the results diagram */}
        <div className="hm-preview" aria-hidden="true">
          <div className="hm-pv-row">
            <div className="hm-pv-answer"><b>You · Activities</b><span>Arts · 5+ hrs/week · 2+ years</span></div>
            <span className="hm-pv-wire teal" />
            <div className="hm-pv-status strong"><b>✓ Strong</b><span>Activities you go deep in</span></div>
          </div>
          <div className="hm-pv-row">
            <div className="hm-pv-answer"><b>You · Study habits</b><span>Night before · No set time</span></div>
            <span className="hm-pv-wire amber" />
            <div className="hm-pv-status partly"><b>◐ Partly there</b><span>A study routine</span></div>
          </div>
          <div className="hm-pv-row">
            <div className="hm-pv-answer"><b>You · Plans and future</b><span>No plan yet · No careers yet</span></div>
            <span className="hm-pv-wire coral" />
            <div className="hm-pv-status missing"><b>● Missing</b><span>Your plans for the future</span></div>
          </div>
          <div className="hm-pv-week"><b>Start this week</b><span>Ask your counselor for your SchooLinks login and take the career interest survey.</span></div>
        </div>
      </section>

      <section className="hm-section">
        <h2>How it works</h2>
        <ol className="hm-steps">
          {STEPS.map(s => (
            <li key={s.n} className="hm-card">
              <span className="hm-num" aria-hidden="true">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="hm-section">
        <h2>The {AREAS.length} areas it checks</h2>
        <ul className="hm-areas">
          {AREAS.map(a => (
            <li key={a.id} className="hm-card hm-area">
              <span className="hm-kicker">{a.label}</span>
              <b>{a.title}</b>
              <span className="hm-look">{a.look}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="hm-section hm-trust">
        <div className="hm-card">
          <h3>Where the advice comes from</h3>
          <p>Every note quotes a real college or Washington state page, and every resource is linked so you can check it:</p>
          <p className="hm-sources">{SOURCES.join(' · ')}</p>
          <p className="hm-muted">No invented statistics, and no guesses about your chances of getting in. Rules change every year, so talk with your counselor too.</p>
        </div>
        <div className="hm-card">
          <h3>What we save</h3>
          <p>There’s no account. We ask for your first name only, and save it with your {FLAT.length} answers so the GapFinder team
            can see how students are doing and help. You can stop and come back later on the same device.
            When you’re done, download your results as a PDF to share with family or your counselor.</p>
          <Link to="/gapfinder" className="hm-btn hm-primary">{cta}</Link>
        </div>
      </section>
    </main>
  );
}
