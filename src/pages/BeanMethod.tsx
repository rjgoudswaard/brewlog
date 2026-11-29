import { Link, useParams } from 'react-router-dom';
import { useData } from '../data';
import { average, ratio, recipeKey, recipeLine, relativeDate, stars } from '../format';
import type { Brew } from '../types';
import BrewList from './BrewList';
import { NotFound } from './BeanDetail';
import { ScopeToggle } from '../components';

export default function BeanMethod() {
  const { beanId, methodId } = useParams();
  const { beans, brews, methods } = useData();
  const bean = beans.find((b) => b.id === beanId);
  const method = methods.find((m) => m.id === methodId);
  if (!bean || !method) return <NotFound what="page" />;

  const list = brews.filter((b) => b.bean_id === bean.id && b.method_id === method.id);

  // Group brews that used the same dose / water / grind / temperature.
  const groups = new Map<string, Brew[]>();
  for (const b of list) {
    const k = recipeKey(b);
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  const recipes = [...groups.values()]
    .map((g) => ({ latest: g[0], count: g.length, avg: average(g.map((b) => b.rating)) }))
    .sort((a, b) => b.count - a.count || b.latest.brewed_at.localeCompare(a.latest.brewed_at));

  const best = [...list].filter((b) => b.rating).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];

  return (
    <div className="page">
      <Link to={`/beans/${bean.id}`} className="back">‹ {bean.name}</Link>
      <header className="page-header">
        <div>
          <h1>{method.name}</h1>
          <p className="muted small">{bean.name} · {list.length} {list.length === 1 ? 'brew' : 'brews'}</p>
        </div>
      </header>

      <ScopeToggle />
      <Link to={`/log?bean=${bean.id}&method=${method.id}`} className="btn primary block">☕ Log a {method.name.toLowerCase()} brew</Link>

      {best && (
        <div className="card highlight">
          <span className="tiny muted">Best rated</span>
          <strong>{recipeLine(best, method)}</strong>
          <span className="small">{stars(best.rating)} · {relativeDate(best.brewed_at)}</span>
        </div>
      )}

      <h2 className="section-title">Recipes</h2>
      <ul className="card-list">
        {recipes.map(({ latest, count, avg }) => (
          <li key={latest.id} className="card recipe-card">
            <div className="recipe-head">
              <strong>{recipeLine(latest, method)}</strong>
              <span className="count-pill">{count}×</span>
            </div>
            <p className="muted tiny">
              {ratio(latest) && `${ratio(latest)} · `}last {relativeDate(latest.brewed_at)}
              {avg ? ` · ${avg.toFixed(1)} ★` : ''}
            </p>
            <Link to={`/log?from=${latest.id}`} className="btn small">Brew this again</Link>
          </li>
        ))}
      </ul>

      <h2 className="section-title">All brews</h2>
      <BrewList brews={list} showBean={false} showMethod={false} />
    </div>
  );
}
