-- NADI v1 schema. Access rules live in the next migration; nothing here is reachable until it runs.

create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;

-- New objects get no access unless a migration grants it.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;
-- EXECUTE for PUBLIC is a global default, so it cannot be revoked per schema.
alter default privileges for role postgres revoke execute on functions from public;

-- Folds spelling variants readers do not type consistently. Immutable so it can back a generated column.
create function private.normalize_search(p_text text) returns text
language sql immutable parallel safe set search_path = ''
as $$
  select pg_catalog.btrim(pg_catalog.regexp_replace(
    pg_catalog.translate(
      pg_catalog.regexp_replace(
        pg_catalog.lower(normalize(coalesce(p_text, ''), nfkc)),
        '[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', 'g'),
      'أإآٱةى٠١٢٣٤٥٦٧٨٩',
      'ااااهي0123456789'),
    '\s+', ' ', 'g'));
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 500),
  preferred_languages text[] not null default '{}' check (preferred_languages <@ array['ar', 'en']),
  avatar_updated_at timestamptz,
  show_shelves boolean not null default false,
  show_progress boolean not null default false,
  show_clubs boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title_ar text check (char_length(btrim(title_ar)) between 1 and 200),
  title_en text check (char_length(btrim(title_en)) between 1 and 200),
  author_ar text check (char_length(btrim(author_ar)) between 1 and 200),
  author_en text check (char_length(btrim(author_en)) between 1 and 200),
  search_text text not null generated always as (
    private.normalize_search(
      coalesce(title_ar, '') || ' ' || coalesce(title_en, '') || ' ' ||
      coalesce(author_ar, '') || ' ' || coalesce(author_en, ''))
  ) stored,
  created_by uuid references public.profiles (id) on delete set null,
  client_id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  check (title_ar is not null or title_en is not null),
  unique (created_by, client_id)
);
create index books_search_idx on public.books using gin (search_text extensions.gin_trgm_ops);

create table public.book_sections (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  position integer not null check (position >= 0),
  label_ar text check (char_length(btrim(label_ar)) between 1 and 120),
  label_en text check (char_length(btrim(label_en)) between 1 and 120),
  label_reveals_plot boolean not null default false,
  check (label_ar is not null or label_en is not null),
  unique (book_id, position),
  unique (id, book_id)
);

create table public.shelf_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id),
  status text not null default 'want' check (status in ('want', 'reading', 'finished')),
  current_section_id uuid,
  -- For books without sections, or an edition that does not match them.
  current_label text check (char_length(btrim(current_label)) between 1 and 120),
  progress_updated_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (current_section_id, book_id) references public.book_sections (id, book_id),
  unique (user_id, book_id),
  unique (id, user_id)
);
create index shelf_entries_book_idx on public.shelf_entries (book_id);
create index shelf_entries_section_idx on public.shelf_entries (current_section_id);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  shelf_entry_id uuid not null,
  kind text not null default 'thought' check (kind in ('thought', 'reflection')),
  body text not null check (char_length(btrim(body)) between 1 and 10000),
  book_section_id uuid references public.book_sections (id) on delete set null,
  -- Snapshot of where the reader was, so the note keeps its place if sections ever change.
  section_position integer,
  section_label_ar text check (char_length(btrim(section_label_ar)) between 1 and 120),
  section_label_en text check (char_length(btrim(section_label_en)) between 1 and 120),
  reflects_on_id uuid references public.journal_entries (id) on delete set null,
  client_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- NO ACTION, not CASCADE: taking a book off the shelf must not silently delete notes.
  foreign key (shelf_entry_id, user_id) references public.shelf_entries (id, user_id),
  check (kind = 'reflection' or section_label_ar is not null or section_label_en is not null),
  check (kind = 'reflection' or reflects_on_id is null),
  unique (user_id, client_id)
);
create unique index journal_one_reflection_idx on public.journal_entries (shelf_entry_id) where kind = 'reflection';
create index journal_shelf_idx on public.journal_entries (shelf_entry_id, created_at);
create index journal_section_idx on public.journal_entries (book_section_id);
create index journal_reflects_on_idx on public.journal_entries (reflects_on_id);

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id),
  host_id uuid references public.profiles (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  rules text not null check (char_length(btrim(rules)) between 1 and 1000),
  language text not null check (language in ('ar', 'en')),
  join_policy text not null default 'open' check (join_policy in ('open', 'approval')),
  start_policy text not null default 'members' check (start_policy in ('members', 'selected')),
  reply_policy text not null default 'members' check (reply_policy in ('members', 'selected')),
  archived_at timestamptz,
  client_id uuid not null,
  created_at timestamptz not null default now(),
  -- Also stops a host's auth user being deleted before their clubs were dealt with.
  check (host_id is not null or archived_at is not null),
  unique (host_id, client_id)
);
create index clubs_book_idx on public.clubs (book_id);

create table public.club_sections (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  book_section_id uuid references public.book_sections (id) on delete set null,
  position integer not null check (position >= 0),
  label_ar text check (char_length(btrim(label_ar)) between 1 and 120),
  label_en text check (char_length(btrim(label_en)) between 1 and 120),
  label_reveals_plot boolean not null default false,
  check (label_ar is not null or label_en is not null),
  -- Deferrable so a new stop can be slotted in by shifting the later ones.
  constraint club_sections_order_key unique (club_id, position) deferrable initially immediate,
  unique (club_id, book_section_id),
  unique (id, club_id)
);
create index club_sections_book_section_idx on public.club_sections (book_section_id);

create table public.club_members (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('pending', 'approved', 'removed')),
  is_selected boolean not null default false,
  -- A host switching an approval club to open must not expose who had joined privately.
  joined_openly boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
create index club_members_user_idx on public.club_members (user_id);

create table public.club_progress (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  club_section_id uuid not null,
  updated_at timestamptz not null default now(),
  primary key (club_id, user_id),
  foreign key (club_section_id, club_id) references public.club_sections (id, club_id) on delete cascade
);
create index club_progress_user_idx on public.club_progress (user_id);
create index club_progress_section_idx on public.club_progress (club_section_id);

create table public.threads (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  club_section_id uuid not null,
  author_id uuid references public.profiles (id) on delete set null,
  title text check (char_length(btrim(title)) between 1 and 120),
  body text check (char_length(btrim(body)) between 1 and 10000),
  visibility text not null default 'members' check (visibility in ('members', 'public')),
  pinned_at timestamptz,
  client_id uuid not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  removed_at timestamptz,
  removed_by text check (removed_by in ('author', 'host')),
  foreign key (club_section_id, club_id) references public.club_sections (id, club_id),
  -- A removed post keeps no words and no name; a live post always has both.
  check (case when removed_at is null
    then author_id is not null and body is not null and removed_by is null
    else author_id is null and body is null and title is null and removed_by is not null end),
  unique (author_id, client_id)
);
create index threads_club_idx on public.threads (club_id, created_at desc);
create index threads_section_idx on public.threads (club_section_id);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text check (char_length(btrim(body)) between 1 and 5000),
  client_id uuid not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  removed_at timestamptz,
  removed_by text check (removed_by in ('author', 'host')),
  check (case when removed_at is null
    then author_id is not null and body is not null and removed_by is null
    else author_id is null and body is null and removed_by is not null end),
  unique (author_id, client_id)
);
create index replies_thread_idx on public.replies (thread_id, created_at);

create table public.shared_entries (
  thread_id uuid primary key references public.threads (id) on delete cascade,
  journal_entry_id uuid not null references public.journal_entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index shared_entries_entry_idx on public.shared_entries (journal_entry_id);
create index shared_entries_user_idx on public.shared_entries (user_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  thread_id uuid not null references public.threads (id) on delete cascade,
  reply_id uuid references public.replies (id) on delete cascade, -- null: the thread itself
  reporter_id uuid references public.profiles (id) on delete set null,
  reason text not null check (reason in ('spoiler', 'inappropriate', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  resolution text check (resolution in ('kept', 'moved', 'removed')),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check ((resolution is null) = (resolved_at is null))
);
create unique index reports_one_open_idx on public.reports (reporter_id, thread_id, reply_id)
  nulls not distinct where resolved_at is null and reporter_id is not null;
create index reports_club_idx on public.reports (club_id, created_at desc);
create index reports_thread_idx on public.reports (thread_id);
create index reports_reply_idx on public.reports (reply_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in (
    'reply', 'thread_reply', 'join_request', 'join_approved', 'join_declined', 'member_removed',
    'posting_granted', 'posting_revoked', 'report', 'report_resolved', 'post_moved', 'post_removed',
    'club_archived')),
  club_id uuid not null references public.clubs (id) on delete cascade,
  thread_id uuid references public.threads (id) on delete cascade,
  reply_id uuid references public.replies (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete cascade, -- join_request only: who is asking
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_club_idx on public.notifications (club_id);
create index notifications_thread_idx on public.notifications (thread_id);
create index notifications_reply_idx on public.notifications (reply_id);
create index notifications_actor_idx on public.notifications (actor_id);

create table private.rate_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index rate_events_lookup_idx on private.rate_events (user_id, action, created_at);

-- Every reader has a profile from the moment the account exists. Never derived from the email address.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 60), ''), 'Reader'));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.shelf_entry_before_write() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.current_section_id is not null or new.current_label is not null then
      new.progress_updated_at := now();
    end if;
  elsif (new.current_section_id, new.current_label) is distinct from (old.current_section_id, old.current_label) then
    new.progress_updated_at := now();
  end if;
  if new.status in ('reading', 'finished') then
    new.started_at := coalesce(new.started_at, now());
  end if;
  if new.status = 'finished' then
    new.finished_at := coalesce(new.finished_at, now());
  else
    new.finished_at := null;
  end if;
  return new;
end;
$$;
create trigger shelf_entry_before_write before insert or update on public.shelf_entries
  for each row execute function private.shelf_entry_before_write();

-- Security invoker on purpose: it reads the shelf and the original note as the writer, so RLS applies.
create function private.journal_entry_before_write() returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_shelf public.shelf_entries;
  v_section public.book_sections;
begin
  select * into v_shelf from public.shelf_entries where id = new.shelf_entry_id and user_id = new.user_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  if tg_op = 'UPDATE' then
    new.updated_at := now();
  elsif new.kind = 'reflection' and v_shelf.status <> 'finished' then
    raise exception 'book_not_finished' using errcode = 'P0001';
  end if;

  if new.book_section_id is not null then
    if tg_op = 'INSERT' or new.book_section_id is distinct from old.book_section_id then
      select * into v_section from public.book_sections
        where id = new.book_section_id and book_id = v_shelf.book_id;
      if not found then
        raise exception 'invalid_section' using errcode = 'P0001';
      end if;
      new.section_position := v_section.position;
      new.section_label_ar := v_section.label_ar;
      new.section_label_en := v_section.label_en;
    else
      new.section_label_ar := old.section_label_ar;
      new.section_label_en := old.section_label_en;
    end if;
  elsif tg_op = 'INSERT' or (old.book_section_id is not null
      and (new.section_label_ar, new.section_label_en) is distinct from (old.section_label_ar, old.section_label_en)) then
    new.section_position := null;
  end if;

  if new.reflects_on_id is not null and (tg_op = 'INSERT' or new.reflects_on_id is distinct from old.reflects_on_id)
    and not exists (
      select 1 from public.journal_entries e
      where e.id = new.reflects_on_id and e.shelf_entry_id = new.shelf_entry_id and e.kind = 'thought') then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger journal_entry_before_write before insert or update on public.journal_entries
  for each row execute function private.journal_entry_before_write();

create function private.touch_club_progress() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger touch_club_progress before insert or update on public.club_progress
  for each row execute function private.touch_club_progress();

create function private.mark_edited() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.edited_at := now();
  return new;
end;
$$;
create trigger threads_mark_edited before update of title, body on public.threads
  for each row when (new.removed_at is null and (old.title, old.body) is distinct from (new.title, new.body))
  execute function private.mark_edited();
create trigger replies_mark_edited before update of body on public.replies
  for each row when (new.removed_at is null and old.body is distinct from new.body)
  execute function private.mark_edited();
