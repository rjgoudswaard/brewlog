import { Link } from 'react-router-dom';
import { useData } from '../data';
import { dateTime, maatjeName, recipeLine, stars } from '../format';
import type { Brew } from '../types';
import { Photo } from '../components';

export default function BrewList({ brews, showBean = true, showMethod = true }: { brews: Brew[]; showBean?: boolean; showMethod?: boolean }) {
  const { beans, methods, maatjes, recipes } = useData();
  const recipeBrews = new Set(recipes.map((r) => r.brew_id));
  if (brews.length === 0) return <p className="muted small">No brews yet.</p>;

  return (
    <ul className="brew-list">
      {brews.map((b) => {
        const method = methods.find((m) => m.id === b.method_id);
        const bean = beans.find((x) => x.id === b.bean_id);
        const title = [showBean && bean?.name, showMethod && method?.name].filter(Boolean).join(' · ');
        return (
          <li key={b.id}>
            <Link to={`/brews/${b.id}`} className="brew-row">
              <div className="brew-row-main">
                {title && <strong>{title}</strong>}
                <span className="small">{recipeLine(b, method)}</span>
                <span className="muted tiny">
                  {dateTime(b.brewed_at)} · {maatjeName(maatjes, b.brewed_by)}
                </span>
                {b.notes && <span className="muted tiny brew-notes">“{b.notes}”</span>}
              </div>
              <div className="brew-row-side">
                {b.rating ? <span className="stars">{stars(b.rating)}</span> : null}
                {recipeBrews.has(b.id) && <span className="recipe-flag tiny">⭐ Recipe</span>}
                {b.photo_path && <Photo path={b.photo_path} className="thumb small" />}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
