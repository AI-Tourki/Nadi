-- In-app activity. Rows carry a kind and ids, never quoted text or names: the reader's position decides
-- what the server may show when the row is rendered.

create function private.notify_reply() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, club_id, thread_id, reply_id)
  select p.user_id, case when p.user_id = t.author_id then 'reply' else 'thread_reply' end, t.club_id, t.id, new.id
  from public.threads t
  join public.clubs c on c.id = t.club_id
  -- The person who started it and everyone who has replied, once each.
  cross join lateral (
    select t.author_id as user_id
    union select r.author_id from public.replies r where r.thread_id = t.id
  ) p
  where t.id = new.thread_id and p.user_id <> new.author_id
    -- Someone who left can no longer read the reply, so do not call them back to it.
    and (c.host_id = p.user_id or exists (
      select 1 from public.club_members m
      where m.club_id = t.club_id and m.user_id = p.user_id and m.status = 'approved'));
  return null;
end;
$$;
create trigger notify_reply after insert on public.replies
  for each row execute function private.notify_reply();

create function private.notify_membership() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      insert into public.notifications (user_id, kind, club_id, actor_id)
      select host_id, 'join_request', id, new.user_id from public.clubs where id = new.club_id and host_id is not null;
    end if;
    return null;
  end if;
  if new.status = 'approved' and old.status <> 'approved' then
    insert into public.notifications (user_id, kind, club_id) values (new.user_id, 'join_approved', new.club_id);
  elsif new.status = 'removed' and old.status <> 'removed' then
    insert into public.notifications (user_id, kind, club_id) values (new.user_id, 'member_removed', new.club_id);
  elsif new.is_selected <> old.is_selected then
    insert into public.notifications (user_id, kind, club_id)
    values (new.user_id, case when new.is_selected then 'posting_granted' else 'posting_revoked' end, new.club_id);
  end if;
  return null;
end;
$$;
create trigger notify_membership after insert or update of status, is_selected on public.club_members
  for each row execute function private.notify_membership();

create function private.notify_report() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, club_id, thread_id, reply_id)
  select host_id, 'report', id, new.thread_id, new.reply_id
  from public.clubs where id = new.club_id and host_id is not null and host_id <> new.reporter_id;
  return null;
end;
$$;
create trigger notify_report after insert on public.reports
  for each row execute function private.notify_report();

create function private.notify_report_resolved() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, club_id, thread_id)
  select new.reporter_id, 'report_resolved', c.id, new.thread_id
  from public.clubs c where c.id = new.club_id and new.reporter_id is not null
    and new.reporter_id is distinct from c.host_id;
  return null;
end;
$$;
create trigger notify_report_resolved after update of resolved_at on public.reports
  for each row when (old.resolved_at is null and new.resolved_at is not null)
  execute function private.notify_report_resolved();

create function private.notify_archived() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, club_id)
  select user_id, 'club_archived', club_id from public.club_members
  where club_id = new.id and status = 'approved';
  return null;
end;
$$;
create trigger notify_archived after update of archived_at on public.clubs
  for each row when (old.archived_at is null and new.archived_at is not null)
  execute function private.notify_archived();
