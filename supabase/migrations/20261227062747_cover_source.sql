-- Where on Open Library a chosen cover comes from, so the book page can link back to that edition; and undoing a choice.

alter table public.book_covers add column source text check (source ~ '^(books|works)/OL[0-9]+[MW]$');
grant select (source) on public.book_covers to anon, authenticated;

-- Two ways a cover stops showing, kept apart on purpose:
--   undone_at:  the reader who added the book changed their mind. They may choose the same cover again.
--   removed_at: the owner took it down for a rights holder. No function clears it, and it can never be chosen again.
-- The row stays either way, so a cover can still be taken down after its reader has moved on to another.
alter table public.book_covers add column undone_at timestamptz;
drop index public.book_covers_live_idx;
create unique index book_covers_live_idx on public.book_covers (book_id, language) where removed_at is null and undone_at is null;
alter policy "anyone reads live covers" on public.book_covers using (removed_at is null and undone_at is null);

drop function public.set_book_cover(uuid, text, integer);

-- As before, and also keeps the source and replaces the reader's earlier choice. The server passes on what Open
-- Library answered, never what a browser sent.
create function public.set_book_cover(p_book uuid, p_language text, p_cover_id integer, p_source text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  perform 1 from public.books where id = p_book and created_by = v_user for no key update;
  if not found then perform private.fail('not_allowed'); end if;
  if p_source is null then perform private.fail('invalid_input'); end if;
  if exists (select 1 from public.book_covers where book_id = p_book and cover_id = p_cover_id and removed_at is not null) then
    perform private.fail('cover_removed');
  end if;
  if exists (select 1 from public.book_covers
    where book_id = p_book and language = p_language and cover_id = p_cover_id and undone_at is null) then
    return; -- a repeated request
  end if;
  perform private.hit_rate_limit(v_user, 'cover', 20, interval '1 hour');
  update public.book_covers set undone_at = now()
    where book_id = p_book and language = p_language and removed_at is null and undone_at is null;
  insert into public.book_covers (book_id, language, cover_id, source, chosen_by) values (p_book, p_language, p_cover_id, p_source, v_user)
  on conflict (book_id, language, cover_id) do update set undone_at = null, source = excluded.source;
end;
$$;

-- Takes the reader's own choice back. Touches only a cover that is showing, so it cannot reach a takedown.
create function public.undo_book_cover(p_book uuid, p_language text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  perform 1 from public.books where id = p_book and created_by = v_user for no key update;
  if not found then perform private.fail('not_allowed'); end if;
  update public.book_covers set undone_at = now()
    where book_id = p_book and language = p_language and removed_at is null and undone_at is null;
end;
$$;
revoke execute on function public.undo_book_cover(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.undo_book_cover(uuid, text) to authenticated;
revoke execute on function public.set_book_cover(uuid, text, integer, text) from public, anon, authenticated, service_role;
grant execute on function public.set_book_cover(uuid, text, integer, text) to authenticated;

-- What a search found for a book, kept for a day. Previewing and choosing read this and never search.
create table private.cover_searches (
  book_id uuid not null references public.books (id) on delete cascade,
  language text not null check (language in ('ar', 'en')),
  found jsonb not null check (jsonb_typeof(found) = 'array' and pg_column_size(found) < 16000),
  searched_at timestamptz not null default now(),
  primary key (book_id, language)
);
alter table private.cover_searches enable row level security; -- no policies: functions only

-- Null when nothing was searched in the last day, or the caller did not add the book.
create function public.saved_cover_search(p_book uuid, p_language text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select s.found from private.cover_searches s join public.books b on b.id = s.book_id
  where s.book_id = p_book and s.language = p_language and b.created_by = auth.uid() and s.searched_at > now() - interval '1 day';
$$;

-- For the server, after a search. Someone calling this directly changes only what they are offered themselves.
create function public.save_cover_search(p_book uuid, p_language text, p_found jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.books where id = p_book and created_by = private.require_user()) then
    perform private.fail('not_allowed');
  end if;
  insert into private.cover_searches (book_id, language, found) values (p_book, p_language, p_found)
  on conflict (book_id, language) do update set found = excluded.found, searched_at = now();
end;
$$;
revoke execute on function public.saved_cover_search(uuid, text), public.save_cover_search(uuid, text, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.saved_cover_search(uuid, text), public.save_cover_search(uuid, text, jsonb) to authenticated;
