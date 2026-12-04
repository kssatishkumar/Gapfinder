// Shared pieces of the "how a plan changes" view: the /how-plans-change explainer uses them for example students,
// and the results page uses them for the student's own answers. `name` is the student's name; leave it out for "you".
import { useRef, useState, type KeyboardEvent } from 'react';
import { KINDS, beforeAfterCode, scenarioCode, type Kind, type PlanStory, type ScenarioId, type StoryItem } from '@mbq/shared';
import { Mermaid } from './Mermaid';

const voice = (name?: string) => name ? { poss: `${name}’s`, Subj: name, obj: name } : { poss: 'your', Subj: 'You', obj: 'you' };

const SECTION: Record<Kind, { title: string; text: (name?: string) => string }> = {
  keep: { title: 'Some things stay the same', text: n => `Most of ${voice(n).poss} plan is fine as it is. No gap points to these answers, so nothing here needs to change.` },
  help: { title: 'Some things get help', text: n => `These answers are part of a gap, but they aren’t the problem. ${voice(n).Subj} ${n ? 'keeps' : 'keep'} them, and a new step supports them.` },
  change: { title: 'Some things change', text: n => `If a step works, these answers could change. That is what closes a gap for ${voice(n).obj}.` },
  new: { title: 'And new steps appear', text: n => `These weren’t in ${voice(n).poss} plan before. Each one comes from a gap.` },
};

export function Legend() {
  return <ul className="kind-legend" aria-label="Key">
    {KINDS.map(k => <li key={k.kind}><span className={'kind-swatch kind-' + k.kind} aria-hidden="true" /><span><strong>{k.label}</strong>{k.text}</span></li>)}
  </ul>;
}

/** Tabs following the WAI-ARIA pattern: arrow keys, Home and End move between them. */
export function StoryTabs<T extends string>({ label, tabs, value, onChange, id }: { label: string; tabs: { id: T; label: string; sub?: string }[]; value: T; onChange: (t: T) => void; id: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onKey = (e: KeyboardEvent) => {
    const i = tabs.findIndex(t => t.id === value);
    const n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (n < 0) return;
    e.preventDefault();
    onChange(tabs[n].id);
    refs.current[tabs[n].id]?.focus();
  };
  return <div className="story-tabs" role="tablist" aria-label={label} onKeyDown={onKey}>
    {tabs.map(t => <button key={t.id} ref={el => { refs.current[t.id] = el; }} role="tab" id={`${id}-tab-${t.id}`} aria-controls={`${id}-panel`} aria-selected={value === t.id} tabIndex={value === t.id ? 0 : -1} className="story-tab" onClick={() => onChange(t.id)}>
      <strong>{t.label}</strong>{t.sub && <span>{t.sub}</span>}
    </button>)}
  </div>;
}

export function ItemCard({ item, showKind }: { item: StoryItem; showKind: boolean }) {
  const kind = KINDS.find(k => k.kind === item.kind)!;
  return <li className={'story-item' + (showKind ? ' kind-' + item.kind : '')}>
    {showKind && <span className={'tag kind-tag kind-' + item.kind}>{kind.label}</span>}
    <span className="story-item-label">{item.short}</span>
    {item.kind === 'change' && showKind
      ? <span className="story-item-answer"><s>{item.before}</s><span aria-hidden="true"> → </span><span className="sr-only">could become </span>{item.after}</span>
      : <span className="story-item-answer">{item.kind === 'new' ? item.after : item.before}</span>}
    {showKind && item.kind !== 'keep' && item.gaps.length > 0 && <span className="story-item-gap">Gap: {item.gaps.join(' · ')}</span>}
  </li>;
}

/** One section per kind, listing the answers (and new steps) of that kind. */
export function KindSections({ story, name }: { story: PlanStory; name?: string }) {
  return <div className="story-kinds">
    {KINDS.map(k => {
      const items = story.items.filter(i => i.kind === k.kind);
      if (!items.length) return null;
      return <section key={k.kind} className="story-kind stack gap-14">
        <h3><span className={'kind-swatch kind-' + k.kind} aria-hidden="true" />{SECTION[k.kind].title}</h3>
        <p className="muted">{SECTION[k.kind].text(name)}</p>
        <ul className="story-items">{items.map(i => <ItemCard key={i.id} item={i} showKind />)}</ul>
      </section>;
    })}
  </div>;
}

/** The before → after diagram in a card. `show` false skips drawing it (e.g. while its tab is hidden). */
export function BeforeAfterCard({ story, name, narrow, show = true }: { story: PlanStory; name?: string; narrow: boolean; show?: boolean }) {
  const v = voice(name);
  const moving = story.items.filter(i => i.kind !== 'keep').length;
  return <article className="insight-card">
    <div className="row gap-10"><span className="tag tag-accent-2">The result</span><span className="insight-index ml-auto">{moving} of {story.items.length} parts move</span></div>
    <h2>{name ? `${v.poss} plan changes, but most of it stays` : 'Your plan changes, but most of it stays'}</h2>
    <p>The left side is {v.poss} plan today. The right side is the same plan after trying the suggested {story.gaps.length === 1 ? 'step' : 'steps'}.</p>
    <Legend />
    {show && <Mermaid code={beforeAfterCode(story, { compact: narrow })} minHeight={narrow ? 700 : 360} />}
  </article>;
}

/** Scenario tabs: nothing changes, one small step, every step. */
export function Scenarios({ story, name, narrow, id = 'scenario', show = true }: { story: PlanStory; name?: string; narrow: boolean; id?: string; show?: boolean }) {
  const [scenario, setScenario] = useState<ScenarioId>('one');
  const current = story.scenarios.find(s => s.id === scenario) ?? story.scenarios[story.scenarios.length - 1];
  return <section className="stack gap-22">
    <div className="stack gap-10">
      <span className="eyebrow">Scenarios</span>
      <h2 className="story-h2">There are many possible futures</h2>
      <p className="muted story-sub">Nothing here is a prediction. Each scenario changes {voice(name).poss} answers as if a step worked, then runs the gap rules again.</p>
    </div>
    <StoryTabs id={id} label="Choose a scenario" value={current.id} onChange={setScenario} tabs={story.scenarios.map(s => ({ id: s.id, label: s.label }))} />
    <article id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${current.id}`} className="insight-card">
      <p>{current.text}</p>
      <div className="story-stats">
        <div><span>{current.closed.length}<small> of {current.closed.length + current.open.length}</small></span><p>possible gaps closed</p></div>
        <div><span>{current.changed.length}</span><p>{current.changed.length === 1 ? 'answer changes' : 'answers change'}</p></div>
        <div><span>{current.opened.length}</span><p>{current.opened.length === 1 ? 'new gap comes up' : 'new gaps come up'}</p></div>
      </div>
      {show && <Mermaid code={scenarioCode(current, { compact: narrow })} minHeight={narrow ? 420 : 180} />}
      {current.opened.length > 0 && <p className="muted">Closing one gap can uncover the next. That’s normal: it means the plan moved forward.</p>}
    </article>
  </section>;
}
