import { Link, useParams } from 'react-router-dom';
import { useData } from '../data';
import { average, maatjeName, relativeDate } from '../format';
import BrewList from './BrewList';
import { Photo, ScopeToggle } from '../components';

export default function BeanDetail() {
  const { beanId } = useParams();
  const { beans, brews, methods, maatjes, recipeFor } = useData();
  const bean = beans.find((b) => b.id === beanId);

  if (!bean) return <NotFound what="bean" />;

  const beanBrews = brews.filter((b) => b.bean_id === bean.id);
  const avg = average(beanBrews.map((b) => b.rating));
  const byPerson = maatjes
    .map((m) => ({ name: m.display_name, count: beanBrews.filter((b) => b.brewed_by.toLowerCase() === m.email.toLowerCase()).length }))
    .filter((p) => p.count > 0);

  const methodRows = methods
    .map((m) => {
      const mb = beanBrews.filter((b) => b.method_id === m.id);
      return { method: m, count: mb.length, last: mb[0]?.brewed_at, avg: average(mb.map((b) => b.rating)) };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);

  const details: [string, string | null][] = [
    ['Roaster', bean.roaster],
    ['Origin', bean.origin],
    ['Process', bean.process],
    ['Roast', bean.roast_level],
  ];

  return (
    <div className="page">
      <Link to="/" className="back">‹ Beans</Link>
      <header className="page-header">
        <div>
          <h1>{bean.name}</h1>
          {bean.archived && <span className="chip">Finished</span>}
        </div>
        <Link to={`/beans/${bean.id}/edit`} className="btn">Edit</Link>
      </header>

      {bean.photo_path && <Photo path={bean.photo_path} className="hero" alt={bean.name} />}

      {details.some(([, v]) => v) && (
        <dl className="details">
          {details.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}
      {bean.notes && <p className="notes">{bean.notes}</p>}

      <ScopeToggle />
      <div className="stats">
        <div><span className="big-number">{beanBrews.length}</span><span className="muted tiny">brews</span></div>
        <div><span className="big-number">{avg ? avg.toFixed(1) : '–'}</span><span className="muted tiny">avg ★</span></div>
        <div><span className="big-number">{beanBrews[0] ? relativeDate(beanBrews[0].brewed_at) : '–'}</span><span className="muted tiny">last brew</span></div>
      </div>
      {byPerson.length > 0 && (
        <p className="muted small center-text">{byPerson.map((p) => `${p.name} ${p.count}×`).join(' · ')}</p>
      )}

      <Link to={`/log?bean=${bean.id}`} className="btn primary block">☕ Log a brew with this bean</Link>

      <h2 className="section-title">Brew methods</h2>
      {methodRows.length === 0 ? (
        <p className="muted small">Not brewed yet.</p>
      ) : (
        <ul className="card-list">
          {methodRows.map(({ method, count, last, avg: mAvg }) => (
            <li key={method.id}>
              <Link to={`/beans/${bean.id}/methods/${method.id}`} className="card row-card">
                <div>
                  <strong>{method.name}{recipeFor(bean.id, method.id) && <span className="recipe-star" title="Has a recipe"> ⭐</span>}</strong>
                  <p className="muted tiny">
                    {last && `last ${relativeDate(last)}`}
                    {mAvg ? ` · ${mAvg.toFixed(1)} ★` : ''}
                  </p>
                </div>
                <span className="count-pill">{count}×</span>
                <span className="chevron" aria-hidden>›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {beanBrews.length > 0 && (
        <>
          <h2 className="section-title">Recent brews</h2>
          <BrewList brews={beanBrews.slice(0, 5)} showBean={false} />
        </>
      )}
      {bean.created_by && <p className="muted tiny center-text">Added by {maatjeName(maatjes, bean.created_by)}</p>}
    </div>
  );
}

export function NotFound({ what }: { what: string }) {
  return (
    <div className="page">
      <Link to="/" className="back">‹ Beans</Link>
      <p className="muted">This {what} doesn't exist (anymore).</p>
    </div>
  );
}
