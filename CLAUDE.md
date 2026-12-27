# NADI

Arabic and English reading journal with one-book clubs. Read `docs/BRIEF.md`, then `docs/ARCHITECTURE.md`, before changing anything.

- Each change gets its own branch from an up-to-date `main`. Never commit to `main`. `git push` is reserved for the owner.
- Commit only your own paths: `git commit -m "..." -- <paths>`. Never `git add -A`, stash, reset or switch branch: other
  sessions share this checkout.
- Ownership during the build:
  - Designer: `docs/design/`, `public/art/`, `messages/`
  - Engineer: everything else
- RTL and LTR are equal. Logical properties only (`ps-`, `me-`, `text-start`), never `left`/`right`. No letter-spacing on Arabic.
- NADI has its own visual identity in `docs/design/`. The Lynco design system in the owner's global rules does not apply here.
- Every table has RLS and a test that proves another user is refused.
- Never invent authors, reviews, members or activity. Sample data is for development and tests only.
- Never touch a hosted Supabase project, deploy, or provision anything without the owner's explicit approval.
