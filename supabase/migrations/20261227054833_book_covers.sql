-- Covers that readers choose from Open Library for books they added. Only the Open Library cover number is kept.

create table public.book_covers (
  book_id uuid not null references public.books (id) on delete cascade,
  language text not null check (language in ('ar', 'en')),
  cover_id integer not null check (cover_id > 0),
  chosen_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Kept rather than deleted, so the same cover cannot be chosen again. README: "Remove a book cover".
  removed_at timestamptz,
  primary key (book_id, language, cover_id)
);
create unique index book_covers_live_idx on public.book_covers (book_id, language) where removed_at is null;
create index book_covers_chosen_by_idx on public.book_covers (chosen_by);
alter table public.book_covers enable row level security;

-- chosen_by is not granted, for the same reason as books.created_by.
grant select (book_id, language, cover_id) on public.book_covers to anon, authenticated;
create policy "anyone reads live covers" on public.book_covers for select to anon, authenticated using (removed_at is null);

-- Covers that may not be chosen for this book. Null when the caller did not add it, and so may not choose at all.
create function public.removed_covers(p_book uuid) returns integer[]
language sql stable security definer set search_path = ''
as $$
  select array(select cover_id from public.book_covers where book_id = p_book and removed_at is not null)
  from public.books where id = p_book and created_by = auth.uid();
$$;

-- The next moment NADI may search Open Library, shared by every server instance.
create table private.open_library_slot (
  only_row boolean primary key default true check (only_row),
  next_at timestamptz not null default now()
);
alter table private.open_library_slot enable row level security; -- no policies: functions only
insert into private.open_library_slot default values;

-- Reserves the next search and returns the milliseconds to wait for it. Refuses when the queue is long.
create function public.start_cover_search(p_book uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_at timestamptz;
begin
  if not exists (select 1 from public.books where id = p_book and created_by = v_user) then
    perform private.fail('not_allowed');
  end if;
  perform private.hit_rate_limit(v_user, 'cover_search', 30, interval '1 hour');
  -- A little over a second apart, because the network can bring two requests closer together.
  update private.open_library_slot set next_at = greatest(next_at, clock_timestamp()) + interval '1200 milliseconds'
    where only_row returning next_at - interval '1200 milliseconds' into v_at;
  if v_at > clock_timestamp() + interval '6 seconds' then perform private.fail('rate_limited'); end if;
  return greatest(0, ceil(extract(epoch from v_at - clock_timestamp()) * 1000));
end;
$$;

-- The server checks first that its own search found this cover for this book. Someone calling this directly skips
-- that check, but can still only name an Open Library cover, on a book they added, that has none yet.
create function public.set_book_cover(p_book uuid, p_language text, p_cover_id integer) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_live integer;
begin
  perform 1 from public.books where id = p_book and created_by = v_user for no key update;
  if not found then perform private.fail('not_allowed'); end if;
  select cover_id into v_live from public.book_covers where book_id = p_book and language = p_language and removed_at is null;
  if v_live = p_cover_id then return; end if; -- a repeated request
  if v_live is not null then perform private.fail('cover_exists'); end if;
  if exists (select 1 from public.book_covers where book_id = p_book and cover_id = p_cover_id and removed_at is not null) then
    perform private.fail('cover_removed');
  end if;
  perform private.hit_rate_limit(v_user, 'cover', 20, interval '1 hour');
  insert into public.book_covers (book_id, language, cover_id, chosen_by) values (p_book, p_language, p_cover_id, v_user);
end;
$$;

revoke execute on function public.removed_covers(uuid), public.start_cover_search(uuid), public.set_book_cover(uuid, text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.removed_covers(uuid), public.start_cover_search(uuid), public.set_book_cover(uuid, text, integer)
  to authenticated;
