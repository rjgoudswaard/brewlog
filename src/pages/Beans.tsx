import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data';
import { relativeDate } from '../format';
import { Photo, ScopeToggle } from '../components';
import { MoesSleeping } from '../moes/Moes';

export default function BeansPage() {
  const { beans, brews, methods } = useData();
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return beans
      .filter((b) => showArchived || !b.archived)
      .filter((b) => !q || [b.name, b.roaster, b.origin, b.process].some((v) => v?.toLowerCase().includes(q)))
      .map((bean) => {
        const beanBrews = brews.filter((br) => br.bean_id === bean.id);
        const methodIds = [...new Set(beanBrews.map((br) => br.method_id))];
        return {
          bean,
          count: beanBrews.length,
          last: beanBrews[0]?.brewed_at ?? null,
          methodNames: methodIds.map((id) => methods.find((m) => m.id === id)?.name).filter(Boolean) as string[],
        };
      })
      .sort((a, b) => (b.last ?? b.bean.created_at).localeCompare(a.last ?? a.bean.created_at));
  }, [beans, brews, methods, query, showArchived]);

  const archivedCount = beans.filter((b) => b.archived).length;

  return (
    <div className="page">
      <header className="page-header">
        <h1>Beans</h1>
        <Link to="/beans/new" className="btn primary">+ New bean</Link>
      </header>

      {beans.length > 0 && <ScopeToggle />}
      {beans.length > 0 && (
        <input className="search" type="search" placeholder="Search beans, roasters, origins…" value={query} onChange={(e) => setQuery(e.target.value)} />
      )}

      {beans.length === 0 ? (
        <div className="empty">
          <MoesSleeping />
          <p>No beans yet.</p>
          <p className="muted small">Add the coffee you're drinking now, then log your first brew.</p>
          <Link to="/beans/new" className="btn primary">Add your first bean</Link>
        </div>
      ) : rows.length === 0 ? (
        <p className="muted center-text">No beans match “{query}”.</p>
      ) : (
        <ul className="card-list">
          {rows.map(({ bean, count, last, methodNames }) => (
            <li key={bean.id}>
              <Link to={`/beans/${bean.id}`} className={`card bean-card${bean.archived ? ' archived' : ''}`}>
                {bean.photo_path && <Photo path={bean.photo_path} className="thumb" />}
                <div className="bean-card-main">
                  <h2>{bean.name}</h2>
                  <p className="muted small">{[bean.roaster, bean.origin].filter(Boolean).join(' · ') || ' '}</p>
                  {methodNames.length > 0 && (
                    <div className="chips">
                      {methodNames.map((n) => <span key={n} className="chip">{n}</span>)}
                    </div>
                  )}
                </div>
                <div className="bean-card-side">
                  <span className="big-number">{count}</span>
                  <span className="muted tiny">{count === 1 ? 'brew' : 'brews'}</span>
                  {last && <span className="muted tiny">{relativeDate(last)}</span>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {archivedCount > 0 && (
        <button className="btn link block" onClick={() => setShowArchived((s) => !s)}>
          {showArchived ? 'Hide finished beans' : `Show ${archivedCount} finished ${archivedCount === 1 ? 'bean' : 'beans'}`}
        </button>
      )}
    </div>
  );
}
