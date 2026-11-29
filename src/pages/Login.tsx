import { useState, type FormEvent } from 'react';
import { supabase } from '../supabase';
import { classifyError, type Trouble } from '../status';
import TroubleScreen from '../Trouble';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trouble, setTrouble] = useState<Trouble>(null);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      const t = classifyError(error);
      if (t) {
        setTrouble(t);
        return;
      }
      setError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message);
    }
  }

  if (trouble) return <TroubleScreen kind={trouble} />;

  return (
    <div className="login">
      <div className="login-card">
        <img src="./icon.svg" alt="" className="login-logo" />
        <h1>Brewlog</h1>
        <p className="muted">Our home coffee log</p>

        <form onSubmit={signIn}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Password</span>
            <div className="password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="btn link small" onClick={() => setShowPassword((s) => !s)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
          <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        {error && <p className="error-text">{error}</p>}
        <p className="muted tiny">You stay signed in on this phone until you sign out.</p>
      </div>
    </div>
  );
}
