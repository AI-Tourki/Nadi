-- A reflection whose original was deleted must say so, and one written without an original must not.
-- The link alone cannot tell them apart: both end as null.

alter table public.journal_entries add column original_deleted boolean not null default false;

create function private.note_original_deleted() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.reflects_on_id is null then
    new.original_deleted := old.reflects_on_id is not null or old.original_deleted;
  else
    new.original_deleted := false;
  end if;
  return new;
end;
$$;
create trigger note_original_deleted before update of reflects_on_id on public.journal_entries
  for each row when (old.kind = 'reflection') execute function private.note_original_deleted();
