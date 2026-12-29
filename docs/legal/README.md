# Privacy policy and terms

Written on 2026-12-27 from what the code does, for a hosted NADI on Supabase Pro. Not legal advice and not reviewed by a lawyer.

The texts are in `src/legal/`, one file per language, and appear at `/privacy` and `/terms`. While anything in [square brackets] is left, the page says it is
a draft and asks search engines to skip it. `[CONTACT EMAIL]` is filled in from `RIGHTS_CONTACT`. Change both languages together: a test compares their shape.

## The owner decides

1. **Name** shown as the person who runs NADI.
2. **Contact email.** Public, and not a personal one. The same address can serve cover removal (`RIGHTS_CONTACT`).
3. ~~Minimum age~~ **16** (owner, 2026-12-29). The lawyer must confirm it, because people of 16 and 17 may need a guardian's consent in Kuwait.
4. ~~The promise not to open private writing~~ except for help, faults or the law. **Agreed** (owner, 2026-12-29). It binds whoever runs NADI.
5. **30 days** to answer requests, and 30 days' notice before closing.

## To do before publishing

- [x] **Hidden details in photos.** NADI now saves a clean copy, so a public photo no longer carries the place it was taken.
- [ ] **Sign-in log.** Supabase's `auth.audit_log_entries` keeps the email address of people who deleted their account (seen locally). Turn off
      its database copy on the hosted project, or clear it on a schedule, then fill in the period.
- [x] The two pages, their links in the footer and at sign-up, and the age confirmation there.
- [ ] Fill in the server region, and check each provider's terms and log periods again on the day. The privacy page assumes Supabase Pro.
- [ ] Vercel's data processing agreement names only Pro and Enterprise. Ask Vercel, or use Pro.
- [ ] A written routine for requests NADI has no button for: copy of data, change of email, suspending an account.

## Questions for a Kuwaiti lawyer

1. Does Law 20 of 2014 (personal data, Arts. 32 to 37) bind an individual who runs a website?
2. Does CITRA's Decision 26 of 2024 reach a site with no licence? Summaries disagree; the most detailed one says it covers licensed providers only.
3. NADI is open from 16. Is that allowed without a guardian's consent, and if not, how must consent be recorded?
4. What must a host of other people's posts do under Law 63 of 2015, and how fast must unlawful content come down?
5. Does Media Decree-Law 102 of 2026 (reported to apply from about April 2027) require a licence for a public site with clubs?
6. Which language prevails, and which courts? Are the limits on responsibility valid?
7. If NADI is aimed at readers in the EU, what more does GDPR need, such as a representative there?
