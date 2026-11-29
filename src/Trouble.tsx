import { MoesSleeping } from './moes/Moes';
import { SUPABASE_DASHBOARD_URL, ADMIN_NAME } from './config';
import type { Trouble } from './status';

/** Friendly screen for "no internet" and "the database is asleep". */
export default function TroubleScreen({ kind }: { kind: Exclude<Trouble, null> }) {
  if (kind === 'offline') {
    return (
      <div className="trouble">
        <MoesSleeping />
        <h1>No internet</h1>
        <p className="muted">Brewlog needs a connection to load your coffee. Check your Wi-Fi or mobile data and try again.</p>
        <button className="btn primary" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }
  return (
    <div className="trouble">
      <MoesSleeping />
      <h1>Brewlog is asleep</h1>
      <p>
        The coffee database takes a nap when nobody has used the app <b>for a week</b>. That's how the free plan of
        Supabase works. Nothing is lost: all beans, brews and photos are safe.
      </p>
      <div className="card stack trouble-steps">
        <strong>Ask {ADMIN_NAME} to wake it up</strong>
        <ol className="small">
          <li>Open the Supabase dashboard</li>
          <li>Tap <b>Restore project</b></li>
          <li>Wait a few minutes, then tap <b>Try again</b> below</li>
        </ol>
        <a className="btn" href={SUPABASE_DASHBOARD_URL} target="_blank" rel="noreferrer">Open Supabase</a>
      </div>
      <button className="btn primary" onClick={() => window.location.reload()}>Try again</button>
    </div>
  );
}
