import { Link } from 'react-router-dom';
import { useData } from '../data';
import { ScopeToggle } from '../components';
import BrewList from './BrewList';

export default function Brews() {
  const { brews } = useData();
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Brews</h1>
          <span className="muted small">{brews.length} {brews.length === 1 ? 'brew' : 'brews'}</span>
        </div>
        <Link to="/log" className="btn primary">＋ Log brew</Link>
      </header>
      <ScopeToggle />
      <BrewList brews={brews} />
    </div>
  );
}
