import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { DataProvider, useData } from './data';
import Login from './pages/Login';
import BeansPage from './pages/Beans';
import BeanDetail from './pages/BeanDetail';
import BeanMethod from './pages/BeanMethod';
import BeanForm from './pages/BeanForm';
import BrewForm from './pages/BrewForm';
import History from './pages/History';
import Settings from './pages/Settings';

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
  const { loading, error, isMember, email, refresh } = useData();

  let content;
  if (loading) {
    content = <div className="center muted">Loading your coffee…</div>;
  } else if (error) {
    content = (
      <div className="page">
        <div className="notice error">
          <strong>Couldn't load data.</strong>
          <p>{error}</p>
          <button className="btn" onClick={() => void refresh()}>Try again</button>
        </div>
      </div>
    );
  } else if (!isMember) {
    content = (
      <div className="page">
        <div className="notice">
          <strong>Not on the members list yet</strong>
          <p>
            You're signed in as <b>{email}</b>, but that email isn't in the <code>members</code> table, so the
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
        <Route path="/log" element={<BrewForm />} />
        <Route path="/brews/:brewId" element={<BrewForm />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<BeansPage />} />
      </Routes>
    );
  }

  return (
    <div className="app">
      <main>{content}</main>
      {isMember && !loading && !error && (
        <nav className="tabbar">
          <NavLink to="/" end>
            <span className="tab-icon" aria-hidden>🫘</span>Beans
          </NavLink>
          <NavLink to="/log" className="tab-log">
            <span className="tab-icon" aria-hidden>＋</span>Log brew
          </NavLink>
          <NavLink to="/history">
            <span className="tab-icon" aria-hidden>☕</span>History
          </NavLink>
          <NavLink to="/settings">
            <span className="tab-icon" aria-hidden>⚙︎</span>More
          </NavLink>
        </nav>
      )}
    </div>
  );
}
