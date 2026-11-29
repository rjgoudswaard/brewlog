# brewlog

☕ A web app for tracking the coffees we brew at home: beans, brew methods, recipes and grind settings.

It's a Progressive Web App (PWA): open it in the phone's browser and choose **Add to Home Screen** to use it like a normal app on iPhone and Android.

## Tech

- React + TypeScript, built with Vite
- [Supabase](https://supabase.com) for login (email code) and the database
- `vite-plugin-pwa` for the installable app / offline app shell

## Project layout

| Path | What |
| --- | --- |
| `src/pages/` | The screens (beans, bean detail, method recipes, log brew, history, settings) |
| `src/data.tsx` | Loads and saves data in Supabase |
| `src/config.ts` | Supabase URL + **publishable** key (public by design) |
| `supabase/schema.sql` | Tables and security rules; paste into the Supabase SQL Editor |
| `supabase/002_*.sql` … | Later database updates; run them in order after `schema.sql` |
| `src/moes/` | Moes, the cockapoo who keeps the maatjes company |

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

## Security

- Every table has Row Level Security on. Only signed-in maatjes (listed in the `maatjes` table) can read or write.
- Photos live in a private storage bucket with the same rule, shown through short-lived signed links.
- Only the publishable key is in the app. The secret / service_role key and the database password must never be committed.
