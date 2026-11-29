import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { DataProvider, useData } from './data';
import Login from './pages/Login';
import BeansPage from './pages/Beans';
import BeanDetail from './pages/BeanDetail';
import BeanMethod from './pages/BeanMethod';
import BeanForm from './pages/BeanForm';
import BrewForm from './pages/BrewForm';
import Brews from './pages/Brews';
import Recipes from './pages/Recipes';
import RecipeDetail from './pages/RecipeDetail';
import Settings from './pages/Settings';
import Stats from './pages/Stats';
import { Moes } from './moes/Moes';
import TroubleScreen from './Trouble';
import { classifyError } from './status';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="center muted">Loading…</div>;
  if (!session) return <Login />;

  return (
    <DataProvider session={session}>
      <Shell />
    </DataProvider>
  );
}

function Shell() {
  const { loading, error, isMaatje, email } = useData();
  const { pathname } = useLocation();
  // Logging and editing a brew belong to the Brews tab.
  const onBrews = pathname === '/log' || pathname.startsWith('/brews');

  let content;
  if (loading) {
    content = <div className="center muted">Loading your coffee…</div>;
  } else if (error) {
    const trouble = classifyError(error);
    content = trouble ? (
      <TroubleScreen kind={trouble} />
    ) : (
      <div className="page">
        <div className="notice error">
          <strong>Couldn't load data.</strong>
          <p>{error instanceof Error ? error.message : String(error)}</p>
          {/* A full reload also picks up a newer app version, which fixes most of these errors. */}
          <button className="btn" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </div>
    );
  } else if (!isMaatje) {
    content = (
      <div className="page">
        <div className="notice">
          <strong>Not on the maatjes list yet</strong>
          <p>
            You're signed in as <b>{email}</b>, but that email isn't in the <code>maatjes</code> list, so the
            database won't share any coffee with you.
          </p>
          <button className="btn" onClick={() => void supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>
    );
  } else {
    content = (
      <Routes>
        <Route path="/" element={<BeansPage />} />
        <Route path="/beans/new" element={<BeanForm />} />
        <Route path="/beans/:beanId" element={<BeanDetail />} />
        <Route path="/beans/:beanId/edit" element={<BeanForm />} />
        <Route path="/beans/:beanId/methods/:methodId" element={<BeanMethod />} />
        <Route path="/log" element={<BrewForm key="new" />} />
        <Route path="/brews/:brewId" element={<Keyed>{(id) => <BrewForm key={id} />}</Keyed>} />
        <Route path="/brews" element={<Brews />} />
        <Route path="/history" element={<Navigate to="/brews" replace />} />
        <Route path="/recipes" element={<Recipes />} />
        <Route path="/recipes/:recipeId" element={<Keyed>{(id) => <RecipeDetail key={id} />}</Keyed>} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<BeansPage />} />
      </Routes>
    );
  }

  return (
    <div className="app">
      <main>{content}</main>
      {isMaatje && !loading && !error && (
        <>
          <Moes />
          <nav className="tabbar">
            <NavLink to="/" end>
              <span className="tab-icon" aria-hidden>🫘</span>Beans
            </NavLink>
            <NavLink to="/brews" className={() => (onBrews ? 'active' : '')}>
              <span className="tab-icon" aria-hidden>☕</span>Brews
            </NavLink>
            <NavLink to="/recipes">
              <span className="tab-icon" aria-hidden>⭐</span>Recipes
            </NavLink>
            <NavLink to="/stats">
              <span className="tab-icon" aria-hidden>📊</span>Stats
            </NavLink>
            <NavLink to="/settings">
              <span className="tab-icon" aria-hidden>⚙︎</span>More
            </NavLink>
          </nav>
        </>
      )}
    </div>
  );
}

/** Gives a page a fresh state for every id, so going from one brew to another doesn't keep old form values. */
function Keyed({ children }: { children: (id: string) => JSX.Element }) {
  const params = useParams();
  return children(Object.values(params).join('/'));
}
