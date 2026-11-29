import { useState } from 'react';
import { useData } from '../data';
import { supabase } from '../supabase';
import { useMoesEnabled } from '../moes/events';
import { getLatestVersion } from '../update';

export default function Settings() {
  const { email, maatjes, methods, beans, allBrews: brews, recipes, refresh } = useData();
  const [updating, setUpdating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [moesOn, setMoesOn] = useMoesEnabled();

  async function exportData() {
    const payload = { exported_at: new Date().toISOString(), maatjes, methods, beans, brews, recipes };
    const json = JSON.stringify(payload, null, 2);
    const filename = `brewlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([json], filename, { type: 'application/json' });

    // On phones, the share sheet lets you save straight to Files / Google Drive.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Brewlog backup' });
        setMsg('Backup shared.');
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Backup downloaded.');
  }

  return (
    <div className="page">
      <h1>More</h1>

      <section className="card stack">
        <span className="tiny muted">Signed in as</span>
        <strong>{maatjes.find((m) => m.email.toLowerCase() === email.toLowerCase())?.display_name ?? email}</strong>
        <span className="small muted">{email}</span>
        <button className="btn" onClick={() => void supabase.auth.signOut()}>Sign out</button>
      </section>

      <section className="card stack">
        <strong>Maatjes</strong>
        <ul className="maatjes-list">
          {maatjes.map((m) => {
            const count = brews.filter((b) => b.brewed_by.toLowerCase() === m.email.toLowerCase()).length;
            return (
              <li key={m.email}>
                <span>{m.display_name}{m.email.toLowerCase() === email.toLowerCase() ? ' (jij)' : ''}</span>
                <span className="muted small">{count} brews</span>
              </li>
            );
          })}
        </ul>
        {maatjes.length < 2 && <p className="small muted">Add your maatje in Supabase to share the log.</p>}
      </section>

      <section className="card stack">
        <label className="check">
          <input type="checkbox" checked={moesOn} onChange={(e) => setMoesOn(e.target.checked)} />
          <span><strong>Moes</strong> <span className="muted small">– the puppy who keeps you company</span></span>
        </label>
      </section>

      <section className="card stack">
        <strong>Backup</strong>
        <p className="small muted">
          Saves all beans, brews and recipes ({beans.length} beans, {brews.length} brews, {recipes.length} recipes) as a JSON file. On your phone you can
          save it to Files or Google Drive from the share sheet.
        </p>
        <button className="btn" onClick={() => void exportData()}>Export backup</button>
        {msg && <p className="small">{msg}</p>}
      </section>

      <section className="card stack">
        <strong>Brew methods</strong>
        <div className="chips">{methods.map((m) => <span key={m.id} className="chip">{m.name}</span>)}</div>
        <p className="small muted">Add new methods while logging a brew.</p>
      </section>

      <section className="card stack">
        <strong>App version</strong>
        <p className="small muted">
          This copy was published {new Date(__BUILD_TIME__).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.
          Missing something new? Get the latest version (you stay logged in).
        </p>
        <button
          className="btn"
          disabled={updating}
          onClick={() => {
            setUpdating(true);
            void getLatestVersion();
          }}
        >
          {updating ? 'Loading…' : '↻ Get the latest version'}
        </button>
      </section>

      <button className="btn link block" onClick={() => void refresh()}>Refresh data</button>
      <p className="muted tiny center-text">Brewlog v{__APP_VERSION__}</p>
    </div>
  );
}
