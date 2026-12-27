-- When a reader last opened a club, for "new discussion up to your place" on their home page.
-- Owner only, like progress: a host must not learn who is reading.

create table public.club_visits (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  visited_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
create index club_visits_user_idx on public.club_visits (user_id);
alter table public.club_visits enable row level security;

grant select on public.club_visits to authenticated;
create policy "owner reads visits" on public.club_visits for select to authenticated
  using (user_id = (select auth.uid()));

create function public.record_club_visit(p_club uuid) returns void
language sql security definer set search_path = ''
as $$
  -- Only clubs the caller belongs to, so nothing can be piled up for others.
  insert into public.club_visits (club_id, user_id)
  select p_club, auth.uid() where p_club in (select private.readable_clubs())
  on conflict (club_id, user_id) do update set visited_at = now();
$$;
revoke execute on function public.record_club_visit(uuid) from public, anon, authenticated, service_role;
grant execute on function public.record_club_visit(uuid) to authenticated;
