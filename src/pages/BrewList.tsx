import { Link } from 'react-router-dom';
import { useData } from '../data';
import { dateTime, memberName, recipeLine, stars } from '../format';
import type { Brew } from '../types';

export default function BrewList({ brews, showBean = true, showMethod = true }: { brews: Brew[]; showBean?: boolean; showMethod?: boolean }) {
  const { beans, methods, members } = useData();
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
                  {dateTime(b.brewed_at)} · {memberName(members, b.brewed_by)}
                </span>
                {b.notes && <span className="muted tiny brew-notes">“{b.notes}”</span>}
              </div>
              {b.rating ? <span className="stars">{stars(b.rating)}</span> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
