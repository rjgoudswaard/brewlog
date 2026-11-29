import { useState } from 'react';
import { useData } from '../data';
import { supabase } from '../supabase';

export default function Settings() {
  const { email, members, methods, beans, brews, refresh } = useData();
  const [msg, setMsg] = useState<string | null>(null);

  async function exportData() {
    const payload = { exported_at: new Date().toISOString(), members, methods, beans, brews };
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
        <strong>{members.find((m) => m.email.toLowerCase() === email.toLowerCase())?.display_name ?? email}</strong>
        <span className="small muted">{email}</span>
        <button className="btn" onClick={() => void supabase.auth.signOut()}>Sign out</button>
      </section>

      <section className="card stack">
        <strong>Backup</strong>
        <p className="small muted">
          Saves all beans and brews ({beans.length} beans, {brews.length} brews) as a JSON file. On your phone you can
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

      <button className="btn link block" onClick={() => void refresh()}>Refresh data</button>
      <p className="muted tiny center-text">Brewlog v{__APP_VERSION__}</p>
    </div>
  );
}
