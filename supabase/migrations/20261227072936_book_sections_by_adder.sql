-- The chapters of a book added without them. Before this, anyone signed in could set them, once and for good, for any
-- book that had none. Now only the reader who added the book may, and they may correct them until someone uses them.

drop function public.add_book_sections(uuid, jsonb);

-- A place on a shelf, a thought or a club's stop, from anyone, that is tied to one of the book's own sections.
-- "Before you start" does not count: it is never replaced.
create function private.book_sections_in_use(p_book uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1 from public.book_sections b where b.book_id = p_book and b.position > 0 and (
      exists (select 1 from public.shelf_entries s where s.current_section_id = b.id)
      or exists (select 1 from public.journal_entries j where j.book_section_id = b.id)
      or exists (select 1 from public.club_sections c where c.book_section_id = b.id)));
$$;
revoke execute on function private.book_sections_in_use(uuid) from public;

-- Whether the caller may set the book's sections now. Null when they did not add the book.
create function public.book_sections_open(p_book uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not private.book_sections_in_use(p_book) from public.books where id = p_book and created_by = auth.uid();
$$;

create function public.set_book_sections(p_book uuid, p_sections jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.require_user();
begin
  -- Two locks before looking. A new club or shelf entry holds the book, and a thought or a place holds its section.
  -- Whatever was being saved is finished and seen below; whatever comes later waits, and then finds the new sections.
  perform 1 from public.books where id = p_book and created_by = v_user for update;
  if not found then perform private.fail('not_allowed'); end if;
  perform 1 from public.book_sections where book_id = p_book and position > 0 for update;
  if private.book_sections_in_use(p_book) then perform private.fail('sections_in_use'); end if;

  perform private.hit_rate_limit(v_user, 'sections', 20, interval '1 hour');
  delete from public.book_sections where book_id = p_book and position > 0;
  perform private.insert_book_sections(p_book, p_sections);
end;
$$;

revoke execute on function public.book_sections_open(uuid), public.set_book_sections(uuid, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.book_sections_open(uuid), public.set_book_sections(uuid, jsonb) to authenticated;
