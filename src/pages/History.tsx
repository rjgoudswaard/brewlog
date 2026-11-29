import { useData } from '../data';
import { ScopeToggle } from '../components';
import BrewList from './BrewList';

export default function History() {
  const { brews } = useData();
  return (
    <div className="page">
      <header className="page-header">
        <h1>History</h1>
        <span className="muted small">{brews.length} brews</span>
      </header>
      <ScopeToggle />
      <BrewList brews={brews} />
    </div>
  );
}
