import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data';
import { ratio, recipeLine } from '../format';
import type { Bean, Recipe } from '../types';
import { Photo } from '../components';
import { MoesSleeping } from '../moes/Moes';

export default function Recipes() {
  const { beans, recipes, methods } = useData();
  const [showFinished, setShowFinished] = useState(false);

  const groups = beans
    .map((bean) => ({
      bean,
      list: recipes
        .filter((r) => r.bean_id === bean.id)
        .sort((a, b) => (methods.find((m) => m.id === a.method_id)?.sort_order ?? 0) - (methods.find((m) => m.id === b.method_id)?.sort_order ?? 0)),
    }))
    .filter((g) => g.list.length > 0);
  const active = groups.filter((g) => !g.bean.archived);
  const finished = groups.filter((g) => g.bean.archived);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Recipes</h1>
          <span className="muted small">How you make each coffee best</span>
        </div>
      </header>

      {recipes.length === 0 ? (
        <div className="empty">
          <MoesSleeping />
          <p>No recipes yet.</p>
          <p className="muted small">
            Made a really good one? Open the brew and tick <b>⭐ Make this the recipe</b>. Next time, Log brew fills it in for you.
          </p>
          <Link to="/brews" className="btn primary">Go to brews</Link>
        </div>
      ) : (
        <>
          {active.length === 0 && <p className="muted small">All recipes are for finished beans.</p>}
          {active.map((g) => <BeanRecipes key={g.bean.id} {...g} />)}
          {finished.length > 0 && (
            <button className="btn link block" onClick={() => setShowFinished((s) => !s)}>
              {showFinished ? 'Hide finished beans' : `Show ${finished.length} finished ${finished.length === 1 ? 'bean' : 'beans'}`}
            </button>
          )}
          {showFinished && finished.map((g) => <BeanRecipes key={g.bean.id} {...g} />)}
        </>
      )}
    </div>
  );
}

function BeanRecipes({ bean, list }: { bean: Bean; list: Recipe[] }) {
  const { methods } = useData();
  return (
    <section className={`card recipe-group${bean.archived ? ' archived' : ''}`}>
      <Link to={`/beans/${bean.id}`} className="recipe-group-head">
        {bean.photo_path && <Photo path={bean.photo_path} className="thumb small" />}
        <div>
          <h2>{bean.name}</h2>
          {(bean.roaster || bean.archived) && (
            <p className="muted tiny">{[bean.roaster, bean.archived && 'Finished'].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <span className="chevron" aria-hidden>›</span>
      </Link>
      <ul className="recipe-rows">
        {list.map((r) => {
          const method = methods.find((m) => m.id === r.method_id);
          return (
            <li key={r.id}>
              <Link to={`/recipes/${r.id}`} className="recipe-row">
                <span className="recipe-method">{method?.name ?? 'Method'}</span>
                <strong className="small">{recipeLine(r, method)}</strong>
                {(ratio(r) || r.notes) && (
                  <span className="muted tiny">{[ratio(r), r.notes && `“${r.notes}”`].filter(Boolean).join(' · ')}</span>
                )}
              </Link>
              <Link to={`/log?bean=${bean.id}&method=${r.method_id}`} className="btn small" aria-label={`Brew ${bean.name} ${method?.name ?? ''}`}>Brew</Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
