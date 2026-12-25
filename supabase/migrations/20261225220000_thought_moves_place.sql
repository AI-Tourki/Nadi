-- Writing a thought at a section says the reader has got that far, so the shelf follows it, in the same
-- transaction as the thought. Forward only: a note about an earlier chapter never moves anyone back.
-- Security invoker: it changes only what the writer could change themselves.

create function private.thought_moves_place() returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_shelf public.shelf_entries;
  v_place integer;
begin
  select * into v_shelf from public.shelf_entries where id = new.shelf_entry_id for update;
  if v_shelf.status <> 'reading' then return null; end if;

  if new.book_section_id is null then
    -- The reader's own words have no order, so they only fill an empty place.
    if v_shelf.current_section_id is null and v_shelf.current_label is null then
      update public.shelf_entries set current_label = coalesce(new.section_label_ar, new.section_label_en)
      where id = v_shelf.id;
    end if;
    return null;
  end if;

  if v_shelf.current_section_id is null then
    -- A place in the reader's own words cannot be compared with a section, so it stays.
    if v_shelf.current_label is not null then return null; end if;
  else
    select position into v_place from public.book_sections where id = v_shelf.current_section_id;
    if new.section_position <= v_place then return null; end if;
  end if;
  update public.shelf_entries set current_section_id = new.book_section_id where id = v_shelf.id;

  -- In a club the newest answer counts. Where the reader already said they are further along, keep that the newest.
  update public.club_progress p set club_section_id = p.club_section_id
  from public.club_sections reached, public.club_sections matched
  where p.user_id = new.user_id and reached.id = p.club_section_id
    and matched.club_id = p.club_id and matched.book_section_id = new.book_section_id
    and matched.position < reached.position;
  return null;
end;
$$;
create trigger thought_moves_place after insert on public.journal_entries
  for each row when (new.kind = 'thought') execute function private.thought_moves_place();
