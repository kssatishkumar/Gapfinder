import { useEffect } from 'react';
import '../styles/summary.css';
import { BADGE, COLOR, RESOURCES, type Card } from '@mbq/shared';

const RANK = { missing: 0, partly: 1, strong: 2 } as const;
const avg = (c: Card) => {
  const s = c.qs.filter(x => x.score !== null);
  return s.length ? s.reduce((t, x) => t + (x.score ?? 0), 0) / s.length : 1;
};

/** Plain-language summary: what to do first, then each area's next steps and resources. */
export function Summary({ name, cards, onBack, onOpen }: { name: string; cards: Card[]; onBack: () => void; onOpen: (areaId: string) => void }) {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const ordered = [...cards].sort((a, b) => RANK[a.level] - RANK[b.level] || avg(a) - avg(b));
  const need = ordered.filter(c => c.level !== 'strong');
  const strong = ordered.filter(c => c.level === 'strong');
  const focus = need.slice(0, 3);
  const n = (l: Card['level']) => cards.filter(c => c.level === l).length;
  const seg = (k: number, color: string) => (k ? <span style={{ flex: k, background: color }} /> : null);

  return (
    <div className="sm">
      <header className="sm-top">
        <div>
          <h1>{name}’s plan to get ready</h1>
          <p className="sm-lead">What your answers show, what to do next, and where to learn more.</p>
        </div>
        <button type="button" className="gf-btn" onClick={onBack}>‹ Back to my results</button>
      </header>

      <section className="sm-node sm-summary">
        <p className="sm-kicker">Your results at a glance</p>
        <p className="sm-big">{n('strong')} of {cards.length} areas strong</p>
        <div className="sm-segbar">{seg(n('strong'), COLOR.strong)}{seg(n('partly'), COLOR.partly)}{seg(n('missing'), COLOR.missing)}</div>
        <p className="sm-note">{n('partly')} partly there · {n('missing')} missing · 8th grade</p>
        <p className="sm-text">
          {strong.length > 0 && <>You’re doing well in <b>{strong.map(c => c.area.label).join(', ')}</b>. </>}
          {need.length > 0
            ? <>The best places to grow next: <b>{focus.map(c => c.area.label).join(', ')}</b>.</>
            : <>You’re strong in every area. The links below can take you further.</>}
        </p>
      </section>

      {focus.length > 0 && (
        <section className="sm-start">
          <h2>Start here</h2>
          <ol>
            {focus.map(c => (
              <li key={c.area.id}>
                <span className="sm-start-area">{c.area.label}</span>
                <span>{c.weak[0]?.q.tip}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <h2 className="sm-h2">{need.length ? 'Your next steps, area by area' : 'Your areas'}</h2>
      <div className="sm-grid">
        {[...need, ...strong].map(c => {
          const tips = c.weak.slice(0, 3).map(w => w.q.tip);
          const res = (RESOURCES[c.area.id] || []).slice(0, c.level === 'strong' ? 2 : 3);
          return (
            <article key={c.area.id} className={`sm-node sm-area ${c.level}`}>
              <p className="sm-badge">{BADGE[c.level]}</p>
              <h3>{c.area.title}</h3>
              <p className="sm-look"><b>What colleges look for:</b> {c.area.look}</p>
              <h4>{c.level === 'strong' ? 'Keep it going' : 'What you can do'}</h4>
              {tips.length
                ? <ol>{tips.map(t => <li key={t}>{t}</li>)}</ol>
                : <p className="sm-text">You’re green here. Keep doing what you’re doing.</p>}
              <h4>Resources</h4>
              <ul className="sm-res">
                {res.map(x => (
                  <li key={x.url}>
                    <a href={x.url} target="_blank" rel="noopener"><span className="sm-rname">{x.name} ↗</span><span className="sm-rby">{x.by}</span></a>
                    <span className="sm-rwhy">{x.why}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="sm-more" onClick={() => onOpen(c.area.id)}>All steps and resources ›</button>
            </article>
          );
        })}
      </div>
      <p className="sm-foot">Notes quote college and Washington state pages. Rules change every year, so check the links and talk with your counselor.</p>
    </div>
  );
}
