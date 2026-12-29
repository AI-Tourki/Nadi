# NADI v1: architecture and product decisions

`BRIEF.md` says what to build. This file records how we resolved what it leaves open.
If the two conflict, the brief wins: raise it with the project manager.

## Stack

- Next.js App Router, React, TypeScript strict, Tailwind CSS 4, npm.
- Supabase Auth, Postgres and Storage through `@supabase/ssr`. No ORM: SQL migrations plus generated types.
- `next-intl` for `/ar` and `/en` routes. It earns its place: locale routing, plurals (Arabic has six forms) and server rendering.
- Vitest for pure logic and database tests against a real local Supabase. Playwright for browser journeys.
- Any other dependency needs a reason in the commit message.

## Where the rules live

1. **Privacy and permissions: Postgres.** RLS on every table, narrow grants, and functions for state changes.
   The UI hiding a button is never the protection.
2. **Spoilers: server queries.** Spoiler gating is a reading aid, not a secret: a member may choose to reveal.
   But the server must not send gated titles, excerpts, bodies, or revealing section names until the reader asks.
   CSS blur over text that was already sent is a bug.
3. **UI: components.** Server Components by default. Mutations are Server Actions that validate, call Supabase as the
   signed-in user, and return typed results.

The service-role key is used in one place only: account deletion. It is imported behind `server-only`.

## Data model

| Table | Purpose and key rules |
|---|---|
| `profiles` | Public identity. Never contains email. `show_shelves`, `show_progress`, `show_clubs` default to false. |
| `books` | Shared catalogue, public read. Arabic and English title/author; at least one title. `search_text` is normalised. |
| `book_sections` | Ordered sections of a book. `label_reveals_plot` marks names that must be hidden until reached. |
| `shelf_entries` | One per (user, book). Status, current section, started/finished dates. Owner only. |
| `journal_entries` | Owner only, always. `kind` is `thought` or `reflection`. Stores section id plus a snapshot of label and order. |
| `clubs` | Exactly one book. Host, name, discussion language, rules, `join_policy` (open/approval), `start_policy` and `reply_policy` (members/selected), `archived_at`. |
| `club_sections` | The club's own ordered stopping points, copied from the book or set by the host. Optional `book_section_id`. |
| `club_members` | One per (club, user). Status `pending`, `approved`, `removed`. `is_selected` grants posting where policy is `selected`. |
| `club_progress` | One per (club, user). Owner only: hosts cannot see how far a member has read. |
| `club_visits` | One per (club, user). Owner only. When the reader last opened the club. |
| `threads`, `replies` | Club content. A thread has a club section and `visibility` (`members` or `public`). |
| `shared_entries` | Owner-only link from journal entry to thread. Kept off `threads` so nobody else learns a post came from a note. |
| `reports` | Visible to the reporter and the club's host. |
| `notifications` | Recipient only. Stores kind and ids, never quoted text. |

### Decisions

- **Host.** `clubs.host_id` is the only source of host authority. No role column that a member could try to set.
- **Membership changes** (join, approve, decline, remove, grant posting) go through database functions. Clients get no
  direct update grant on `status` or `is_selected`. `removed` is kept so a removed person cannot rejoin an open club.
- **Joining twice** is a no-op that returns the existing membership.
- **Declined is not removed.** Declining deletes the request, so the person may ask again (rate limited). Removal is final.
- **Public previews.** The author, not the host, chooses "members only" (default) or "also visible to visitors" when posting.
  Replies are always members only. Previews still obey spoiler gating.
- **Spoiler position.** Unknown progress shows only sections marked spoiler-free (position 0, "Before you start").
  Known progress N shows sections up to N. Guests' position is a cookie. Comparing uses section order, never page numbers.
- **Journal position to club section.** If the note's `book_section_id` equals a club section's `book_section_id`, preselect it.
  Otherwise the reader must choose. Never guess from labels or numbers.
- **Club progress** is seeded from the shelf only on an exact section match; otherwise ask. After that, whichever the reader
  updated most recently counts.
- **Writing moves the place forward.** Saving a thought at a later section, or when no place is set, moves the shelf there in the same
  transaction (only while the book is being read), and the confirmation says so. It never moves anyone back, on the shelf or in a club.
  A place in the reader's own words fills an empty place only; it never replaces a section, nor is it replaced by one.
- **Sharing** inserts a new thread with copied text and a row in `shared_entries`. Editing either side never touches the other.
  The reader may edit the copy before publishing; exactly the text they confirmed is published, never the note re-read from the database.
  A title is offered from the thought's first words and may be left blank; lists then show the start of the text, under the same gating.
- **Finishing.** The earliest thought is offered first and the reader can pick another. One reflection per shelf entry, enforced by a
  partial unique index, so refresh and reopen edit the same reflection. Deleting the original keeps the reflection.
- **Repeat submissions.** Creates carry a client-generated UUID with a unique constraint per author; a retry returns the first row.
- **Duplicate books.** Similar titles are shown before a book is added, and the person can still add a different book with the same
  title. No unique constraint on title.
- **Arabic search** folds alef forms, ta marbuta/ha, alef maqsura/ya, removes tashkeel and tatweel, then uses `pg_trgm`.
- **Rate limits** are enforced in Postgres per user over a time window, on books, clubs, joins, threads, replies and reports.
- **Reports.** The host can keep the post, move it to a later section (fixes a mis-tagged spoiler), or remove it.
- **Profile clubs.** Hosted clubs are always public. Joined clubs appear only if the person opts in and the club has open joining;
  approval-club membership is never shown. `club_members.joined_openly` records how each person joined, so a host who later opens an
  approval club does not expose the people who joined it privately.
- **Avatars** use one fixed path per person, `<user id>/avatar`, so nobody can fill the bucket. The profile stores when it changed, which
  versions its address. Pages show it through `/api/avatars/[id]`, which passes on only what our own upload makes: anyone signed in can write their
  own photo straight to storage, and a small file can open as a huge picture. The bucket stays public, but no page points at it.
- **Finished means reached.** Marking a book finished opens every section of its clubs, even where sections do not match exactly.
  Authors can always open their own posts.
- **New in your clubs.** `club_visits` stores when a reader last opened a club. Owner only, like progress.
- **Auth.** Email and password with email confirmation and a reset route. The `next` parameter accepts same-site paths only.
- **Caching.** Anything that depends on a user is rendered dynamically. Next.js Cache Components stay off. No personal or member-only data in shared caches or metadata.

### Deleting an account

Shown in plain words before a typed confirmation:

- Profile, avatar, shelf, journal, reflections, memberships and notifications are deleted permanently.
- Their threads and replies lose name and text. Where others replied, a "removed by its author" placeholder stays so other
  people's replies survive. Posts nobody replied to disappear.
- Clubs they host with nobody else in them are deleted. Others are archived: readable by members, closed to new posts and joins.
- Steps run so an interrupted deletion can be retried safely; the auth user goes last.

## A book's sections

A book may be added before anyone knows its chapters. Readers then name their place in their own words, and hosts set their own stops.

- **Who.** Only the reader who added the book may set its sections, through `set_book_sections`. Nobody else is offered it.
- **Until someone uses them.** A typo should not be permanent, so they may be replaced while no shelf place, thought or club stop, from
  anyone, is tied to one. After that they are fixed, because other people's places hang on them. "Before you start" never counts.
- **One transaction.** The function locks the book and its sections before it looks. A thought or club being saved at that moment is
  finished and seen, or refused; it never loses its section silently. The page then shows the new sections and keeps what was typed.
- **Nothing is matched up.** Places and notes in a reader's own words stay as they are, and existing clubs keep their own stops.
  A similar name is not evidence of the same place.

## Book covers

The owner decided on 2026-12-27 to show real covers without asking publishers first, and accepts that a rights holder may
ask for one to be removed. Never describe a cover as licensed. The generated covers stay as the fallback for every book.

Covers for books that readers add come from Open Library:

- **Our server looks them up.** Readers' browsers never contact Open Library or archive.org, so no outside site learns who is
  looking at which book. We send the title and author only, and only when a reader asks for a cover.
- **A person confirms the match.** Searches return portraits and other-language editions, so nothing is attached automatically.
  Only the reader who added the book may choose, one cover per language.
- **We store the Open Library cover number, not the image.** Open Library asks sites to link to its images and says nothing about
  keeping copies, so the image passes through our server with a one-day cache.
- **Served by book, not by cover number:** `/api/covers/[bookId]/[language]`. A route taking any number would be an open proxy.
- **Only covers we found.** The server accepts and previews a cover number only when its own search returned it for that book. The
  answer is kept in the database for a day, so previewing and choosing never search. Next's own cache does not fit: it does not
  share entries between an action and a route handler. Someone who calls the database function directly skips that check, but can still only name an Open Library
  cover, once per language, on a book they added. Closing that would need the service-role key in a second place.
- **Which cover shows.** Ours from `src/lib/covers.ts` first, and then no search is offered. Otherwise the one chosen for the wanted
  language, then the other language's, then NADI's own poster.
- **Never in the way.** Covers load after the page, and only when near the screen. The poster shows until they arrive. One that
  fails is asked for once more, with `retry=1` in its address, because the plain address would be answered from the cached 404.
- **Asking for removal.** Every published cover's book page says where rights holders can write, once `RIGHTS_CONTACT` is set.
- **Undoing is not a takedown.** Everyone sees a chosen cover, so one wrong tap must not be permanent: its reader may change it or go
  back to the poster. That sets `undone_at`, and the same cover may be chosen again. A takedown for a rights holder sets
  `removed_at`, which only the owner's SQL can do and no function clears.
- **Removal sticks.** Marking a cover removed hides it within a day and stops it being chosen again for that book, even if its reader
  had already moved on to another. The row stays, and a different cover may be chosen. How: README, "Remove a book cover".
- **A reader's own picture** is an ordinary row in `book_covers` with `uploaded` set and a number above 2,000,000,000, so replacing, undoing and
  taking down work the same. The picture is in `private.cover_pictures`, not in storage: a public bucket keeps serving a file whose link is
  gone, and the owner's SQL cannot delete one. Hiding the cover for any reason, or deleting the account, erases the picture in the same step.
- **Uploads are cleaned twice over.** The browser sends a smaller copy, the server decodes and re-encodes it, and the table takes only one plain
  WebP image with nothing attached. 20 a day per account. shortcut: at most 1,000 pictures of 150 KB, move them to storage when that is near.
- **Good manners.** Use cover numbers, which are not rate limited, never ISBN image links. Send a User-Agent naming NADI, cache
  search answers, stay under one search a second, and link back to Open Library on the book page. The database hands out the
  search times, so the limit holds across every server instance.
- **Search by words, not by the title field.** The title field misses Arabic editions filed under the original title. If title and
  author find nothing, the title is tried alone, because authors are often recorded only in Latin letters.
- **Limit.** Open Library is not meant for high-traffic commercial services. Review this if NADI grows or starts charging.

## About the author

The book page introduces the author in the reader's language, from Wikipedia. `src/server/wikipedia.ts` is the only code that asks.

- **The author, never the book.** An article about a book tells its story.
- **A wrong person is worse than nobody.** Exactly one person must pass all of this: the name is one of theirs on Wikidata, letter for
  letter apart from spelling variants; they are a human and a writer; and their own article mentions this book. A one-word title must
  stand there as a title. Anything else shows nothing, and so does a missing article in the reader's language.
- **Only the author's name leaves NADI**, from the server. The book is compared here, so it is never sent. Readers' browsers never
  contact Wikipedia. Requests carry our public address, as Wikimedia asks, and no email address.
- **Never in the way.** The page is sent first and the introduction follows it. The whole lookup may take 8 seconds, once a week for each book and language. Answers, also "nobody",
  are shared and kept for a week. A failure is not kept; that server then stays quiet for a minute.
- **Untrusted text.** Shown as plain text, at most two sentences. The link is built here, so it can only lead to Wikipedia.
- **Credit.** The text is CC BY-SA 4.0: name and link the article, link the licence, and say it was shortened.

## Not in v1

Host transfer, closing a club without deleting the host's account, direct messages, recommendations, payments, author dashboards, email notifications, resource libraries, AI features.

## Local database

NADI has its own Colima profile so it never touches other projects. Do not change the active Docker context.

```bash
DOCKER_HOST=unix://$HOME/.colima/nadi/docker.sock npx supabase start
```

Use ports 55321 and up in `supabase/config.toml` to avoid collisions with other local Supabase stacks.
