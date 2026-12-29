# NADI launch plan

Prices and limits read from the providers' own pages on 2026-12-27, in US dollars before tax. Nothing here has been bought or created.
Setup commands are in the README under "Hosting on Supabase and Vercel".

**On hold, 2026-12-27:** the owner decided not to use any domain for now. Do not buy, reserve or configure one. Without it, a preview can
still run on a free Vercel address, but sign-up emails reach only members of the Supabase project's team, so other people cannot register.

## Cost

| | Private preview | Public launch |
|---|---|---|
| Domain | about $12 a year | same |
| Supabase | Free, $0 | Pro, $25 a month |
| Vercel | Hobby, $0 | Hobby, $0, or Pro, $20 a month |
| Email (Resend) | Free, $0 | Free, $0 |
| **Total** | **about $12 a year** | **$25 to $45 a month, plus the domain** |

- **Why Supabase Pro for the public.** Free projects have no automatic backups and pause after a week without use. People's journals cannot be
  written again. Pro keeps seven days of daily backups and never pauses.
- **Use a separate Supabase organisation for NADI.** Pro is charged per organisation, and a second project in it adds $10 a month. The
  current organisation already holds another project and is on the Free plan, which allows two active projects.
- **Vercel Hobby or Pro.** Hobby is for "personal or non-commercial use", and the terms do not define commercial. Move to Pro before NADI
  earns money, carries advertising or serves a business. Over its limits, Hobby can be paused; Pro charges instead.
- **Email.** Supabase's own mailer sends two messages an hour, only to the project's team, so sign-up needs another provider. Resend's free
  plan allows 3,000 emails a month and 100 a day: at most 100 sign-ups and password resets a day. The next step is $20 a month.
- **Region.** Neither provider lists a region in the Gulf. Mumbai looks closest to Kuwait, by our reading of the map. A Supabase project's region
  cannot be changed later, so compare Mumbai and Frankfurt from Kuwait during the preview.

## Stage 1: private preview

1. Owner: buy the domain; create a Resend account; prove the domain belongs to NADI by adding the DNS records Resend gives.
2. Manager, after approval: create the free Supabase project, apply the migrations without the sample data, and set up sign-in.
3. Manager, after approval: connect the repository to Vercel, with Vercel Authentication on so that only invited people can open it.
4. Owner: paste the secret keys and the email password. Agents never handle them.
5. Together: check real sign-up and reset emails, sign-in links, photo upload, cover search, both languages, and an iPhone in Safari.
6. Manager: run the privacy checks against the hosted project with throwaway accounts, then delete those accounts.

## Must be true before the public launch

- [ ] Email confirmation back on, in Supabase under Authentication. The owner decided on 2026-12-29 to turn it off, on the hosted project only, until the
      capstone is graded. While it is off, anyone can register with an address that is not theirs, and sign-up shows whether an address has an
      account. It needs an email provider first, or nobody outside the Supabase team can confirm.
- [ ] Privacy policy and terms of use, in Arabic and English. The pages are built and still say "draft": fill in what is left and have a lawyer review them. See `docs/legal/README.md`.
- [ ] A starting catalogue. The live site begins with no books, because the sample data is for development only.
- [ ] A public address for cover removal requests, set as `RIGHTS_CONTACT`.
- [ ] A way for anyone to report a cover. Readers can upload their own pictures, and today only a rights holder is told where to write, once
      `RIGHTS_CONTACT` is set. Until then, look at new covers now and then, and take one down as in the README, "Remove a book cover".
- [ ] Open Library asked whether passing its images through our server is acceptable.
- [ ] Supabase Pro on, and a backup restored once to prove it works.
- [ ] The open points of the security review of 2026-12-29. No private writing was reachable. Each of these was shown on a local copy:
  - Fake sign-ups: a CAPTCHA at sign-up, sign-in and password reset, and a daily limit on journal entries. Everything below is worse without it.
  - Fifty fake accounts can use up all 1,000 places for uploaded covers. Limit how many each account may have showing.
  - A spammer can write 60 replies an hour while a club's host can remove only 20, because removing starts with a report. Let hosts remove a
    member's posts at once.
  - A host can send one member any number of notifications by selecting and deselecting them. Limit it.
  - A deleted account can still store a profile photo for up to an hour, until its sign-in expires.
  - A post made public in a club that needs approval shows guests who wrote it, and so that they are a member. Say so beside that choice.
- [ ] Two suspicions from the same review, not proven. Check them on the hosted project:
  - Sign-in requests reach Supabase from Vercel's addresses, so many failed attempts could block sign-in for others. Supabase can be told the
    visitor's own address: see "IP address forwarding" in its rate limit documentation.
  - While email confirmation is off, an account's email address may be changeable without proof.
- [ ] Automatic checks on GitHub, because merging to `main` will then publish the site.
- [ ] iPhone and Safari checked, and the preview used for a few days by two or three real readers.

## Domains available on 2026-12-27

| Name | First year | Renewal |
|---|---|---|
| nadireads.com | $11.90 | $11.90 |
| readnadi.com | $11.90 | $11.90 |
| nadibook.com | $11.90 | $11.90 |
| nadi.page | $11.99 | $11.99 |
| nadibooks.app | $9.99 | $15.00 |

Taken: nadi.app, nadi.club, nadi.io, nadi.me, nadi.co, nadi.ink, nadibooks.com, nadiread.com, joinnadi.com. Others may cost far more to renew than to
buy: nadi.reviews is $7.99, then $59.
