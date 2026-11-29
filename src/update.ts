/**
 * Throws away the app's saved copy and loads the newest one from the site, like clearing
 * the browser history but without logging out (the login lives in localStorage, which stays).
 * Useful when the installed app is stuck on an old version after a deploy.
 */
export async function getLatestVersion(): Promise<void> {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } finally {
    // A fresh query string makes the browser fetch index.html again instead of using its HTTP cache.
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(Date.now()));
    window.location.replace(url.toString());
  }
}
