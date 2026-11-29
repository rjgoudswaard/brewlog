import { useState } from 'react';
import { useData } from '../data';
import BrewList from './BrewList';

export default function History() {
  const { brews, members } = useData();
  const [who, setWho] = useState<string | null>(null);
  const list = who ? brews.filter((b) => b.brewed_by.toLowerCase() === who.toLowerCase()) : brews;

  return (
    <div className="page">
      <header className="page-header">
        <h1>History</h1>
        <span className="muted small">{list.length} brews</span>
      </header>
      {members.length > 1 && (
        <div className="chips filter-chips">
          <button className={`chip${who === null ? ' active' : ''}`} onClick={() => setWho(null)}>Everyone</button>
          {members.map((m) => (
            <button key={m.email} className={`chip${who === m.email ? ' active' : ''}`} onClick={() => setWho(m.email)}>
              {m.display_name}
            </button>
          ))}
        </div>
      )}
      <BrewList brews={list} />
    </div>
  );
}
