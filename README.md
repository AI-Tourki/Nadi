# NADI

An Arabic and English reading journal, with clubs built around one book each.

What it does: [docs/BRIEF.md](docs/BRIEF.md). How and why it is built this way: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
How it looks: [docs/design/v2/DIRECTION.md](docs/design/v2/DIRECTION.md). Its rules on spoilers, copy and right-to-left are still in [docs/design/DESIGN.md](docs/design/DESIGN.md).

Next.js App Router, TypeScript, Tailwind CSS 4, next-intl, Supabase (Postgres, Auth, Storage).

## Run it locally

You need Node 22 or newer and a running Docker engine. The Supabase CLI is installed with the project.
Keep the checkout inside your home folder: Docker on a Mac usually cannot see other places, and the email templates would silently be missing.

```bash
npm ci
npm run db:start    # starts Supabase, applies migrations, loads the development seed
npm run env:local   # writes .env.local from the running stack; replaces an existing one
npm run dev
```

Open <http://127.0.0.1:3000>. Use that address, not `localhost`: email links point to it, and cookies do not cross between the two.
Emails are not sent; read them at <http://127.0.0.1:55324>. Database studio: <http://127.0.0.1:55323>.

On the owner's Mac, NADI has its own Colima profile. Start it with `colima start nadi`, leave the active Docker context alone, and put this
in front of every `npm run db:*` and `npm run env:local` command:

```bash
DOCKER_HOST=unix://$HOME/.colima/nadi/docker.sock npm run db:start
```

## Commands

| Command | Does |
|---|---|
| `npm run dev`, `build`, `start` | Develop, build for production, serve the build |
| `npm run typecheck`, `lint` | Types (strict) and ESLint |
| `npm test` | Unit and database tests. Needs the local Supabase and `.env.local` |
| `npm run test:unit` | Pure logic only. Needs nothing running |
| `npm run test:db` | Privacy and journey tests with real signed-in accounts. Refuses any address that is not local |
| `npm run test:e2e` | Browser journeys in Arabic and English, phone and desktop, plus spoiler checks on the raw responses. Run `npm run build` first. Uses the installed Google Chrome, WebKit for what only Safari gets wrong (`npx playwright install webkit` once), and its own servers on ports 3100 and 3101, where `tests/e2e/open-library.mjs` stands in for Open Library |
| `npm run db:reset` | **Deletes local data**, then reapplies migrations and the seed |
| `npm run db:types` | Regenerates `src/lib/database.types.ts`. Run after every migration change |

GitHub runs types, lint, unit tests, database tests and the build on every pull request (`.github/workflows/checks.yml`), against a throwaway local
Supabase and with no secrets. Pull requests that change only documentation are skipped. The browser tests are slow, so they run only when started by hand:
`gh workflow run checks.yml --ref <branch>`. Do that before a release and after a large change. On this plan GitHub shows the result but cannot block a merge, so wait for the green mark.

To add a migration, run `npx supabase migration new <name> < /dev/null`. Without the redirect, CLI 3 waits for SQL on standard input.

The tests leave accounts and clubs behind in the local database; `npm run db:reset` clears them.

## Where things are

- `supabase/migrations/`: tables, row level security, functions, notification triggers, avatar bucket.
- `supabase/seeds/books.sql`: the 20 books NADI starts with. No people, clubs or activity. Their covers are in `src/lib/kept-covers.ts`.
- `src/server/`: queries. Each takes the caller's own client, so row level security always applies. Spoiler gating happens here.
- `src/server/actions/`: Server Actions. Each returns `{ ok: true, data }` or `{ ok: false, error, fields? }`; codes are in `src/lib/result.ts`.
- `src/server/open-library.ts`: the only code that contacts Open Library. `src/app/api/covers/`: passes its images on to readers.
- `src/lib/spoilers.ts`: the spoiler rules, as pure functions.
- `src/app/nadi.css`: component styles ported from the prototypes. Colours, torn edges and marker strokes are in `src/app/shapes.css`.
- `src/lib/shapes.ts`: the drawn shapes. A book's poster comes from its id and a club's scrap from the club's, so neither ever changes.
- `messages/`: interface copy in both languages.

## Environment variables

Names and placeholders are in [.env.example](.env.example).

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Safe in the browser |
| `SITE_URL` | Public address without a trailing slash, used in emailed links. Server only |
| `RIGHTS_CONTACT` | **Required before launch.** Where rights holders can ask for a cover to be removed. Also the contact in the privacy policy and terms. Shown publicly, so not a personal address. Without it, readers are not offered the request |
| `OPEN_LIBRARY_CONTACT` | Optional, server only. An address Open Library can write to about our requests, sent to them with each one. Use a shared address, not a personal one |
| `SUPABASE_SECRET_KEY` | Server only. Bypasses row level security. Used only to delete an account's auth user |

## Hosting on Supabase and Vercel

Live since 2026-12-29 at <https://nadi-rosy.vercel.app>: Supabase project `nadi` in Mumbai and Vercel project `nadi`, with functions in Mumbai too.
Merging to `main` publishes the site. Previews need a Vercel login, but they use the same database as the live site. Every change to hosted
settings needs the owner's approval.

To set it up again from nothing:

1. Create the Supabase project, then `npx supabase link` and `npx supabase db push --remote` (without `--remote` it targets the local stack). **Never pass `--include-seed`.**
   The push also creates the `avatars` bucket: public to view, 2 MB, JPEG, PNG or WebP, one file per person.
   Then run `supabase/seeds/books.sql` once in the SQL editor: 20 books, no people.
   The first 11 migrations went in through the Supabase connector instead, which dates each one by when it ran. Their versions in
   `supabase_migrations.schema_migrations` were then set to match the filenames, so `db push` does not run them again.
2. In Supabase Auth settings:
   - Site URL: the production address. Redirect URLs: `https://<production address>/auth/confirm**`.
   - Turn on **Confirm email**, and minimum password length 8. Until the capstone is graded, the hosted project keeps Confirm email off by the
     owner's decision (see `docs/LAUNCH.md`). Sign-up follows the setting by itself: off signs people in at once, on sends them to their email.
   - Turn on **Confirm phone** while leaving phone sign-in off. Only then does sign-up hide that an address is already registered.
   - Turn on **Secure password change**.
   - Set up a custom SMTP provider. Supabase's own mailer is limited to a few messages for team members, and free projects cannot edit templates without one.
   - Paste `supabase/templates/confirmation.html` and `recovery.html` into the email templates. With the default templates, links work only in the browser that asked for them.
3. In Vercel, import the repository, choose Mumbai (`bom1`) for functions, and set the variables above. Add `SUPABASE_SECRET_KEY` as a Secret, for
   Production only. New values apply from the next deployment.

Search engines are asked not to list the site, by the `X-Robots-Tag` header in `next.config.ts`. Remove it at the public launch.

`supabase/config.toml` configures the local stack only, including its generous email limits. Do not `config push` it.

### Remove a book cover

For a rights holder's request, or a picture that should not be there: covers a reader found or uploaded. Run it as an administrator, in the SQL editor of the Supabase dashboard.
The book's id is in its address, `/books/<id>`; the language is `ar` or `en`.

```sql
update public.book_covers set removed_at = now()
where book_id = '<id>' and language = '<language>' and removed_at is null and undone_at is null;
```

The drawn cover returns as copies expire: within a day, or within five minutes for an uploaded picture. An uploaded picture is also erased
at once, and that book takes no more uploads. The book can never have the same cover again, and its reader cannot undo
this. To take one image off every book that has it or had it, use `where cover_id = <number> and removed_at is null` instead; the number
is in the image's address, after `?v=`. Do not delete the row: that would let it be chosen again. `undone_at` is something else, the
reader's own change of mind.

### If a release goes wrong

- **App:** promote the previous deployment in Vercel. It takes effect at once and does not touch data.
- **Database:** migrations only go forward. Write a new migration that undoes the change; do not edit or delete one that has been pushed.
  Take a backup before a migration that drops or rewrites data (`npx supabase db dump --remote --data-only -f backup.sql`) and keep it out of the repository.
- **Leaked secret key:** rotate it in Supabase, update Vercel, redeploy.
