# NADI design

Open `prototypes/index.html` in a browser: 14 surfaces, 132 states, each in Arabic and English. No server or network needed;
keep the `prototypes/` and `public/art/` folders where they are. The dark strip at the top switches states and is not part of the product.

If this file and a prototype disagree, this file wins. If either disagrees with `ARCHITECTURE.md`, that wins.

## The idea

A bookmark ribbon. It is the one ornament in NADI and it always means **"this is a place in the book"**.
It hangs from the **reading line**, a rule with one tick per section in reading order. The line appears wherever position matters:
signed-in home, the journal, "Where are you in the book?", and the finished-book page, where two ribbons mark the first thought and the last.
The dot of the ن in the Arabic wordmark, and the I in the Latin one, are that ribbon.

Everything else stays quiet: cloth-bound covers, paper surfaces, square corners, almost no shadow.

## Colour carries privacy

| Token | Meaning |
|---|---|
| `journal` (wheat) | **Private.** Only this reader sees what sits here. |
| `club` (sage) | **Shared.** Other people can see what sits here. |
| `paper` | The page. |
| `sheet` | Inputs, dialogs, neutral messages, and the "now" page of a reflection. |
| `green` | Actions and links. |
| `fig` | The ribbon, section labels, focus ring. Never a button. |
| `error` | Errors and destructive actions, always with an icon or words. |

Never use wheat or sage as decoration. Colour is never the only signal: pair it with the lock, people or globe label
(`common.onlyYou`, `common.membersOnly`, `common.publicToAll`). On the share page and the new-discussion form that label follows the audience choice.

Computed WCAG ratios (rounded down). Text needs 4.5, control borders 3.

| | paper | sheet | journal | club | fig-tint | error-tint |
|---|---|---|---|---|---|---|
| ink | 12.75 | 13.79 | 10.99 | 11.01 | 11.10 | 11.28 |
| ink-soft | 6.46 | 6.99 | 5.57 | 5.58 | 5.63 | 5.72 |
| green | 8.45 | 9.14 | 7.28 | 7.30 | 7.36 | 7.48 |
| fig | 7.87 | 8.51 | 6.78 | 6.80 | 6.86 | 6.96 |
| error | 6.58 | 7.12 | 5.67 | 5.69 | 5.73 | 5.82 |
| edge (borders only) | 4.02 | 4.35 | 3.47 | 3.47 | 3.50 | 3.56 |

`sheet` text on `green` is 9.14, on `green-deep` 12.26, on `error` 7.12, on `ink` 13.79. `rule` is 1.42 on paper, so it is for dividers only.

## Type

- **Markazi Text** (`font-book`): titles, thoughts, posts. One family drawn for both scripts, so `مزرعة الحيوان` and `Animal Farm` match in one line.
- **IBM Plex Sans Arabic** (`font-ui`): controls, labels, help, metadata. It includes the Latin.

Both are SIL Open Font License.

```ts
import { IBM_Plex_Sans_Arabic, Markazi_Text } from 'next/font/google'
const markazi = Markazi_Text({ subsets: ['arabic', 'latin'], variable: '--font-markazi' })
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600'], variable: '--font-plex' })
// <html className={`${markazi.variable} ${plex.variable}`}>
```

| Class | Use |
|---|---|
| `text-display` | Guest home headline only |
| `text-head` | One `h1` per page |
| `text-thought` | A reader's words on the reflection page |
| `text-title` | `h2`, dialog titles |
| `text-read` | Thoughts, posts, replies, text areas |
| `text-body` / `text-note` | Interface / metadata. 14px is the floor. |

Leading changes with script through `:lang(ar)` in `tokens.css`, so set `lang` on content whose language differs from the page. No letter-spacing, no uppercase, no italics.

## Space and shape

- Gaps: 8 inside a group, 16 between related things, 32 between groups, 48 to 64 between page sections. Panels pad 16 to 20 on phones and 28 from 640px.
- Page `max-w-page` (72rem), prose and forms `max-w-measure` (38rem). Side padding 16, then 40 from 900px.
- `rounded-paper` 2px for surfaces, `rounded-control` 4px for controls, `rounded-round` for avatars and dots. `shadow-book` is for covers and menus.
- Main layout change at 900px: the tab bar becomes header navigation and columns appear. Below that, one column.

## Component states

| Component | Rules |
|---|---|
| Button | 48px tall (44 in lists). Primary is green; one per form. Secondary has an `edge` border. Destructive is `error`. Hover `green-deep`; press moves 1px. While submitting: keep the width, show the "-ing" label, set `aria-disabled`, ignore repeats. |
| Text link | Underlined, 44px target. |
| Field | Label above, always visible. Help below. Error below help with icon, 2px `error` border, `aria-invalid`, `aria-describedby`. 16px text minimum, so iOS does not zoom. |
| Focus | 3px `fig` outline, 2px offset, on every interactive element. Segmented controls and the photo button show it on their label. |
| Message | Sheet background with a thick start edge: green for success, ink for waiting, error tint for failure. Beside the form it concerns. `role="status"`, or `role="alert"` for errors. Not a toast that disappears. |
| Failed save | Text stays in the field, the message says so, the button works again. |
| Loading | `common.loading` text plus bars in the shape of what is coming, in pale green, never gray. Covers have their own rule, below. |
| Empty | Say what is true, then offer the next step the person is allowed to take. Drawings only when the page is otherwise empty. |
| Dialog | Native `<dialog>`. The title names the thing; the confirm button repeats the verb. |

Motion: the ribbon drops once in 0.6s, the second 0.45s later. Covers lift 4px on hover. A cover on its way blinks and turns a small spinner. Nothing else moves. `prefers-reduced-motion` turns it all off.

### A cover on its way

A published cover can take seconds, and a frame is never gray or empty meanwhile.

- The book's own cloth cover stands in the frame from the first paint, growing gently paler and back every 1.6s, with a spinner above its label. The published
  cover fades in over it in 0.35s. Same 2:3 frame, so nothing moves. These signs start after 0.2s, so a cover the browser already has shows none.
- A cover to choose has no cloth cover of its own: plain green with the spinner. The rows shown while searching look the same.
- If it fails, NADI asks once more by itself. After that the cloth cover stays, still. The finder then offers "Try again".
- With reduced motion, a still clock on a paler cover replaces the spinner and the blinking.
- Screen readers hear nothing for covers in lists. The finder says once that pictures take a few seconds (`cover.picturesComing`).
- Without JavaScript the published cover simply covers the cloth one when it arrives.
- The prototypes show covers already loaded, and still use the older sand-coloured bars and frames for loading.

### Reading line

`position = at / total`. Place the ribbon at `inset-inline-start: calc(position * (100% - ribbonWidth))`. It is decorative (`aria-hidden`);
the native `<select>` beside it is the control. Above about 24 sections, draw ticks per part instead of per chapter.
Omit the line when a book has no ordered sections.

## Right to left

- Logical properties only. Arabic is not a mirrored afterthought: the first thought sits on the right page because reading starts there.
- Mirror arrows (`rtl:-scale-x-100`). Do not mirror the search icon, check, clock, or book art.
- **Names and titles** a person typed: `<bdi lang dir="auto">`, aligned with the page.
- **Paragraphs** a person typed: `dir="auto"` on the block, so an English reply in the Arabic interface starts at the left.
- **Text inputs**: `dir="auto"`. An empty field falls back to LTR in Chromium, which strands the Arabic placeholder and caret. Give every such field a
  placeholder (a single space if there is none) and add
  `html[dir=rtl] :is(input,textarea)[dir=auto]:placeholder-shown { direction: rtl }`.
- Email and password fields are always `dir="ltr"`.
- `messages/*.json` wraps names and titles in U+2068/U+2069 isolates, so mixed titles hold together where markup is impossible (page titles, `aria-label`, notifications).
  They are invisible, but a test that matches the exact text must include them or match a part.
- Arabic digits: plain `ar` prints 0-9 in Node 22. The copy works with either set; see owner decisions.

## Copy

- Arabic is written for Arabic readers, not translated. Buttons are verbal nouns (`حفظ الخاطرة`) and sentences avoid gendered second-person verbs, so nobody is addressed as the wrong person. Keep both habits.
- Vocabulary: thought `خاطرة`, final reflection `التأمل الختامي`, club `نادٍ`, host `المضيف`, discussion `نقاش`, activity `المستجدات`, section `قسم`, place `موضع`.
- Every Arabic plural has all six forms. Run counts through ICU; never join a number to a noun by hand.
- `participation.post{Start}{Reply}` has one sentence per permission pair. Build the plain-language rules as `join*` + `post*`.
- Section labels are stored as `label_ar` and `label_en`. When someone enters a number of chapters, fill both from `section.chapter`. Print the one for the interface language and fall back to the other. Print a host's or reader's own label exactly as typed.
- `common.sample` is for development seed data only. Production never shows it.

## Surface notes

- **Spoilers.** Gated text is absent, not blurred. In the prototypes each state is a separate `<template>`. Say which section is hidden; never say how many discussions or give a title. "Reveal it this once" does not change the reader's saved place; "I've reached" does.
- **Chapters added later.** A book without them says "Chapters not set yet". Only the reader who added it sees "Add chapters", with the same fields as adding a book, minus "I'm not sure yet",
  and is told that everyone will see them. "Edit chapters" stays until someone uses them; then a plain note says why they are fixed, with no disabled button. Others see no control and
  can still name their place themselves. If the chapters change while someone is writing, their text stays and they choose the section again. No prototype shows this.
- **Finding a cover** (`book-cover`). Only the reader who added the book sees "Find a cover". The sentence about Open Library sits under the button, before anything is sent,
  and it must stay true: the server does the search, sending only title and author, and candidate pictures come through NADI, never straight from Open Library to the browser.
  - Choosing is one press per candidate. The button's accessible description is that candidate's title, year and language, since every button reads the same.
  - Nothing found is a normal end, not an error: no red, no retry, one button back to the book. "Too many" has no retry either, because it would fail again.
  - A candidate whose picture fails cannot be chosen, so nobody saves a cover unseen. Its 2:3 frame waits in green while it loads.
  - Every page with an Open Library cover links to that edition there, and offers "Ask to remove this cover" to everyone, signed in or not.
  - **Open question:** the removal address. The app reads it from `RIGHTS_CONTACT` and hides the request until the owner has chosen one. The prototype prints `[RIGHTS_CONTACT]`.
  - **Changing and going back.** The reader who chose may do both at any time. "Go back" is offered however the search ended, since undoing a mistake must not
    depend on Open Library. "Back to the book" sits beside it, so looking changes nothing. When the other language still has a chosen cover, that one shows
    next, and the button and message say so. A cover taken down for its rights holder is never offered again (`cover.removed`).
- **Host reports.** Hosts read too. If the reported post is beyond the host's own place, ask before showing it (`host.beyondPlace`).
- **Club page.** Order on phones: club, join, place, discussions, later sections, rules. The participation sentence always sits under the join button.
- **Creating a club.** The book may be chosen first or last. Searching, choosing and changing it keep everything typed; only the sections follow the new book.
  Nothing is saved in the browser, since rules and descriptions should not stay on a shared computer.
- **Sharing.** Original on wheat, copy on sage, side by side. A thread needs a title, so offer the thought's first words, editable. The publish button names the club.
- **Finished book.** Both texts get the same size and space. The original has no edit control here. The elapsed time appears only once both exist. With no earlier thought, the page asks an open question and never invents one.
- **Profile.** Hidden things are not announced to visitors. Only the owner sees "Your shelf is hidden from others".
- **Launch day.** `home#launch-day-no-clubs`, `club#member-empty` and `book#journal-empty` are the normal first view, not edge cases.

## Artwork (`public/art/`)

- `wordmark-ar.svg`, `wordmark-en.svg`: use the one matching the interface language. Letterforms from Markazi Text, ribbon drawn for NADI. `mark.svg` for tight spaces, `favicon.svg` for the tab.
- `covers/cover-1..6.svg`: cloth for books with no cover image. Pick by a stable hash of the book id, so a book never changes cover. Lay the title and author on the
  paper label in HTML (see `.cover` in `prototypes/assets/nadi.css`), so Arabic shapes properly. Below about 64px wide, leave the label off; the title is beside it.
- `covers/*.webp`: published covers for the books listed in `src/lib/covers.ts`. Shown whole in the 2:3 frame, never cropped, with no paper label and no
  spine line, because the cover carries its own title. The interface language picks the edition; a club uses its own language, so all members see one cover.
  The book page names the publisher. Not licensed by the publishers: remove one by deleting its line and its file.
- `shelf.svg` guest home. `club-empty.svg` empty clubs. `journal-empty.svg` before a first thought. `shelf-gap.svg` nothing found. `door.svg` access and closed pages.
- All decorative: empty `alt`. All original, drawn for this project.

## Changing the prototypes

HTML in `prototypes/ar`, `prototypes/en` and `prototypes/index.html` is generated. Edit `prototypes/src/`, `tokens.css` or `messages/`, then run
`node docs/design/prototypes/src/build.mjs` (it needs `intl-messageformat`, which `next-intl` installs). A missing message key stops the build.

## Owner decisions

The owner approved this design on 2026-12-25, as built:

1. **Arabic name:** نادي.
2. **Digits in Arabic:** 2, not ٢.
3. **Colour:** fig as the signature, green for actions.
4. **Arabic headline:** `لكل كتاب خاطرة تستحق أن تبقى`.
5. **Light only.** No dark theme in v1.
