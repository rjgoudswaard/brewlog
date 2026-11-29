import type { Brew, Maatje, Method, RecipeValues } from './types';

export function relativeDate(iso: string): string {
  const then = new Date(iso);
  const now = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(then)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.round(days / 7)} wk ago`;
  return then.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: now.getFullYear() === then.getFullYear() ? undefined : 'numeric' });
}

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function num(n: number | null | undefined): string {
  if (n === null || n === undefined) return '';
  return Number.isInteger(Number(n)) ? String(Number(n)) : Number(n).toFixed(1);
}

export function duration(s: number | null): string {
  if (s === null || s === undefined) return '';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : `${r}s`;
}

export function ratio(brew: Pick<Brew, 'dose_g' | 'water_g'>): string {
  if (!brew.dose_g || !brew.water_g) return '';
  return `1:${(Number(brew.water_g) / Number(brew.dose_g)).toFixed(1)}`;
}

/** One-line recipe summary, e.g. "18 g → 36 g · grind 12 · 93 °C · 0:28". */
export function recipeLine(brew: RecipeValues, method: Method | undefined): string {
  const parts: string[] = [];
  if (brew.dose_g || brew.water_g) {
    const dose = brew.dose_g ? `${num(brew.dose_g)} g` : '?';
    const water = brew.water_g ? `${num(brew.water_g)} g` : '?';
    parts.push(method?.kind === 'espresso' ? `${dose} → ${water} out` : `${dose} : ${water} water`);
  }
  if (brew.grind) parts.push(`grind ${brew.grind}`);
  if (brew.temp_c) parts.push(`${num(brew.temp_c)} °C`);
  if (brew.time_s) parts.push(duration(brew.time_s));
  return parts.join(' · ') || 'No recipe details';
}

/** Key used to group brews that used the same recipe. */
export function recipeKey(brew: RecipeValues): string {
  return [num(brew.dose_g), num(brew.water_g), (brew.grind ?? '').trim().toLowerCase(), num(brew.temp_c)].join('|');
}

export function maatjeName(maatjes: Maatje[], email: string | null | undefined): string {
  if (!email) return '';
  const m = maatjes.find((x) => x.email.toLowerCase() === email.toLowerCase());
  return m?.display_name ?? email.split('@')[0];
}

export function stars(rating: number | null): string {
  if (!rating) return '';
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

export function average(values: (number | null)[]): number | null {
  const v = values.filter((x): x is number => x !== null && x !== undefined);
  if (v.length === 0) return null;
  return v.reduce((a, b) => a + Number(b), 0) / v.length;
}

/** True when two sets of recipe settings are the same (including time). */
export function sameRecipe(a: RecipeValues, b: RecipeValues): boolean {
  return recipeKey(a) === recipeKey(b) && (a.time_s ?? null) === (b.time_s ?? null);
}

/** Accepts "18", "18,5" or "18.5". */
export function parseNum(s: string): number | null {
  const v = s.trim().replace(',', '.');
  if (v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Accepts "2:30" (min:sec) or "28" (seconds). */
export function parseDuration(s: string): number | null {
  const v = s.trim();
  if (v === '') return null;
  const m = v.match(/^(\d+)[:.,](\d{1,2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}
