-- Who may read and write what. Grants say which columns; policies say which rows.
-- Tables with no write grant are changed only through the functions in the next migration.

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.book_sections enable row level security;
alter table public.shelf_entries enable row level security;
alter table public.journal_entries enable row level security;
alter table public.clubs enable row level security;
alter table public.club_sections enable row level security;
alter table public.club_members enable row level security;
alter table public.club_progress enable row level security;
alter table public.threads enable row level security;
alter table public.replies enable row level security;
alter table public.shared_entries enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table private.rate_events enable row level security; -- no policies: functions only

-- Clear whatever the platform's own defaults may have granted before ours applied.
revoke all on all tables in schema public from public, anon, authenticated, service_role;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

-- Clubs whose members-only conversations the caller may read. Definer so policies on
-- threads and replies do not depend on what club_members itself exposes.
create function private.readable_clubs() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.clubs where host_id = (select auth.uid())
  union
  select club_id from public.club_members where user_id = (select auth.uid()) and status = 'approved';
$$;

create function private.hosted_clubs() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.clubs where host_id = (select auth.uid());
$$;

-- p_action: 'start' or 'reply'. The single definition of who may post.
create function private.can_post(p_club uuid, p_action text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.clubs c
    left join public.club_members m
      on m.club_id = c.id and m.user_id = (select auth.uid()) and m.status = 'approved'
    where c.id = p_club and c.archived_at is null and (select auth.uid()) is not null
      and (c.host_id = (select auth.uid())
        or (m.user_id is not null and (m.is_selected
          or case p_action when 'start' then c.start_policy when 'reply' then c.reply_policy end = 'members')))
  );
$$;

revoke execute on all functions in schema private from public;
grant execute on function private.normalize_search(text) to anon, authenticated;
grant execute on function private.readable_clubs(), private.hosted_clubs(),
  private.can_post(uuid, text) to authenticated;

-- Profiles: public identity, edited only by their owner.
grant select on public.profiles to anon, authenticated;
grant update (display_name, bio, preferred_languages, avatar_updated_at, show_shelves, show_progress, show_clubs)
  on public.profiles to authenticated;
create policy "anyone reads profiles" on public.profiles for select to anon, authenticated using (true);
create policy "owner edits profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Catalogue. created_by is not granted: who added a book is nobody else's business.
grant select (id, title_ar, title_en, author_ar, author_en, search_text, created_at)
  on public.books to anon, authenticated;
grant select on public.book_sections to anon, authenticated;
create policy "anyone reads books" on public.books for select to anon, authenticated using (true);
create policy "anyone reads book sections" on public.book_sections for select to anon, authenticated using (true);

-- Shelf: owner only.
grant select, delete on public.shelf_entries to authenticated;
grant insert (book_id, status, current_section_id, current_label) on public.shelf_entries to authenticated;
grant update (status, current_section_id, current_label) on public.shelf_entries to authenticated;
create policy "owner reads shelf" on public.shelf_entries for select to authenticated
  using (user_id = (select auth.uid()));
create policy "owner adds to shelf" on public.shelf_entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "owner updates shelf" on public.shelf_entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner removes from shelf" on public.shelf_entries for delete to authenticated
  using (user_id = (select auth.uid()));

-- Journal: owner only, always. No host, member or public path exists.
grant select, delete on public.journal_entries to authenticated;
grant insert (client_id, shelf_entry_id, kind, body, book_section_id, section_label_ar, section_label_en, reflects_on_id)
  on public.journal_entries to authenticated;
grant update (body, book_section_id, section_label_ar, section_label_en, reflects_on_id)
  on public.journal_entries to authenticated;
create policy "owner reads journal" on public.journal_entries for select to authenticated
  using (user_id = (select auth.uid()));
create policy "owner writes journal" on public.journal_entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "owner edits journal" on public.journal_entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner deletes journal" on public.journal_entries for delete to authenticated
  using (user_id = (select auth.uid()));

-- Clubs: public description, host edits the wording and permissions.
grant select (id, book_id, host_id, name, description, rules, language, join_policy, start_policy,
  reply_policy, archived_at, created_at) on public.clubs to anon, authenticated;
grant update (name, description, rules, language, join_policy, start_policy, reply_policy)
  on public.clubs to authenticated;
create policy "anyone reads clubs" on public.clubs for select to anon, authenticated using (true);
create policy "host edits club" on public.clubs for update to authenticated
  using (host_id = (select auth.uid()) and archived_at is null)
  with check (host_id = (select auth.uid()));

grant select on public.club_sections to anon, authenticated;
create policy "anyone reads club sections" on public.club_sections for select to anon, authenticated using (true);

-- Members: your own row, or every row of a club you host.
grant select on public.club_members to authenticated;
create policy "own membership" on public.club_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy "host reads members" on public.club_members for select to authenticated
  using (club_id in (select private.hosted_clubs()));

-- Progress: owner only. The host is deliberately not included.
grant select, delete on public.club_progress to authenticated;
grant insert (club_id, club_section_id) on public.club_progress to authenticated;
grant update (club_section_id) on public.club_progress to authenticated;
create policy "owner reads club progress" on public.club_progress for select to authenticated
  using (user_id = (select auth.uid()));
create policy "owner sets club progress" on public.club_progress for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "owner moves club progress" on public.club_progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner clears club progress" on public.club_progress for delete to authenticated
  using (user_id = (select auth.uid()));

-- Threads and replies. Creating, removing and pinning go through functions; authors may edit their words.
grant select (id, club_id, club_section_id, author_id, title, body, visibility, pinned_at, created_at,
  edited_at, removed_at, removed_by) on public.threads to anon, authenticated;
grant update (title, body, visibility) on public.threads to authenticated;
create policy "public previews" on public.threads for select to anon, authenticated
  using (visibility = 'public' and removed_at is null);
create policy "members read threads" on public.threads for select to authenticated
  using (club_id in (select private.readable_clubs()));
-- After leaving a club an author can still find, and so remove, their own copy.
create policy "author reads own thread" on public.threads for select to authenticated
  using (author_id = (select auth.uid()));
create policy "author edits own thread" on public.threads for update to authenticated
  using (author_id = (select auth.uid()) and removed_at is null and private.can_post(club_id, 'start'))
  with check (author_id = (select auth.uid()));

grant select (id, thread_id, author_id, body, created_at, edited_at, removed_at, removed_by)
  on public.replies to authenticated;
grant update (body) on public.replies to authenticated;
create policy "members read replies" on public.replies for select to authenticated
  using (thread_id in (
    select t.id from public.threads t where t.club_id in (select private.readable_clubs())));
create policy "author reads own reply" on public.replies for select to authenticated
  using (author_id = (select auth.uid()));
create policy "author edits own reply" on public.replies for update to authenticated
  using (author_id = (select auth.uid()) and removed_at is null and exists (
    select 1 from public.threads t where t.id = thread_id and private.can_post(t.club_id, 'reply')))
  with check (author_id = (select auth.uid()));

-- Which note a post came from: known only to its writer.
grant select on public.shared_entries to authenticated;
create policy "owner reads shared links" on public.shared_entries for select to authenticated
  using (user_id = (select auth.uid()));

-- The host sees who reported; the form says so before sending.
grant select on public.reports to authenticated;
create policy "reporter reads own reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));
create policy "host reads club reports" on public.reports for select to authenticated
  using (club_id in (select private.hosted_clubs()));

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy "recipient reads notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "recipient marks read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
