<!-- Product owner's v1 brief, verbatim. Do not edit; decisions go in ARCHITECTURE.md. -->

You are the lead product designer and full-stack engineer responsible for shipping NADI. Work in the existing NADI GitHub repository that you previously created. Build a production-ready v1 using Next.js, TypeScript, Tailwind CSS, and Supabase for the database, authentication, and storage.

I want a working website that real people can use. Implement the product, run it, test it, fix what fails, and prepare it for publication. A plan, a collection of mockups, or a frontend connected to sample data is an incomplete delivery.

# 1. Start in the right repository

Inspect the current directory, Git remotes, branches, working tree, README, project instructions, and existing implementation. Verify that this is the intended NADI repo before making changes. If it is elsewhere in the authorized workspace or accessible through my authenticated GitHub account, locate it. Ask me for the repository URL only if you genuinely cannot identify it.

Preserve existing user work. Reuse good code, branding, conventions, hosting configuration, and Supabase migrations. Work on a feature branch. Do not create a second repo, overwrite unrelated changes, reset a live database, or push directly to the default branch.

After inspecting the repo, give me a short implementation plan and continue immediately. Make routine, reversible decisions yourself. Use current official documentation for the versions you select. Keep dependencies focused and commit the lockfile.

# 2. Understand the product before designing it

NADI is an Arabic- and English-language reading journal with clubs built around individual books. It is for someone who has a thought halfway through a book and wants to remember it, discuss it, or both.

The core experience:

1. I find a book and add it to my shelf.
2. While reading, I save a thought at my current chapter or reading section. It is private by default.
3. If I choose, I share that thought with a club reading the same book.
4. When I finish, NADI brings back an earlier thought and asks, “Do you still feel this way?”
5. I can write a final reflection and see both thoughts together.

Example: In Chapter 2 of Animal Farm, I write, “I trust the pigs so far. I wonder if I’ll change my mind.” Weeks later, I finish the book and rediscover what I thought before I knew the ending. This experience must work beautifully even if I am the only person using the website.

The social experience should be just as concrete: I share that thought with an Arabic-speaking Animal Farm club. A reader who has reached Chapter 2 can reply, even if we read the book weeks apart. Someone who has just started should not see the text accidentally.

Use NADI as the product name. Preserve any established Arabic branding in the repository. Use original interface design and original artwork or properly licensed assets.

# 3. Build these user journeys in v1

## A. Discover a book or club

Let guests browse public books and clubs before signing up. Search must handle Arabic and English titles and author names. Provide useful empty states, including a way for a signed-in user to add a missing book. Minimize accidental duplicates while allowing genuinely different books with the same title.

Every club belongs to exactly one book. Multiple hosts can run different clubs for the same title. Help visitors distinguish them by club name, host, language, and participation rules.

Use The Lord of the Rings, Animal Farm, and صلاة القلق as design and development examples. Do not invent author information, reviews, active members, or activity counts. Keep fictional conversations and accounts in development/test seed data. Production must look intentional with zero discussions and zero members beyond the host.

## B. My shelf and private journal

Support Want to read, Reading, and Finished. Each book on a person’s shelf has its own progress and journal entries. Returning users should be able to continue their current book and save a thought quickly from their home screen.

A thought needs only the text and its reading position. Do not force a title, rating, hashtag, or public post. Users can edit and delete their own entries. Clearly confirm when an entry has been saved. Preserve typed text if saving fails.

Support chapters where appropriate. For unnumbered books or mismatched editions, support named reading sections such as “Opening section” or a host-defined stopping point. Show the reading order explicitly. Avoid calculating spoiler boundaries from page numbers across editions. When the relationship between a journal position and a club section is uncertain, ask the reader to select the club section before sharing.

When a reader marks a book Finished, surface an actual earlier private entry, show its original position, and let them save a linked final reflection. Keep the original intact. If the reader has no prior entries, offer a first reflection. Reopening a finished book or refreshing the page must not duplicate reflections.

## C. One-book clubs

A signed-in user can create a club by selecting its book, naming the club, choosing its discussion language, writing short rules, and selecting membership and posting permissions.

Support open joining and membership by approval. Allow hosts to choose whether all members or selected participants may start discussions and reply. Keep the options understandable. Before someone joins, show plain-language instructions such as “Anyone may request to join. Approved members can reply.”

A club page should show the book, host, language, rules, join status, reading-position selector, and discussions. Public visitors can see the club description and intentionally public previews. Keep member-only conversations behind membership checks.

Members can start a chapter-tagged thread, reply, and return to replies through a simple in-app activity view. A host can approve requests, grant posting permission, pin a thread, and moderate a reported spoiler or inappropriate post. Give members a clear way to report a post. Keep moderation manageable for one volunteer host.

A private note and its club post must be separate records. Before sharing, preview the text, destination club, audience, and section. Say clearly that this publishes a copy. A future edit to the private note must never silently publish new private writing. Let the author remove the shared copy independently.

## D. Spoiler handling

Ask where the person has reached before displaying chapter-specific content. For a visitor with unknown progress, start with spoiler-free club information. Label later sections without exposing thread titles, excerpts, replies, or revealing chapter names. Offer an intentional control to reveal later material.

Apply the same rules to search results, activity notifications, profile contributions, and direct links. A notification can say “Someone replied to your discussion” without quoting a spoiler. If the reader opens a link beyond their progress, show a reveal choice first. Membership restrictions still apply even when a person chooses to reveal spoilers.

## E. One profile per person

A reader can also be a writer and a host. Do not force people into separate accounts or a permanent role at signup.

Allow a display name, uploaded profile photo, short bio, and preferred languages. Show the clubs a person hosts. Let them choose whether to display their shelves, reading progress, and eligible joined clubs. Keep private notes, private memberships, and restricted posts off public profiles. Never expose email addresses on profiles.

Writers can introduce themselves through the same profile and host a club for their book. Keep v1 focused. Defer author marketing dashboards, paid subscriptions, recommendation algorithms, direct messages, a large resource library, and other features that would delay the reading experience.

# 4. Design the actual website

Use a warm, contemporary editorial style suited to books: cream reading surfaces, deep ink or green text, generous spacing, strong typography, and restrained artwork. Give Arabic typography as much care as English. Use the repository’s existing visual identity where appropriate.

Design these surfaces deliberately:

- Guest homepage and Discover: make finding a book or club the obvious first action.
- Signed-in home: put the current book and “Save a thought” within immediate reach.
- Book page: show the book, shelf status, private reading progress, journal, and available clubs. Clearly distinguish personal information from public information.
- Club page: put “Where are you in the book?” close to the discussion list.
- Finished-book reflection: give the original thought and the later reflection enough space to read together. This is the product’s most distinctive screen.
- Profile and settings: make public visibility easy to understand.
- Host controls: keep approval and moderation actions easy to find without cluttering the reader experience.

Build for phones first, then ensure desktop feels intentionally designed. Support a full Arabic RTL interface and English LTR interface. The interface language and a club’s discussion language are independent. Persist the user’s choice. Test mixed Arabic and English titles, long names, mobile keyboards, keyboard navigation, visible focus, labels, contrast, and layouts at narrow widths.

Write concise, natural interface copy in both languages. Avoid filler headings, fake testimonials, decorative statistics, and buttons that lead nowhere. Cover loading, empty, success, error, pending approval, signed-out, and permission-denied states.

# 5. Engineering and Supabase requirements

Use Next.js App Router, TypeScript, and Tailwind CSS unless the existing Next.js repo has a sound compatibility reason to preserve a different routing setup. Use Supabase Auth, PostgreSQL, and Storage. Use the repository’s package manager and established conventions.

Deliver versioned, repeatable migrations. Model books and their reading sections, profiles, shelf entries and progress, journal entries and reflections, clubs and memberships, discussions and replies, reports, and notifications. Keep the model as simple as the product allows. Add foreign keys, appropriate indexes, uniqueness constraints, and reliable handling for duplicate joins, repeated submissions, and interrupted requests.

Implement real authentication, sign-out, and the recovery route appropriate to the chosen sign-in method. Return people to their intended book or club after signing in. Configure and document production auth redirect URLs.

Enforce privacy and authorization in the database and server, not just by hiding controls. Enable and test Supabase row-level security on relevant tables and storage policies on avatar uploads. In particular, prove that:
- One reader cannot query or modify another reader’s private journal.
- A host cannot read members’ private notes.
- A nonmember cannot retrieve restricted discussions through a direct request.
- A pending or read-only member cannot post by bypassing the interface.
- A member cannot approve their own request, assign themselves host permissions, or moderate another club.
- Private content cannot leak through public queries, cached pages, metadata, profile previews, or notifications.

Validate user input on the server. Restrict avatar file types and sizes. Render user text safely. Add reasonable limits against spam and repeated submissions. Keep secrets out of source control and browser bundles. Use privileged credentials only where genuinely necessary. Provide an .env.example with variable names and safe placeholders.

Include account settings and a clear account deletion flow with confirmation. Define what happens to the person’s journal, avatar, contributions, and any club they host. Prevent accidental deletion of other members’ work and explain relevant consequences before confirmation.

# 6. Prove it works before calling v1 ready

Run the app and test through its real entry points. Use separate test accounts for a reader, another reader, and a host. Use disposable test data. Add automated coverage for the core reading journey and for privacy and permission boundaries.

At minimum, verify:

1. A new reader signs in, finds Animal Farm, adds it to their shelf, and saves a private Chapter 2 thought. It survives a refresh and a new session.
2. A second account and the club host cannot access that thought, including through direct data requests.
3. The reader joins a club, explicitly shares a copy, receives a reply, and can read it later. Editing the private original leaves the shared copy unchanged.
4. A reader at Chapter 1 does not accidentally see Chapter 2 content through the club, activity view, or a direct link.
5. Marking the book Finished surfaces the original note and allows a separate final reflection.
6. A host creates a club, approves a request, changes posting permissions, and resolves a report. The permissions are enforced immediately.
7. A user uploads an avatar, updates their bio, changes profile visibility, and sees the correct result from another account.
8. The Arabic and English interfaces both work on a phone-sized viewport and desktop. Inspect the actual rendered screens in both directions.
9. A fresh checkout can install, apply migrations to a clean test database, and build using the documented steps.
10. Type-checking, linting, relevant automated tests, and the production build pass.

Do not substitute mocked data for a real backend integration test. If hosted credentials are unavailable, use a local Supabase stack when possible. Report hosted-only checks separately. Inspect runtime errors and fix issues rather than describing what someone else should test.

# 7. Prepare the release and hand it back to me

Update the README with the exact setup, migration, test, build, and deployment steps for this repo. Include required environment variables, auth settings, storage setup, and a concise rollback or recovery note. Follow any existing deployment target. If none exists, prepare the project for Vercel and Supabase hosting.

Do not populate production with demo users or fictional activity. Do not provision paid services, change a live database, or publish publicly without my explicit authorization. If an authorized preview environment is available, use it and verify it. If a credential or account decision blocks one step, finish the independent work first and ask me for exactly what is missing.

Commit the finished work on the feature branch. If authenticated GitHub access is available, push the branch and open a draft pull request with a concise summary and test evidence.

Your final report should tell me:
- What a real reader and host can do in v1.
- The branch, commit, and pull request or preview link when available.
- Which checks actually passed, including backend privacy tests.
- What remains before public launch, who must do it, and the exact next action.

Use “ready to publish” only when the release checks support it. Distinguish local verification, hosted preview verification, and a live public launch.
