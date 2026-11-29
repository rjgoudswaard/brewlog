# Brewlog

A home coffee log for two people (Reinier and his girlfriend), used on their phones as an
installed web app (PWA) on Android and iPhone. They log coffee beans, brews (method, dose, water/yield,
grind, temperature, time, rating, notes, photo), save the best brew as **the recipe** for a bean + method
(one per combination, shared), and look at stats. Tabs: Beans, Brews, Recipes, Stats, More.

Live: https://rjgoudswaard.github.io/brewlog/

## Working with Reinier

- Reinier works from his phone in the Claude app. Keep explanations short and step by step, and tell him
  exactly where to tap in Supabase or GitHub when he needs to do something.
- **New features go on a branch**, never straight on `main`; see **Git workflow** below. Small urgent fixes
  may go straight to `main`; say so when you do.
- Every push to `main` deploys automatically to GitHub Pages (`.github/workflows/deploy.yml`, ~1 minute).
  The installed app reloads itself when a new version is live (see `src/main.tsx`).
- Users are called **maatjes** (Dutch for "little friends"): "Alle maatjes / Alleen ik", "Maatjes" section.
  The rest of the UI is in English.

## Git workflow

Reinier isn't a git expert: Claude owns git, explains each step in one line, and reminds him of cleanup.
`main` is always what's live, so it must always build and work.

**One chat = one feature = one branch.** His list of chats doubles as the feature history, so keep names consistent:

- **Chat title:** as soon as the feature is clear, rename the session to `Brewlog: <Feature>` (e.g. "Brewlog: Recipe
  photos") with `set_session_title`. Fixes use `Brewlog: Fix <what>`.
- **Branch:** `claude/<feature>` (e.g. `claude/recipe-photos`) when the session may choose. If the session is
  handed a fixed branch (cloud sessions often are, e.g. `ccr-…`), use that one and tell him early, in one line,
  which branch belongs to this chat.
- **Commits and merge** are named after the feature too.
- If he asks for a second feature mid-chat, suggest a new chat for it instead of mixing. Quick questions (no code
  changes) are fine in any chat. Bugs in the feature before it's merged stay in this chat; a bug found after the
  chat was closed gets a new chat (`Brewlog: Fix …`).

Steps:

1. **Start fresh.** At the start of a session, `git fetch origin` and check the remote branches
   (`git ls-remote --heads origin`). Tell Reinier, in one line, about any branch with work not in `main`
   ("`claude/x` has 2 commits not live yet: merge, continue or drop?") and about merged branches that can go.
   Never trust a local `main` or `origin/main` without fetching first.
2. **Branch** from the latest `origin/main` (named as above).
3. **Small, clear commits** in plain English ("Add recipe photos"), pushed to the branch as you go, so
   nothing is lost if the session ends.
4. **Before asking to merge:** bring the branch up to date with `origin/main` (merge it in), run
   `npm run build`, test against the mock, and send screenshots. Name any SQL file he must run first.
5. **Merge only when he says "merge":** order is SQL file first (if any), then merge the branch into `main`
   and push. Check the deploy (Actions) went green and tell him it's live in ~1 minute.
6. **Delete the branch.** Right after the merge, ask him to delete it. Cloud sessions can't delete branches
   (GitHub answers 403; don't retry), so give him these steps: open
   https://github.com/rjgoudswaard/brewlog/branches → **All** tab (⋮ → **Desktop site** if cramped) and tap the 🗑
   next to the branch. Name the exact branch. Never suggest deleting `main` or a branch with unmerged work.
7. **Close the chat.** When he says it's deleted, check with `git ls-remote --heads origin`, then end with:
   "✅ This session is finished clean. Open a new chat for the next feature." Don't start new work in it.
8. **Never** force-push or rewrite history on `main`, commit secrets, or leave `main` broken. If something
   live breaks, the fix is a new commit (or `git revert`), not a rewrite.

## Stack

- React 18 + TypeScript + Vite, `vite-plugin-pwa`, `react-router-dom` with `HashRouter` (works on any static host).
- Supabase: email + password login, Postgres tables, a private Storage bucket `photos`.
- No CSS framework: plain CSS in `src/styles.css` with color tokens on `:root` and a dark-mode override.
- Chart colors in `styles.css` (`--s1`, `--s2`, heatmap `--h0`–`--h4`) were checked with the dataviz
  palette validator for light and dark mode. Re-validate if you change them.

## Layout

| Path | What |
| --- | --- |
| `src/data.tsx` | Loads/saves everything via Supabase; `brews` respects the Alle maatjes / Alleen ik switch, `allBrews` doesn't |
| `src/pages/` | Screens: Beans, BeanDetail, BeanMethod, BrewForm, BeanForm, Brews (list + "Log brew" button), Recipes, RecipeDetail, Stats, Settings ("More"), Login |
| `src/recipes.tsx` | Recipe form fields, `useMakeRecipe()` (one shared recipe per bean + method; asks before replacing) |
| `src/components.tsx` | ScopeToggle, Photo (with full-screen view), PhotoPicker |
| `src/photos.ts` | Shrinks photos on the phone (max 1600 px JPEG), uploads, signed URLs |
| `src/status.ts`, `src/Trouble.tsx` | Detects "no internet" / "Supabase project paused" and shows a friendly screen |
| `src/moes/` | Moes, the apricot cockapoo (see below) |
| `src/config.ts` | Supabase URL + **publishable** key (public by design), admin name, dashboard link |
| `supabase/*.sql` | Database setup and updates |

## Supabase and the database

- **This cloud container cannot reach Supabase** (network blocked), and we deliberately don't keep the secret
  key here. Never ask for the `service_role`/secret key or the database password.
- Database changes go in a **new numbered SQL file** (`supabase/003_…sql`, …), written to be safe to run twice.
  Reinier pastes it into Supabase → SQL Editor and runs it. Give him the raw GitHub link to the file on the
  branch, and have him run it right before merging, because the app and database must match.
- Security: Row Level Security on every table; only logged-in users listed in `public.maatjes` (checked by
  `public.is_maatje()`) can read or write. The `photos` bucket has the same rule. `anon` has no access.
- New accounts: Reinier creates them in Supabase → Authentication → Users (Auto Confirm on) and adds the
  email to `maatjes`. Sign-ups are turned off. Supabase's built-in email only reaches project team members,
  which is why login uses a password instead of emailed codes.
- Free plan: the project pauses after a week without use. The app then shows "Brewlog is asleep" and asks
  Reinier to tap **Restore project**. He chose this over an automatic keep-alive.

## Common tasks (give Reinier these exact steps)

### Add a new maatje

1. Supabase → **Authentication → Users → Add user → Create new user**: their email, a password they'll use to
   log in, and ✅ **Auto Confirm User**. Tap **Create user**.
2. Supabase → **SQL Editor → New query**, fill in and **Run**:
   ```sql
   insert into public.maatjes (email, display_name)
   values ('their@email.com', 'Their name');
   ```
3. They open https://rjgoudswaard.github.io/brewlog/, install it (Android Chrome: ⋮ → **Install app**;
   iPhone Safari: Share → **Add to Home Screen**), open it **from the home screen** and log in there.

Watch out: the email in steps 1 and 2 must be **exactly** the same, otherwise they get in but see
"Not on the maatjes list yet". They see all existing beans and brews right away. Charts color at most two
maatjes; with a third, extend `Stats.tsx` (and validate a third series color).

### Remove a maatje

Delete their row from the `maatjes` table (Table Editor, or `delete from public.maatjes where email = '…';`)
and delete the user under Authentication → Users. Their brews stay in the log.

### Someone forgot their password

Supabase → Authentication → Users → the user → set a new password if the dashboard offers it; otherwise delete
the user and create it again with the same email (their `maatjes` row and brews are kept, as they're linked by email).

### The app doesn't show the new version

After a deploy, GitHub Pages can serve the old copy for up to ~10 minutes, and phones keep their own saved copy.
Give Reinier these steps, in order:

1. Wait ~10 minutes after the deploy finished, then close the app fully and open it again (twice if needed).
2. **More → App version → ↻ Get the latest version.** This throws away the saved copy and reloads (they stay
   logged in; `src/update.ts`). "This copy was published …" under More shows which version they're on.
3. Last resort: clear the browser's history/website data for the site (this logs them out).

To tell a GitHub problem from a phone problem: open the site in a **private tab**; it ignores every saved copy.

### Database is asleep

Supabase dashboard → the project → **Restore project**, wait a few minutes, then **Try again** in the app.

## Moes

Moes is the dog they plan to get (a cockapoo). Keep him **subtle and playful, not childish**.
He peeks over the bottom bar; now and then he tilts his head with "hallo?", pokes the screen with his paw, trots
along the bar, peeks in from a screen edge, or sits on a card (and hops off on scroll). He wags after a saved brew,
sleeps on empty screens, and does zoomies across the screen only when someone keeps rubbing his head.
He can be turned off under More and respects "reduce motion". Trigger moves with `moesSays(...)` from
`src/moes/events.ts`.

## Checking your work

- `npm run build` (type check + build) must pass.
- Test in the pre-installed Playwright Chromium against `npx vite preview --port 4173`, with Supabase
  **mocked**: put a fake session in `localStorage` under `sb-sjhtpxhkngroahyvyuvl-auth-token` and answer
  `**/rest/v1/**` and `**/storage/v1/**` with `page.route`. Use a 390×844 phone viewport and check light and
  dark mode. Look at screenshots before calling something done, and send Reinier a few at deviceScaleFactor 2.
- Be clear about what was only tested against the mock and still needs a check on the real phone/database.
