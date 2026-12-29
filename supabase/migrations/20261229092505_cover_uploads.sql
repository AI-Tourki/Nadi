-- Pictures that readers upload as covers for books they added. Additive: the code that is live before this keeps working.
--
-- The picture is kept here and not in storage. A public bucket would go on serving a picture after our link to it is gone, and a
-- storage file cannot be removed by the owner's SQL. Here a takedown, an undo and an account deletion erase it in the same step.

-- An uploaded cover is a row like any other, so replacing, undoing and the README's takedown work the same for both kinds.
alter table public.book_covers add column uploaded boolean not null default false;
grant select (uploaded) on public.book_covers to anon, authenticated;

-- Numbers far above Open Library's, so older code asks there for a cover that does not exist, and shows the poster.
create sequence private.uploaded_cover_ids as integer minvalue 2000000001;

create table private.cover_pictures (
  cover_id integer primary key,
  book_id uuid not null,
  language text not null,
  uploaded_by uuid not null references public.profiles (id) on delete cascade,
  -- Exactly what our server makes: one plain WebP picture with nothing after it, so no room for a place, a date or a script.
  picture bytea not null check (
    octet_length(picture) between 30 and 153600
    and substring(picture from 1 for 4) = 'RIFF'::bytea and substring(picture from 9 for 8) = 'WEBPVP8 '::bytea
    and get_byte(picture, 19) = 0 and get_byte(picture, 16) + get_byte(picture, 17) * 256 + get_byte(picture, 18) * 65536
      in (octet_length(picture) - 20, octet_length(picture) - 21)),
  foreign key (book_id, language, cover_id) references public.book_covers (book_id, language, cover_id) on delete cascade
);
create index cover_pictures_cover_idx on private.cover_pictures (book_id, language, cover_id);
create index cover_pictures_uploaded_by_idx on private.cover_pictures (uploaded_by);
alter table private.cover_pictures enable row level security; -- no policies: functions only

-- A cover that stops showing, for whatever reason, loses its picture at once.
create function private.erase_hidden_picture() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from private.cover_pictures where cover_id = new.cover_id and book_id = new.book_id and language = new.language;
  return null;
end;
$$;
create trigger erase_hidden_picture after update of removed_at, undone_at on public.book_covers
  for each row when (new.uploaded and (new.removed_at is not null or new.undone_at is not null))
  execute function private.erase_hidden_picture();

-- And a picture that goes, because its reader deleted their account, takes its cover off the book. Definer, because the
-- deletion is started by the auth server.
create function private.hide_erased_picture() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.book_covers set undone_at = now()
  where book_id = old.book_id and language = old.language and cover_id = old.cover_id and removed_at is null and undone_at is null;
  return null;
end;
$$;
create trigger hide_erased_picture after delete on private.cover_pictures
  for each row execute function private.hide_erased_picture();

-- Replaces the reader's earlier choice for this language. Someone calling this directly skips our server's cleaning, but the
-- table still takes nothing except a small, plain WebP picture, on a book they added.
create function public.upload_book_cover(p_book uuid, p_language text, p_picture text) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
  v_id integer;
begin
  perform 1 from public.books where id = p_book and created_by = v_user for no key update;
  if not found then perform private.fail('not_allowed'); end if;
  -- A picture has no number to recognise it by, so after a takedown this book takes no more uploads at all.
  if exists (select 1 from public.book_covers where book_id = p_book and removed_at is not null) then
    perform private.fail('cover_removed');
  end if;
  perform private.hit_rate_limit(v_user, 'cover_upload', 20, interval '1 day');
  -- At most 150 MB in all, so that uploads can never fill the database and stop everything else.
  if (select count(*) from private.cover_pictures) >= 1000 then perform private.fail('covers_unavailable'); end if;

  update public.book_covers set undone_at = now()
    where book_id = p_book and language = p_language and removed_at is null and undone_at is null;
  v_id := nextval('private.uploaded_cover_ids');
  insert into public.book_covers (book_id, language, cover_id, uploaded, chosen_by) values (p_book, p_language, v_id, true, v_user);
  insert into private.cover_pictures (cover_id, book_id, language, uploaded_by, picture)
  values (v_id, p_book, p_language, v_user, decode(p_picture, 'base64'));
  return v_id;
end;
$$;

-- For anyone: the picture of a cover that is showing now, in base64. Null for every other number.
create function public.cover_picture(p_cover integer) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(p.picture, 'base64')
  from private.cover_pictures p
  join public.book_covers c on c.book_id = p.book_id and c.language = p.language and c.cover_id = p.cover_id
  where p.cover_id = p_cover and c.removed_at is null and c.undone_at is null;
$$;

revoke execute on function public.upload_book_cover(uuid, text, text), public.cover_picture(integer)
  from public, anon, authenticated, service_role;
grant execute on function public.upload_book_cover(uuid, text, text) to authenticated;
grant execute on function public.cover_picture(integer) to anon, authenticated;
