-- State changes. Each public function that writes is SECURITY DEFINER with an empty search_path, takes the
-- caller from auth.uid() and never from an argument, and raises a short code the server maps to a message.

create function private.fail(p_code text) returns void
language plpgsql set search_path = ''
as $$
begin
  raise exception '%', p_code using errcode = 'P0001';
end;
$$;

create function private.require_user() returns uuid
language plpgsql stable set search_path = ''
as $$
begin
  -- The profile check also rejects a still-unexpired token whose account was deleted.
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;
  return auth.uid();
end;
$$;

create function private.hit_rate_limit(p_user uuid, p_action text, p_max integer, p_window interval) returns void
language plpgsql set search_path = ''
as $$
begin
  -- Serialise per person and action so parallel requests cannot slip past the count.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || p_action, 0));
  delete from private.rate_events
    where user_id = p_user and action = p_action and created_at < now() - p_window;
  if (select count(*) from private.rate_events where user_id = p_user and action = p_action) >= p_max then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into private.rate_events (user_id, action) values (p_user, p_action);
end;
$$;

create function private.limit_journal() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.hit_rate_limit(new.user_id, 'journal', 200, interval '1 hour');
  return new;
end;
$$;
create trigger limit_journal before insert on public.journal_entries
  for each row execute function private.limit_journal();

create function private.insert_book_sections(p_book uuid, p_sections jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  if jsonb_typeof(p_sections) is distinct from 'array' or jsonb_array_length(p_sections) > 200 then
    raise exception 'invalid_input' using errcode = 'P0001';
  end if;
  insert into public.book_sections (book_id, position, label_ar, label_en, label_reveals_plot)
  select p_book, s.ordinality, nullif(btrim(s.value ->> 'label_ar'), ''), nullif(btrim(s.value ->> 'label_en'), ''),
    coalesce((s.value ->> 'label_reveals_plot')::boolean, false)
  from jsonb_array_elements(p_sections) with ordinality s;
end;
$$;

-- Books -------------------------------------------------------------------------------------------

create function public.create_book(
  p_client_id uuid, p_title_ar text, p_title_en text, p_author_ar text, p_author_en text,
  p_sections jsonb default '[]'
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_id uuid;
begin
  select id into v_id from public.books where created_by = v_user and client_id = p_client_id;
  if found then return v_id; end if;
  perform private.hit_rate_limit(v_user, 'book', 10, interval '1 hour');

  insert into public.books (title_ar, title_en, author_ar, author_en, created_by, client_id)
  values (nullif(btrim(p_title_ar), ''), nullif(btrim(p_title_en), ''),
    nullif(btrim(p_author_ar), ''), nullif(btrim(p_author_en), ''), v_user, p_client_id)
  on conflict (created_by, client_id) do nothing
  returning id into v_id;
  if v_id is null then -- a parallel retry won
    select id into v_id from public.books where created_by = v_user and client_id = p_client_id;
    return v_id;
  end if;

  insert into public.book_sections (book_id, position, label_ar, label_en)
  values (v_id, 0, 'قبل البدء', 'Before you start');
  perform private.insert_book_sections(v_id, p_sections);
  return v_id;
end;
$$;

-- Fills in the reading order once, for a book added without one. Existing sections are never rewritten,
-- because other readers' notes and clubs already point at them.
create function public.add_book_sections(p_book uuid, p_sections jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  perform 1 from public.books where id = p_book for update;
  if not found then perform private.fail('not_found'); end if;
  if exists (select 1 from public.book_sections where book_id = p_book and position > 0) then
    perform private.fail('sections_exist');
  end if;
  perform private.hit_rate_limit(v_user, 'book', 10, interval '1 hour');
  perform private.insert_book_sections(p_book, p_sections);
end;
$$;

-- LIKE patterns that require every typed word, with wildcards in the input taken literally.
create function private.word_patterns(p_text text) returns text[]
language sql immutable set search_path = ''
as $$
  select array_agg('%' || replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') || '%')
  from regexp_split_to_table(p_text, ' ') w;
$$;
grant execute on function private.word_patterns(text) to anon, authenticated;

-- Search functions are security invoker: they read only what the caller could already read.
create function public.search_books(p_query text default '', p_limit integer default 20, p_offset integer default 0)
returns table (id uuid, title_ar text, title_en text, author_ar text, author_en text)
language sql stable set search_path = ''
as $$
  with q as (select private.normalize_search(left(p_query, 200)) as text)
  select b.id, b.title_ar, b.title_en, b.author_ar, b.author_en
  from public.books b, q
  where q.text = ''
    or b.search_text like all (private.word_patterns(q.text))
    or q.text operator(extensions.<%) b.search_text
  order by
    case when q.text = '' then 0 else extensions.word_similarity(q.text, b.search_text) end desc,
    b.created_at desc, b.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

create function public.similar_books(p_title_ar text, p_title_en text)
returns table (id uuid, title_ar text, title_en text, author_ar text, author_en text)
language sql stable set search_path = ''
as $$
  select b.id, b.title_ar, b.title_en, b.author_ar, b.author_en
  from public.books b
  cross join lateral (
    select max(greatest(
      extensions.similarity(t, private.normalize_search(b.title_ar)),
      extensions.similarity(t, private.normalize_search(b.title_en)))) as score
    from unnest(array[private.normalize_search(left(p_title_ar, 200)), private.normalize_search(left(p_title_en, 200))]) t
    where t <> ''
  ) s
  where s.score >= 0.45
  order by s.score desc, b.created_at
  limit 5;
$$;

create function public.search_clubs(
  p_query text default '', p_language text default null, p_book uuid default null,
  p_limit integer default 20, p_offset integer default 0
) returns table (id uuid)
language sql stable set search_path = ''
as $$
  with q as (select private.normalize_search(left(p_query, 200)) as text)
  select c.id
  from public.clubs c join public.books b on b.id = c.book_id, q
  where c.archived_at is null
    and (p_language is null or c.language = p_language)
    and (p_book is null or c.book_id = p_book)
    and (q.text = ''
      or private.normalize_search(c.name) || ' ' || b.search_text like all (private.word_patterns(q.text))
      or q.text operator(extensions.<%) private.normalize_search(c.name)
      or q.text operator(extensions.<%) b.search_text)
  order by c.created_at desc, c.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

-- Counts only, host excluded; which people they are stays private.
create function public.club_member_counts(p_clubs uuid[]) returns table (club_id uuid, members bigint)
language sql stable security definer set search_path = ''
as $$
  select m.club_id, count(*) from public.club_members m
  where m.club_id = any (p_clubs[1:100]) and m.status = 'approved' group by m.club_id;
$$;

-- Shelf --------------------------------------------------------------------------------------------

-- Taking a book off the shelf deletes its journal too, in one step, after the reader confirmed exactly that.
-- Security invoker: row level security limits it to the caller's own rows.
create function public.remove_from_shelf(p_shelf_entry uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  delete from public.journal_entries where shelf_entry_id = p_shelf_entry;
  delete from public.shelf_entries where id = p_shelf_entry;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
end;
$$;

-- Clubs and membership ------------------------------------------------------------------------------

-- p_sections null: copy the book's reading order. Otherwise the host's own stops, in order; a stop may
-- carry book_section_id when it is the same point as a section of the book.
create function public.create_club(
  p_client_id uuid, p_book uuid, p_name text, p_language text, p_description text, p_rules text,
  p_join_policy text, p_start_policy text, p_reply_policy text, p_sections jsonb default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_id uuid;
begin
  select id into v_id from public.clubs where host_id = v_user and client_id = p_client_id;
  if found then return v_id; end if;
  if not exists (select 1 from public.books where id = p_book) then perform private.fail('not_found'); end if;
  perform private.hit_rate_limit(v_user, 'club', 5, interval '1 day');

  insert into public.clubs (client_id, book_id, host_id, name, language, description, rules,
    join_policy, start_policy, reply_policy)
  values (p_client_id, p_book, v_user, btrim(p_name), p_language, btrim(p_description), btrim(p_rules),
    p_join_policy, p_start_policy, p_reply_policy)
  on conflict (host_id, client_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.clubs where host_id = v_user and client_id = p_client_id;
    return v_id;
  end if;

  if p_sections is null then
    insert into public.club_sections (club_id, book_section_id, position, label_ar, label_en, label_reveals_plot)
    select v_id, s.id, s.position, s.label_ar, s.label_en, s.label_reveals_plot
    from public.book_sections s where s.book_id = p_book;
  else
    if jsonb_typeof(p_sections) <> 'array' or jsonb_array_length(p_sections) > 200 then
      perform private.fail('invalid_input');
    end if;
    if exists (select 1 from jsonb_array_elements(p_sections) s
      where s.value ->> 'book_section_id' is not null and not exists (
        select 1 from public.book_sections b
        where b.id = (s.value ->> 'book_section_id')::uuid and b.book_id = p_book and b.position > 0)) then
      perform private.fail('invalid_section');
    end if;
    insert into public.club_sections (club_id, book_section_id, position, label_ar, label_en, label_reveals_plot)
    select v_id, (s.value ->> 'book_section_id')::uuid, s.ordinality,
      nullif(btrim(s.value ->> 'label_ar'), ''), nullif(btrim(s.value ->> 'label_en'), ''),
      coalesce((s.value ->> 'label_reveals_plot')::boolean, false)
    from jsonb_array_elements(p_sections) with ordinality s;
    insert into public.club_sections (club_id, book_section_id, position, label_ar, label_en)
    values (v_id, (select id from public.book_sections where book_id = p_book and position = 0), 0,
      'قبل البدء', 'Before you start');
  end if;
  return v_id;
end;
$$;

-- Adds a stop after an existing one. Threads and progress point at section ids, so shifting is safe.
create function public.add_club_section(
  p_club uuid, p_after uuid, p_label_ar text, p_label_en text, p_reveals_plot boolean default false
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_position integer;
  v_id uuid;
begin
  perform 1 from public.clubs where id = p_club and host_id = v_user and archived_at is null for update;
  if not found then perform private.fail('not_allowed'); end if;
  select position into v_position from public.club_sections where id = p_after and club_id = p_club;
  if not found then perform private.fail('invalid_section'); end if;
  if (select count(*) from public.club_sections where club_id = p_club) > 200 then
    perform private.fail('invalid_input');
  end if;
  set constraints public.club_sections_order_key deferred;
  update public.club_sections set position = position + 1 where club_id = p_club and position > v_position;
  insert into public.club_sections (club_id, position, label_ar, label_en, label_reveals_plot)
  values (p_club, v_position + 1, nullif(btrim(p_label_ar), ''), nullif(btrim(p_label_en), ''), p_reveals_plot)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.join_club(p_club uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_club public.clubs;
  v_status text;
begin
  select * into v_club from public.clubs where id = p_club for share;
  if not found then perform private.fail('not_found'); end if;
  if v_club.host_id = v_user then return 'approved'; end if;

  select status into v_status from public.club_members where club_id = p_club and user_id = v_user for update;
  if v_status = 'removed' then perform private.fail('membership_removed'); end if;
  if v_status = 'approved' or (v_status = 'pending' and v_club.join_policy = 'approval') then return v_status; end if;
  if v_club.archived_at is not null then perform private.fail('club_archived'); end if;

  perform private.hit_rate_limit(v_user, 'join', 20, interval '1 hour');
  insert into public.club_members as m (club_id, user_id, status, joined_openly)
  values (p_club, v_user, case v_club.join_policy when 'open' then 'approved' else 'pending' end,
    v_club.join_policy = 'open')
  on conflict (club_id, user_id) do update
    set status = excluded.status, joined_openly = excluded.joined_openly
    where m.status = 'pending'
  returning status into v_status;
  if v_status is null then -- a parallel request created the row first
    select status into v_status from public.club_members where club_id = p_club and user_id = v_user;
  end if;
  return v_status;
end;
$$;

-- Leaves an approved or pending membership. A removed row stays, so leaving is not a way back in.
create function public.leave_club(p_club uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  delete from public.club_members where club_id = p_club and user_id = v_user and status <> 'removed';
end;
$$;

-- p_action: approve | decline | remove | select | deselect. Host only, own club only.
create function public.manage_member(p_club uuid, p_user uuid, p_action text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_caller uuid := private.require_user();
begin
  perform 1 from public.clubs where id = p_club and host_id = v_caller and archived_at is null;
  if not found then perform private.fail('not_allowed'); end if;

  if p_action = 'approve' then
    update public.club_members set status = 'approved' where club_id = p_club and user_id = p_user;
  elsif p_action = 'decline' then
    delete from public.club_members where club_id = p_club and user_id = p_user and status = 'pending';
    if found then
      insert into public.notifications (user_id, kind, club_id) values (p_user, 'join_declined', p_club);
      return;
    end if;
  elsif p_action = 'remove' then
    update public.club_members set status = 'removed', is_selected = false
      where club_id = p_club and user_id = p_user;
  elsif p_action in ('select', 'deselect') then
    update public.club_members set is_selected = (p_action = 'select')
      where club_id = p_club and user_id = p_user and status = 'approved';
  else
    perform private.fail('invalid_input');
  end if;
  if not found then perform private.fail('not_found'); end if;
end;
$$;

-- Discussions ----------------------------------------------------------------------------------------

create function public.create_thread(
  p_client_id uuid, p_club uuid, p_section uuid, p_title text, p_body text, p_visibility text default 'members'
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_id uuid;
begin
  select id into v_id from public.threads where author_id = v_user and client_id = p_client_id;
  if found then return v_id; end if;
  if not private.can_post(p_club, 'start') then perform private.fail('not_allowed'); end if;
  if not exists (select 1 from public.club_sections where id = p_section and club_id = p_club) then
    perform private.fail('invalid_section');
  end if;
  perform private.hit_rate_limit(v_user, 'thread', 20, interval '1 hour');
  insert into public.threads (client_id, club_id, club_section_id, author_id, title, body, visibility)
  values (p_client_id, p_club, p_section, v_user, nullif(btrim(p_title), ''), btrim(p_body), p_visibility)
  on conflict (author_id, client_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.threads where author_id = v_user and client_id = p_client_id;
  end if;
  return v_id;
end;
$$;

-- Publishes a copy of a private note. p_body is the previewed text exactly as the reader confirmed it, never
-- the note itself: a note edited in another tab must not publish words nobody previewed.
create function public.share_entry(
  p_client_id uuid, p_entry uuid, p_club uuid, p_section uuid, p_title text, p_body text,
  p_visibility text default 'members'
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_book uuid;
  v_id uuid;
begin
  select id into v_id from public.threads where author_id = v_user and client_id = p_client_id;
  if found then return v_id; end if;

  select s.book_id into v_book
  from public.journal_entries e join public.shelf_entries s on s.id = e.shelf_entry_id
  where e.id = p_entry and e.user_id = v_user for share of e;
  if not found then perform private.fail('not_found'); end if;
  if not exists (select 1 from public.clubs where id = p_club and book_id = v_book) then
    perform private.fail('different_book');
  end if;

  v_id := public.create_thread(p_client_id, p_club, p_section, p_title, p_body, p_visibility);
  insert into public.shared_entries (thread_id, journal_entry_id, user_id)
  values (v_id, p_entry, v_user) on conflict (thread_id) do nothing;
  return v_id;
end;
$$;

create function public.create_reply(p_client_id uuid, p_thread uuid, p_body text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_club uuid;
  v_removed_at timestamptz;
  v_id uuid;
begin
  select id into v_id from public.replies where author_id = v_user and client_id = p_client_id;
  if found then return v_id; end if;
  select club_id, removed_at into v_club, v_removed_at from public.threads where id = p_thread for share;
  -- One answer for "no such thread" and "not yours to reply to", so ids cannot be probed.
  if v_club is null or not private.can_post(v_club, 'reply') then perform private.fail('not_allowed'); end if;
  if v_removed_at is not null then perform private.fail('post_removed'); end if;
  perform private.hit_rate_limit(v_user, 'reply', 60, interval '1 hour');
  insert into public.replies (client_id, thread_id, author_id, body)
  values (p_client_id, p_thread, v_user, btrim(p_body))
  on conflict (author_id, client_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.replies where author_id = v_user and client_id = p_client_id;
  end if;
  return v_id;
end;
$$;

create function public.pin_thread(p_thread uuid, p_pinned boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  update public.threads t set pinned_at = case when p_pinned then coalesce(t.pinned_at, now()) end
  from public.clubs c
  where t.id = p_thread and t.removed_at is null and c.id = t.club_id
    and c.host_id = v_user and c.archived_at is null;
  if not found then perform private.fail('not_allowed'); end if;
end;
$$;

-- Erases a post. It disappears when nothing by someone else hangs off it; otherwise a nameless, wordless
-- placeholder stays so the other people's replies keep their place. p_by: 'author' or 'host'.
create function private.erase_thread(p_thread uuid, p_by text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_author uuid;
begin
  select author_id into v_author from public.threads where id = p_thread for update;
  if p_by = 'author' and not exists (
    select 1 from public.replies
    where thread_id = p_thread and author_id is not null and author_id <> v_author) then
    delete from public.threads where id = p_thread;
    return;
  end if;
  update public.threads
  set title = null, body = null, author_id = null, pinned_at = null, removed_at = now(), removed_by = p_by
  where id = p_thread and removed_at is null;
  delete from public.shared_entries where thread_id = p_thread;
  update public.reports set resolution = 'removed', resolved_at = now()
  where thread_id = p_thread and reply_id is null and resolved_at is null;
end;
$$;

create function private.erase_reply(p_reply uuid, p_by text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_reply public.replies;
begin
  select * into v_reply from public.replies where id = p_reply for update;
  if p_by = 'author' and not exists (
    select 1 from public.replies
    where thread_id = v_reply.thread_id and author_id is not null and author_id <> v_reply.author_id
      and (created_at, id) > (v_reply.created_at, v_reply.id)) then
    delete from public.replies where id = p_reply;
    return;
  end if;
  update public.replies set body = null, author_id = null, removed_at = now(), removed_by = p_by
  where id = p_reply and removed_at is null;
  update public.reports set resolution = 'removed', resolved_at = now()
  where reply_id = p_reply and resolved_at is null;
end;
$$;

-- For the author. Works after leaving the club and in an archived one: it is still their writing.
create function public.remove_own_post(p_thread uuid default null, p_reply uuid default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  if num_nonnulls(p_thread, p_reply) <> 1 then perform private.fail('invalid_input'); end if;
  if p_thread is not null then
    perform 1 from public.threads where id = p_thread and author_id = v_user;
    if not found then perform private.fail('not_allowed'); end if;
    perform private.erase_thread(p_thread, 'author');
  else
    perform 1 from public.replies where id = p_reply and author_id = v_user;
    if not found then perform private.fail('not_allowed'); end if;
    perform private.erase_reply(p_reply, 'author');
  end if;
end;
$$;

-- Reports --------------------------------------------------------------------------------------------

create function public.report_post(p_thread uuid, p_reason text, p_details text default '', p_reply uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_club uuid;
begin
  select t.club_id into v_club from public.threads t
  join public.clubs c on c.id = t.club_id
  where t.id = p_thread and c.archived_at is null
    and (t.club_id in (select private.readable_clubs())
      or (p_reply is null and t.visibility = 'public'))
    and case when p_reply is null then t.removed_at is null else exists (
      select 1 from public.replies r where r.id = p_reply and r.thread_id = t.id and r.removed_at is null) end;
  if not found then perform private.fail('not_found'); end if;
  if exists (select 1 from public.reports where reporter_id = v_user and thread_id = p_thread
    and reply_id is not distinct from p_reply and resolved_at is null) then
    return;
  end if;
  perform private.hit_rate_limit(v_user, 'report', 20, interval '1 hour');
  insert into public.reports (club_id, thread_id, reply_id, reporter_id, reason, details)
  values (v_club, p_thread, p_reply, v_user, p_reason, btrim(p_details))
  on conflict do nothing;
end;
$$;

-- p_resolution: kept | moved | removed. Closes every open report on the same post.
create function public.resolve_report(p_report uuid, p_resolution text, p_section uuid default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_report public.reports;
  v_author uuid;
begin
  select r.* into v_report from public.reports r join public.clubs c on c.id = r.club_id
  where r.id = p_report and c.host_id = v_user and c.archived_at is null for update of r;
  if not found then perform private.fail('not_allowed'); end if;
  if v_report.resolved_at is not null then return; end if;

  if v_report.reply_id is null or p_resolution = 'moved' then
    select author_id into v_author from public.threads where id = v_report.thread_id;
  else
    select author_id into v_author from public.replies where id = v_report.reply_id;
  end if;

  if p_resolution = 'moved' then
    -- Moving applies to the whole thread, also when the report is about a reply in it.
    update public.threads t set club_section_id = p_section
    from public.club_sections cur, public.club_sections nxt
    where t.id = v_report.thread_id and cur.id = t.club_section_id
      and nxt.id = p_section and nxt.club_id = t.club_id and nxt.position > cur.position;
    if not found then perform private.fail('invalid_section'); end if;
  elsif p_resolution = 'removed' then
    if v_report.reply_id is null then
      perform private.erase_thread(v_report.thread_id, 'host');
    else
      perform private.erase_reply(v_report.reply_id, 'host');
    end if;
  elsif p_resolution is distinct from 'kept' then
    perform private.fail('invalid_input');
  end if;

  update public.reports set resolution = p_resolution, resolved_at = now()
  where thread_id = v_report.thread_id and reply_id is not distinct from v_report.reply_id and resolved_at is null;

  if p_resolution in ('moved', 'removed') and v_author <> v_user then
    insert into public.notifications (user_id, kind, club_id, thread_id)
    values (v_author, 'post_' || p_resolution, v_report.club_id, v_report.thread_id);
  end if;
end;
$$;

-- Profiles -------------------------------------------------------------------------------------------

-- What a reader chose to show. Positions are numbers only: a chapter name could give the plot away.
create function public.profile_shelf(p_profile uuid)
returns table (book_id uuid, status text, section_position integer, section_count bigint)
language sql stable security definer set search_path = ''
as $$
  select s.book_id, s.status,
    case when p.show_progress and s.status = 'reading' then cur.position end,
    case when p.show_progress and s.status = 'reading' and cur.position is not null then
      (select count(*) from public.book_sections b where b.book_id = s.book_id and b.position > 0) end
  from public.profiles p
  join public.shelf_entries s on s.user_id = p.id
  left join public.book_sections cur on cur.id = s.current_section_id
  where p.id = p_profile and p.show_shelves
  order by s.updated_at desc limit 200;
$$;

-- Clubs joined through open joining, if the reader opted in. Approval-club membership is never returned.
create function public.profile_clubs(p_profile uuid) returns table (club_id uuid)
language sql stable security definer set search_path = ''
as $$
  select m.club_id
  from public.profiles p
  join public.club_members m on m.user_id = p.id and m.status = 'approved' and m.joined_openly
  join public.clubs c on c.id = m.club_id and c.join_policy = 'open'
  where p.id = p_profile and p.show_clubs
  order by m.created_at desc limit 200;
$$;

-- Account deletion ------------------------------------------------------------------------------------

-- True when deleting the club would take something from someone else.
create function private.club_has_others(p_club uuid, p_user uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from public.club_members where club_id = p_club and status = 'approved' and user_id <> p_user)
    or exists (select 1 from public.threads where club_id = p_club and author_id <> p_user)
    or exists (select 1 from public.replies r join public.threads t on t.id = r.thread_id
      where t.club_id = p_club and r.author_id <> p_user);
$$;

create function public.account_deletion_preview()
returns table (club_id uuid, name text, outcome text, other_members bigint)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.name, case when private.club_has_others(c.id, c.host_id) then 'archived' else 'deleted' end,
    (select count(*) from public.club_members m where m.club_id = c.id and m.status = 'approved')
  from public.clubs c where c.host_id = (select auth.uid()) order by c.created_at;
$$;

-- Everything that must happen before the auth user goes. Safe to run again after an interruption: each step
-- only touches what is still there. Profile, shelf, journal and memberships then cascade with the user.
create function public.prepare_account_deletion() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_id uuid;
begin
  for v_id in select id from public.clubs where host_id = v_user for update loop
    if private.club_has_others(v_id, v_user) then
      update public.clubs set archived_at = coalesce(archived_at, now()) where id = v_id;
    else
      delete from public.clubs where id = v_id;
    end if;
  end loop;
  -- Newest first, so a run of the person's own replies disappears instead of leaving placeholders.
  for v_id in select id from public.replies where author_id = v_user order by created_at desc, id desc loop
    perform private.erase_reply(v_id, 'author');
  end loop;
  for v_id in select id from public.threads where author_id = v_user loop
    perform private.erase_thread(v_id, 'author');
  end loop;
end;
$$;

-- Callable surface -----------------------------------------------------------------------------------

revoke execute on all functions in schema private from public;
revoke execute on all functions in schema public from public, anon, authenticated, service_role;
grant execute on function
  public.search_books(text, integer, integer),
  public.search_clubs(text, text, uuid, integer, integer),
  public.club_member_counts(uuid[]),
  public.profile_shelf(uuid),
  public.profile_clubs(uuid)
to anon, authenticated;
grant execute on function
  public.similar_books(text, text),
  public.create_book(uuid, text, text, text, text, jsonb),
  public.add_book_sections(uuid, jsonb),
  public.create_club(uuid, uuid, text, text, text, text, text, text, text, jsonb),
  public.add_club_section(uuid, uuid, text, text, boolean),
  public.remove_from_shelf(uuid),
  public.join_club(uuid),
  public.leave_club(uuid),
  public.manage_member(uuid, uuid, text),
  public.create_thread(uuid, uuid, uuid, text, text, text),
  public.share_entry(uuid, uuid, uuid, uuid, text, text, text),
  public.create_reply(uuid, uuid, text),
  public.pin_thread(uuid, boolean),
  public.remove_own_post(uuid, uuid),
  public.report_post(uuid, text, text, uuid),
  public.resolve_report(uuid, text, uuid),
  public.account_deletion_preview(),
  public.prepare_account_deletion()
to authenticated;
