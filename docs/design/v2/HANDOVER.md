# Building the new look

Design: `prototypes/index.html`. Rules: `DIRECTION.md`. This changes looks and a few words. It adds no feature, table, route or permission.
Markup and class names in the prototypes are a guide; `prototypes/src/v2.css` can be carried over largely as it is.

## Before you start

- **One switch, not a slow mix.** Old and new pages side by side would look broken. Build on a branch and merge when all routes are done.
- **Keep the behaviour.** `use-submit`, `Arrived`, `usePicture`, server gating and focus handling stay. Most work is in `nadi.css`, `ui.tsx` and `form.tsx`.
- **Physical left and right:** strokes and tears are drawn for one direction, so their CSS has a `[dir=rtl]` twin. Nothing else should.
- **Tests:** exact-text checks on the home page headline will fail and need the new words.

## What replaces what

| Today | New | Notes |
|---|---|---|
| `docs/design/tokens.css` | Values in `prototypes/src/build.mjs` (`vars`) and `shapes.mjs` (`C`) | Same idea, new names. `journal` → `private`, `club` → `shared`, `green` → `blue`, `fig` → `violet`. |
| Markazi, Plex (`layout.tsx`) | Rubik with `next/font/google`; Playpen Sans Arabic with `next/font/local` | Use the subset files in `prototypes/assets/fonts/`. Google's Latin file is 196 KB against 58 KB. Do not preload Playpen. |
| Wordmark SVGs (`layout.tsx`) | Text in Rubik 900 with the lime swipe | Icons are listed below. |
| `ReadingLine` | `.way` | Takes a start and an end. Keep the rule for more than 24 sections. |
| `Cover`, `coverNumber`, `cover-1..6.svg` | `poster()` in `shapes.mjs`, drawn as inline SVG | Port to TypeScript with its hash. The hash must use the book's id only, so a book never changes poster. |
| `CoverImage`, `Waiting` | `.cover.coming` with `.spin` | Same timing. `Waiting` without a book becomes a poster with no words. |
| `CandidateRow` | `.candidates` | Give it a poster made from the candidate's own title. |
| `Who`, `Msg`, `Avatar`, `PersonLink`, `BackLink` | Same components, new styles | `Msg` gains an eye icon for "revealed" and "how others see you". |
| `Empty` | Same component, new art names | `club-empty` → `one`, `shelf-gap` → `gap`, `door` → `door`, `journal-empty` → `pencil`, crash → `tipped`. |
| `Skeleton` | `.bars` | Pale violet. |
| `BookCard`, `ClubRow` | `.books`, `.club` | The club's scrap comes from its id. The whole card is one link. |
| `ThreadRow` | `.bubble` with `.by` below | Pinned ones are filled and larger. |
| `PlaceForm` | `.mine.where` | It is private, so it moves to private paper and gains the lock label. |
| `LaterSections`, gated thread | `.closed` | Closed eye, not a lock. |
| `MembershipBox` | `.mine-status` | Its text can be long: the column is limited to 19rem. |
| `Composer`, `JournalEntries`, `EditEntry` | `.compose`, `.entries` inside `.mine` | Only the reader's own words are in handwriting, including while typing. |
| `ReflectionForm` and the reflection page | `.sheet` with two `.half` | On phones the tape needs the seam's height: see `seam()` in `proto.js`, or place the tape inside the second half. |
| `ShareForm` | `.copying` | |
| `Radios`, `Check`, `Segmented`, `TextField` … | `.choices`, `.check`, `.seg`, `.field` | |
| `.subnav`, `.subnav.side` | Same | |
| `SectionsEditor`, `FindCover`, `CoverRemoval` | `.keeper` under the book's heading | Together, below what every reader sees. |
| `GuestHome`, `ReaderHome` | `home`, `reader-home` | |
| `public/art/*.svg` | `prototypes/assets/art/*.webp` | Six cut-outs, 5 to 66 KB, plus a 2 KB grain tile. |

New small helpers, both pure and worth a unit test: `depth()` (how far a phrase drops, for the marker) and the marker component. In `messages/`, mark the words with a tag, such as `<m>مع بعض</m>`, and render with `t.rich`.

## Icons

All in `prototypes/assets/art/`, shown at real sizes in `prototypes/parts.html`. The letter ن, drawn for NADI.

| File | Goes to | For |
|---|---|---|
| `favicon.svg` | `public/art/favicon.svg` (replace) | Browser tabs. `layout.tsx` already points to it. |
| `favicon.ico` | `src/app/favicon.ico` (replace) | Older browsers and direct requests. Holds 16, 32 and 48px. |
| `apple-touch-icon.png` | `src/app/apple-icon.png` (new) | iPhone and iPad home screens, 180px, square. Next adds the tag itself, but `layout.tsx` sets `icons` by hand: check that the page's head has all three. |
| `mark.svg` | `public/art/mark.svg` (replace) | Tight spaces on paper or white, 24px and up. Not for dark or lime surfaces; use `favicon.svg` there. Nothing uses it today. |

`apple-touch-icon.svg` is only the drawing behind the PNG. To change an icon, edit `prototypes/src/icons.mjs`, then run `build.mjs` and `src/art/icons.mjs`.

## Words to add to `messages/`

| Key | Arabic | English |
|---|---|---|
| `home.title` (replace) | الكتب تحلى لما نقراها `<m>`مع بعض`</m>` | Books are better when we read them `<m>`together`</m>` |
| `home.intro` (replace) | منصّة لأندية القراءة. اختر كتابك وانضم لنادٍ تقراه وتناقشه مع أعضائه. | A home for book clubs. Choose your book, then join a club that’s reading it and talk it over with its members. |
| `home.explore` (new) | استكشف الأندية | Explore clubs |
| `home.journal` (new) | لكل قارئ دفتر خاص في نادي. يعمل من دون نادٍ، ولا يقرؤه أحد غيره. | Every reader also gets a private journal on NADI. It works without a club, and nobody else can read it. |

The first three are the owner's words in Arabic. Do not correct their spelling. Check `meta.siteTitle` and `meta.siteDescription` against the new message too.

## Small behaviour changes to make

1. The main button on the guest home goes to `/discover?tab=clubs`.
2. On Discover, tell "no clubs at all" from "no club matches". With no search and no language chosen, use `home.noClubsTitle` with `discover.clubsEmptyBody`, and hide the language filter. Today it says "No club matches yet", as if the visitor had searched for something.
3. In that state offer guests "Create a club" too. `/clubs/new` already explains that it needs an account.
4. "Your clubs" on the reader home shows a dot beside clubs with news. The words already say so.

## Order

1. **Base**: tokens, fonts, buttons, fields, choices, messages, header and tab bar. Then look at every page: it will be plain but whole.
2. **Shapes**: marker, scraps, tears, posters and cover loading, with their tests.
3. **Homes and Discover**: what most people see first.
4. **Book page and cover finder.**
5. **Club and discussion**, then sharing.
6. **Reflection.** Leave time for it. It is the most delicate layout.
7. **Desk pages, forms, sign-in, not found.** Mostly done by step 1.
8. Remove the old art, fonts and unused CSS. Run the browser journeys, axe, and layout shift on book pages and both homes.

## Watch for

- **Weight.** The Arabic guest home is about 420 KB before app code. Set width and height on every cut-out, and load those below the first screen lazily.
- **Inline SVG.** Every poster and scrap is in the HTML: under 1 KB and about 7 KB before compression. On long lists, round the scrap's points or cache them as files.
- **CSS masks** make the torn edges. Check Safari first: it was not tested here.
- **Handwriting and long text.** Use the smaller size over 160 characters. On the reflection page both halves take the size the longer one needs.
- **Long club names** over 28 characters use the smaller heading.
- **Rate-limit message.** `FailureMsg` shows "Something went wrong on our side" above "That's a lot in a short time". The two disagree. This is in the app today and the design only shows it.
