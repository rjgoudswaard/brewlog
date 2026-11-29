export type Trouble = 'offline' | 'asleep' | null;

/** An Error that remembers the HTTP status Supabase answered with. */
export class SupabaseError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

/**
 * Works out whether an error means "no internet" or "the Supabase project is paused".
 * A paused project doesn't answer normally: the browser reports a failed request
 * (Chrome "Failed to fetch", Safari "Load failed") or Supabase answers 540/503.
 */
export function classifyError(error: unknown): Trouble {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  const status = error instanceof SupabaseError ? error.status : undefined;
  if (status === 540 || status === 503) return 'asleep';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  if (/failed to fetch|load failed|networkerror|fetcherror|network request failed|project is paused|paused/i.test(msg)) return 'asleep';
  return null;
}
