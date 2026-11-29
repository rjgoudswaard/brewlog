import { useMemo, useState } from 'react';
import { useData } from '../data';
import { ScopeToggle } from '../components';
import { MoesSleeping } from '../moes/Moes';
import type { Brew } from '../types';

type Range = 'week' | 'month' | 'year';

interface Bucket {
  key: string;
  label: string; // axis label (may be empty)
  long: string; // label for the readout
  start: Date;
  end: Date; // exclusive
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(undefined, o);

function buildBuckets(range: Range, offset: number): Bucket[] {
  const today = startOfDay(new Date());
  if (range === 'year') {
    const last = new Date(today.getFullYear(), today.getMonth() - offset * 12, 1);
    return Array.from({ length: 12 }, (_, i) => {
      const start = new Date(last.getFullYear(), last.getMonth() - 11 + i, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      return { key: String(i), label: fmt(start, { month: 'narrow' }), long: fmt(start, { month: 'long', year: 'numeric' }), start, end };
    });
  }
  const days = range === 'week' ? 7 : 30;
  const lastDay = addDays(today, -offset * days);
  return Array.from({ length: days }, (_, i) => {
    const start = addDays(lastDay, -(days - 1) + i);
    const label =
      range === 'week'
        ? fmt(start, { weekday: 'short' }).slice(0, 2)
        : (days - 1 - i) % 5 === 0
          ? String(start.getDate())
          : '';
    return { key: String(i), label, long: fmt(start, { weekday: 'short', day: 'numeric', month: 'short' }), start, end: addDays(start, 1) };
  });
}

function rangeTitle(b: Bucket[], range: Range): string {
  const first = b[0].start;
  const last = b[b.length - 1].start;
  if (range === 'year') return `${fmt(first, { month: 'short', year: 'numeric' })} – ${fmt(last, { month: 'short', year: 'numeric' })}`;
  return `${fmt(first, { day: 'numeric', month: 'short' })} – ${fmt(last, { day: 'numeric', month: 'short' })}`;
}

function currentStreak(brews: Brew[]): number {
  const days = new Set(brews.map((b) => dayKey(new Date(b.brewed_at))));
  let d = startOfDay(new Date());
  if (!days.has(dayKey(d))) d = addDays(d, -1); // today not logged yet doesn't break the streak
  let n = 0;
  while (days.has(dayKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export default function Stats() {
  const { brews, maatjes, methods, beans, scope } = useData();
  const [range, setRange] = useState<Range>('week');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const buckets = useMemo(() => buildBuckets(range, offset), [range, offset]);
  const from = buckets[0].start.getTime();
  const to = buckets[buckets.length - 1].end.getTime();
  const inRange = useMemo(
    () => brews.filter((b) => {
      const t = new Date(b.brewed_at).getTime();
      return t >= from && t < to;
    }),
    [brews, from, to],
  );

  const stacked = scope === 'all' && maatjes.length > 1;
  // Maatjes in a fixed (name) order, so each one always keeps the same color.
  const series = stacked
    ? [...maatjes].sort((a, b) => a.display_name.localeCompare(b.display_name)).slice(0, 2)
    : [];

  const columns = buckets.map((bk) => {
    const list = inRange.filter((b) => {
      const t = new Date(b.brewed_at).getTime();
      return t >= bk.start.getTime() && t < bk.end.getTime();
    });
    const parts = stacked
      ? series.map((m) => list.filter((b) => b.brewed_by.toLowerCase() === m.email.toLowerCase()).length)
      : [list.length];
    return { bucket: bk, total: list.length, parts };
  });
  const max = Math.max(1, ...columns.map((c) => c.total));
  const niceMax = max <= 4 ? max : Math.ceil(max / 2) * 2;

  const grams = inRange.reduce((s, b) => s + (Number(b.dose_g) || 0), 0);
  const rated = inRange.filter((b) => b.rating);
  const avg = rated.length ? rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length : null;
  const streak = currentStreak(brews);

  const byMethod = methods
    .map((m) => ({ id: m.id, name: m.name, count: inRange.filter((b) => b.method_id === m.id).length }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
  const byBean = beans
    .map((bean) => ({ id: bean.id, name: bean.name, count: inRange.filter((b) => b.bean_id === bean.id).length }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const sel = selected !== null ? columns[selected] : null;
  const readout = sel
    ? `${sel.bucket.long}: ${stacked ? series.map((m, i) => `${m.display_name} ${sel.parts[i]}`).join(' · ') : `${sel.total} ${sel.total === 1 ? 'coffee' : 'coffees'}`}`
    : `${inRange.length} ${inRange.length === 1 ? 'coffee' : 'coffees'} · tap a bar for details`;

  function changeRange(r: Range) {
    setRange(r);
    setOffset(0);
    setSelected(null);
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Stats</h1>
      </header>
      <ScopeToggle />

      <div className="segmented" role="group" aria-label="Time range">
        {(['week', 'month', 'year'] as Range[]).map((r) => (
          <button key={r} type="button" className={range === r ? 'active' : ''} aria-pressed={range === r} onClick={() => changeRange(r)}>
            {r === 'week' ? 'Week' : r === 'month' ? '30 days' : 'Year'}
          </button>
        ))}
      </div>

      <div className="range-nav">
        <button type="button" className="btn small" aria-label="Previous period" onClick={() => { setOffset((o) => o + 1); setSelected(null); }}>‹</button>
        <strong>{offset === 0 ? (range === 'week' ? 'Last 7 days' : range === 'month' ? 'Last 30 days' : 'Last 12 months') : rangeTitle(buckets, range)}</strong>
        <button type="button" className="btn small" aria-label="Next period" disabled={offset === 0} onClick={() => { setOffset((o) => Math.max(0, o - 1)); setSelected(null); }}>›</button>
      </div>

      <div className="tiles">
        <div className="tile"><span className="big-number">{inRange.length}</span><span className="muted tiny">coffees</span></div>
        <div className="tile"><span className="big-number">{Math.round(grams)}<small> g</small></span><span className="muted tiny">beans used</span></div>
        <div className="tile"><span className="big-number">{avg ? avg.toFixed(1) : '–'}</span><span className="muted tiny">avg ★</span></div>
        <div className="tile"><span className="big-number">{streak}<small> {streak === 1 ? 'day' : 'days'}</small></span><span className="muted tiny">streak 🔥</span></div>
      </div>

      <section className="card chart-card">
        <div className="chart-head">
          <strong>Coffees</strong>
          {stacked && (
            <div className="legend">
              {series.map((m, i) => (
                <span key={m.email}><i className={`swatch s${i + 1}`} />{m.display_name}</span>
              ))}
            </div>
          )}
        </div>
        <p className="small muted readout">{readout}</p>
        <div className="bars" role="img" aria-label={`Coffees per ${range === 'year' ? 'month' : 'day'}`}>
          <span className="gridline" style={{ bottom: '100%' }}><em>{niceMax}</em></span>
          {columns.map((c, i) => (
            <button
              type="button"
              key={c.bucket.key}
              className={`bar-col${selected === i ? ' selected' : ''}`}
              onClick={() => setSelected(selected === i ? null : i)}
              aria-label={`${c.bucket.long}: ${c.total}`}
            >
              <span className="bar-stack" style={{ height: `${(c.total / niceMax) * 100}%` }}>
                {c.parts.map((p, si) =>
                  p > 0 ? <span key={si} className={`seg s${si + 1}`} style={{ flexGrow: p }} /> : null,
                )}
              </span>
              <span className="bar-label">{c.bucket.label}</span>
            </button>
          ))}
        </div>
      </section>

      {inRange.length === 0 ? (
        <div className="empty">
          <MoesSleeping />
          <p className="muted small">No coffees in this period.</p>
        </div>
      ) : (
        <>
          <HBarCard title="By method" rows={byMethod} />
          <HBarCard title="Top beans" rows={byBean} />
        </>
      )}

      <Heatmap brews={brews} />
    </div>
  );
}

function HBarCard({ title, rows }: { title: string; rows: { id: string; name: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="card chart-card">
      <strong>{title}</strong>
      <ul className="hbars">
        {rows.map((r) => (
          <li key={r.id}>
            <span className="hbar-name">{r.name}</span>
            <span className="hbar-track"><span className="hbar" style={{ width: `${(r.count / max) * 100}%` }} /></span>
            <span className="hbar-value">{r.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const WEEKS = 26;

function Heatmap({ brews }: { brews: Brew[] }) {
  const [picked, setPicked] = useState<{ date: Date; count: number } | null>(null);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of brews) {
      const k = dayKey(new Date(b.brewed_at));
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [brews]);

  const today = startOfDay(new Date());
  const mondayOffset = (today.getDay() + 6) % 7; // 0 = Monday
  const firstMonday = addDays(today, -mondayOffset - (WEEKS - 1) * 7);

  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(firstMonday, w * 7 + d);
      return { date, count: date > today ? -1 : counts.get(dayKey(date)) ?? 0 };
    }),
  );
  const level = (c: number) => (c <= 0 ? 0 : Math.min(c, 4));
  const total = weeks.flat().reduce((s, c) => s + Math.max(0, c.count), 0);

  return (
    <section className="card chart-card">
      <div className="chart-head">
        <strong>Coffee calendar</strong>
        <span className="muted tiny">last 6 months · {total}</span>
      </div>
      <p className="small muted readout">
        {picked
          ? `${fmt(picked.date, { weekday: 'short', day: 'numeric', month: 'short' })}: ${picked.count} ${picked.count === 1 ? 'coffee' : 'coffees'}`
          : 'Tap a day for details'}
      </p>
      <div className="heatmap">
        <div className="heat-days muted">
          <span>M</span><span /><span>W</span><span /><span>F</span><span /><span />
        </div>
        <div className="heat-grid-wrap">
          <div className="heat-months muted">
            {weeks.map((wk, i) => {
              const first = wk[0].date;
              return <span key={i}>{first.getDate() <= 7 ? fmt(first, { month: 'short' }) : ''}</span>;
            })}
          </div>
          <div className="heat-grid">
            {weeks.map((wk, i) => (
              <div key={i} className="heat-col">
                {wk.map((c) =>
                  c.count < 0 ? (
                    <span key={c.date.getTime()} className="heat-cell empty-cell" />
                  ) : (
                    <button
                      type="button"
                      key={c.date.getTime()}
                      className={`heat-cell l${level(c.count)}${picked && picked.date.getTime() === c.date.getTime() ? ' picked' : ''}`}
                      aria-label={`${fmt(c.date, { day: 'numeric', month: 'short' })}: ${c.count}`}
                      onClick={() => setPicked({ date: c.date, count: c.count })}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="heat-legend muted tiny">
        Less <i className="heat-cell l0" /><i className="heat-cell l1" /><i className="heat-cell l2" /><i className="heat-cell l3" /><i className="heat-cell l4" /> More
      </div>
    </section>
  );
}
