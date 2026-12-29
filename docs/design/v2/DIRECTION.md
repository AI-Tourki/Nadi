# NADI, new look: direction

Every screen of the bold style: 17 screens, 207 states, Arabic and English. Open `prototypes/index.html`. No server or network is needed.
**Approved by the owner on 2026-12-27.** Once the build is merged, this file replaces `docs/design/DESIGN.md` for looks; its rules on spoilers, copy and right-to-left stay. Until then the live app uses `docs/design/tokens.css`.
The order to build in is in `HANDOVER.md`.

## The idea

**The book is the table.** The main picture is an open book on four legs, with mismatched empty seats around it. It says "club" with no photographs of people and it is
still true on a day with no members. An empty club shows the same table with one chair. The same world supplies the rest: a shelf with a gap (nothing found), a book that is a door (signing in, members only, account deleted),
a pencil (no journal yet) and a chair knocked over (the page stopped working).

**Private is written by hand. Shared is printed.** That one rule carries the whole system.

| | Private: only this reader | Shared: other people can see it |
|---|---|---|
| Shape | Squared paper with a torn edge | Rounded speech bubble with a tail to its author |
| Letters | Handwriting (Playpen Sans Arabic) | Print (Rubik) |
| Label | Lock, `common.onlyYou` | People or globe, `common.membersOnly` / `common.publicToAll` |
| Colour | Violet tint | Lime tint, or white with an ink outline |

Remove the colour and the first three still tell them apart. The lock now means private and nothing else: "beyond your place" uses a closed eye, and "host approves" uses a person.
Interface text on private paper (labels, questions, buttons) stays in Rubik. Only what the reader wrote is in handwriting. Sharing a thought will therefore visibly turn handwriting into print.

## Colour

| Name | Value | Job |
|---|---|---|
| paper / sheet | `#fff8ee` / `#fffdf9` | Page / fields and cards |
| ink / soft | `#0e0b1f` / `#4b4660` | Text / secondary text |
| blue / deep | `#1a1af0` / `#0f0fb3` | Actions and links / hover |
| lime | `#c6f91f` | The marker: this word, this place, this tab. Never text on a light surface. |
| violet | `#6a35f2` | Rules, outlines, focus |
| private / half / room | `#e8e0ff` / `#f4efff` / `#d3c4ff` | Private paper / the two halves / the room they lie in |
| shared | `#ecfac0` | Bubbles |
| error / tint | `#b80f2e` / `#ffe3e0` | Errors, always with an icon and words |
| tomato, mint, lilac, sand | `#ff5436` `#9fe0bd` `#b79cf5` `#efd9a7` | Covers, club scraps and letter avatars only |

Computed WCAG 2 ratios, rounded down. Text needs 4.5; control borders and focus need 3.

| | paper | sheet | private | half | room | shared | lime | error tint |
|---|---|---|---|---|---|---|---|---|
| ink | 18.33 | 19.02 | 15.22 | 17.15 | 12.06 | 17.49 | 15.62 | 15.93 |
| soft | 8.49 | 8.81 | 7.05 | 7.95 | 5.59 | 8.10 | 7.23 | 7.38 |
| blue | 8.12 | 8.43 | 6.75 | 7.60 | 5.35 | 7.75 | 6.92 | 7.06 |
| violet (borders, focus) | 5.84 | 6.07 | 4.85 | 5.47 | 3.85 | 5.58 | 4.98 | 5.08 |
| error | 6.33 | 6.57 | 5.25 | 5.92 | 4.16, do not use | 6.04 | 5.39 | 5.50 |
| **lime** | **1.17** | **1.21** | **1.02** | **1.09** | **1.29** | **1.11** | | **1.02** |

White is 8.95 on the busy button (`soft`), 8.57 on blue, 12.07 on deep blue, 6.67 on error, 19.33 on ink. Lime is 6.92 on blue and 15.62 on ink, so it is the focus ring on both.
Ink on the cover inks: tomato 6.05, lilac 8.36, mint 12.76, sand 13.94.

Lime is invisible to many people on cream, so it always has a partner: the current tab is also heavier and has `aria-current`, the reading line has an ink edge and round ends, and chips carry ink words.

## Type

- **Rubik**, 400 to 900: everything printed. One family for both scripts, so an Arabic title and an English club name weigh the same on one line. Headlines 900, section titles 800, body 400.
- **Playpen Sans Arabic**, 400: the reader's own private words, and nothing else. Never below 18px (15px in the collage picture).

Both are in Google Fonts under the SIL Open Font License; licences are beside the files. I compared 13 heavy Arabic faces in the browser. Rubik kept its counters open at 900 and stayed readable at 17px.
No letter-spacing, no capitals by style, no italics. Body line height is 1.7 Arabic and 1.55 English; handwriting 1.8 and 1.6.

`next/font/google` serves the full Latin file of Playpen Sans Arabic, about 196 KB. The prototype's subset is 58 KB, so the app should self-host it and load it only on pages with private writing.

## The marker

- It is one pen. It marks the end of a page title in our own words, the book on the reflection page, the reading line, and "you are here". It is not used to decorate.
- **Any length:** a stroke is three pieces. The ends keep their shape and only the middle stretches (`strokes` in `src/shapes.mjs`). It wraps with its words.
- **Never through a letter:** the distance below the line follows the letters. `depth()` sorts a phrase into six kinds, from words that sit on the line (`كتاب`) to final ج ع ي and kasra marks.
- When the last word of a title has four letters or fewer, the word before it is marked too, so the stroke is never a stub. Under two characters there is no stroke.
- Names people typed are not marked, except the finished book. Desk pages (below) have no stroke at all.
- In a very large headline, put the marked words last so the stroke has clear space under it.
- The second form, the swipe, passes behind the letters. Ink on lime is 15.62, so it never hurts reading. Only the wordmark uses it.
- Three spark lines appear in the main picture and when a reflection has been saved. Nowhere else.

## Paper and pictures

- **Scraps** are generated outlines with an uneven white fibre edge. The same seed always gives the same shape. A club's scrap takes its colour and tear from the club's id, so two clubs for one book usually look different without a photo.
  Five colours repeat, so the club's name does the real work.
- **The tear** between two private halves is one line cut twice, so the halves truly fit.
- **Grain** is one 2 KB tile laid over flat colour.
- **Cut-outs** look like printed photographs but are original: modelled and rendered for NADI, then screened with dots and given a white edge. Source in `prototypes/src/art/`. No person, no stock, no licence to track.
- **Fallback covers** (`prototypes/parts.html`): 6 compositions, 7 ink sets, mirrored or not, chosen by the book's id. Shapes only, never a scene from the story, so none can pass for a real edition. The title sets its own size.
  Published covers sit on top when they exist and are always shown whole.

## Components

- **Buttons** 52px, radius 16, blue. On blue and ink surfaces they are paper. Secondary has a blue outline, destructive is red, "review deletion" is a red outline. Links are underlined and 44px tall.
  While working: grey-violet, a small turning ring, the "-ing" label, `aria-disabled`.
- **Fields** 52px or more, 2px violet border, label above, help below, error below that with an icon and a red border.
- **Choices** (radio buttons and checkboxes) are rows between thin rules, not boxes. The chosen one is heavier as well as filled.
- **Three-way switch** (shelf status, interface language): one outlined bar, the chosen part solid blue.
- **Tabs**: the current one is lime and heavier. On a wide screen they stand at the side. Counts are white on ink.
- **Messages** sit beside what they concern: ink outline for done and waiting, red tint for failed. Tick, clock, eye or warning sign says which.
- **Bubbles**: the pinned question is filled and very large; the others are outlined. The whole bubble is one link.
- **Public panel**: pale lime, rounded, no tail. The book page's clubs and the "what people read before joining" preview.
- **Calm lists** (activity, members, requests, your clubs): thin rules, no cards. New items have a blue dot and heavier words.
- **Reading line**: the part read is inked. On the reflection page the ink runs from the first thought to the end of the book.
- **Beyond your place** is the only ink-black block, on the club page and in front of a discussion. It gives no title and no count.
- **Avatars** without a photo are a heavy first letter on a cover ink.
- **Empty pages**: cut-out, large heading, one sentence, the next step the person may take. Never red.
- **Focus**: 3px violet with a 3px gap, lime on blue and ink.

### A cover on its way

NADI's own poster for that book stands in the frame from the first paint. It blinks gently every 1.6s with a small ring turning on it, starting after 0.2s, and the published picture then takes its place. The frame never changes size.

- Never grey and never empty. While searching, before any title is known, the posters have shapes and no words.
- A book with no published cover has nothing to wait for, so its poster is still from the start.
- In the finder, each candidate waits behind a poster with its own title. It cannot be chosen until its picture has appeared.
- With reduced motion, a still clock on a paler poster replaces the blinking and the ring.

### Loud pages and desk pages

The style is loud where people arrive, read and talk, and quiet where they work. Host tools and settings are **desk pages**: a smaller title, no marker stroke, no cut-outs, no torn paper, calm lists, one column of 44rem beside the tabs.
These lists have several actions on every row, and scraps, bubbles and strokes would compete with them. This was a judgement, not a comparison: no loud version was drawn. Three things stay, because they carry meaning: the lime tab, the bubble around a reported post, and the red frame around account deletion.
Forms (add a book, create a club, new discussion) sit between the two: a marked title, then calm rows.

## The reflection page

The two thoughts are two halves of one torn sheet. Before the reader answers, the halves lie apart and the second leans. When the answer is saved they slide together and a strip of lime tape
closes the tear, with the time between them written on it. It is the boldest idea in the product, but around the words there is only plain paper. Both halves always use the same text size, so neither thought outranks the other.
Only the paper leans; words and fields stay level.

## Sharing a thought

The original lies on the reader's side, in handwriting on torn paper. The copy is a form inside a speech bubble, in print. The paper overlaps the bubble's edge, so one leads into the other. The label in the bubble changes from people to globe with the audience.

## Motion

One moment per screen: the marker draws itself under the headline (0.55s), or the halves meet (0.6s) and the tape lands (0.25s). Covers lift on hover. `prefers-reduced-motion` removes all of it and nothing is lost.

The guest home is the exception: four slides show what NADI does, moving with the reading direction every 5 seconds. They stop once a visitor presses anywhere on them, wait while the keyboard is on them, and stay still with reduced motion. No arrows and no pause button: the owner's decision.

## Beyond the references

| References | Here | Why |
|---|---|---|
| Photographs of people and places | The book as a table, with empty seats | Works with no members and no photos, and never suggests people who are not there |
| Handwriting as decoration | Handwriting means private | The most charming detail now does a job |
| Lime for the logo, tabs, chips and cards alike | Bright lime is only the marker; pale lime is only shared | Two clear meanings |
| Marker at one fixed place | Placed by the letters above it | Arabic tails and dots stay clean |
| Discussion as cards and rows | Speech bubbles with tails | Reads as people talking, and by shape as shared |
| One weight of page throughout | Full-width violet, blue and black areas | A rhythm on long phone pages |
| Every card alike | A scrap per club | Clubs for the same book can be told apart |

## Homepage words

Decided by the owner on 2026-12-27. The Arabic is used exactly as written. Its spelling is deliberate Gulf Arabic (نقراها, تقراه): do not correct it.

| | Arabic | English |
|---|---|---|
| Headline | الكتب تحلى لما نقراها **مع بعض** | Books are better when we read them **together** |
| Lead | منصّة لأندية القراءة. اختر كتابك وانضم لنادٍ تقراه وتناقشه مع أعضائه. | A home for book clubs. Choose your book, then join a club that’s reading it and talk it over with its members. |
| Main button | استكشف الأندية | Explore clubs |

The marker sits under the bold words. They end the headline, so the stroke has clear space.
The button opens Discover on clubs. Search stays under it with a quieter button. The private journal, which the lead no longer mentions, has its own section: "One thought, twice" now opens by saying that it works without a club.
The owner's words «اختر» and «انضم» stay as written. Everywhere else the Arabic addresses nobody as male or female.
The plural of نادٍ is **أندية** across the whole site, never نوادٍ (owner, 2026-12-27).
Before the first club opens, the page says so, and the button leads to an invitation to start one.

## Seen in the references, not designed

Not approved, so not in these screens. Worth taking to the owner:

- **Genre filters**: worth it once there are roughly 50 books; before that they lead to empty lists.
- **A reading plan by chapter, without dates**: gives a club a shared pace, and suits people who read weeks apart.
- **Club picture**: a choice of scrap colour or drawing, not an upload, which would need moderating by one volunteer.
- **About page**: a short one. People who find NADI through a link need to know who is behind it.

Not recommended:

- **Likes**: they turn a thought into a score, and an empty count looks like failure.
- **Dates and meeting times**: they work against readers joining at different times, and add time zones and reminders.
- **Images in replies**: moderation and page weight, and a picture can spoil the book.
- **Sources tab**: mostly empty, and links can carry spoilers past the reader's place.
- **Book summary**: someone must write it or license it, and it can spoil the book.

## Checked

In Chrome, on the final build:

- 207 states in 2 languages at 320, 375, 768, 900, 1152 and 1280px, 2,484 combinations: no sideways scroll, clipped or overlapping text, broken pictures, or targets under 44px (links inside a sentence excepted), and no axe violations.
  Axe cannot read contrast through torn paper; the table above covers it.
- 11,420 keyboard stops: each has a visible focus ring, and none sits under the bottom bar. 332 dialog openings: each fits, takes focus and closes with Escape. Every link and button leads to a screen or state that exists.
- The marker against 999 Arabic and 1,375 English words and phrases, mostly from `messages/`, at two weights: no stroke touches a letter.
- Every state looked at by eye: Arabic at 375px, English at 1280px. The other pairings only where a screen was new or had changed.

Not checked: Safari, Firefox, a real phone, a screen reader, and a second Arabic reader for the one new Arabic line that is ours (`home.journal`).

## Changing the prototypes

Edit `prototypes/src/`, then run `node docs/design/v2/prototypes/src/build.mjs`. HTML and `assets/v2.css` are generated. Words come from `messages/`; the new ones are in `src/copy.mjs`.
Pages are in `pages.mjs` (homes, Discover, add a book), `pages-book.mjs`, `pages-club.mjs` and `pages-account.mjs`; shared pieces in `kit.mjs`; shapes in `shapes.mjs`.
The build borrows its message reader from `docs/design/prototypes/src/kit.mjs`, and published covers load from `public/art/covers/`. If the folder is moved, the generated covers show instead.
