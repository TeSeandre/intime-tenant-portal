-- ============================================================
-- IN TIME REALTY — Email alerts to the owner
-- Emails intimer.e@gmail.com when:
--   • someone sends the contact form on the public site, or
--   • a tenant sends a message to the landlord in the portal.
--
-- How it stays safe without a shared secret:
--   The trigger only tells the notify-owner Edge Function WHICH row is new (table + id).
--   The function then asks the database for that row through claim_owner_notification(),
--   which only service_role can call. It returns the row once, only if it is real and
--   less than 10 minutes old, so calling the function directly can't send fake or
--   repeat emails. There is also a cap of 30 alerts per hour.
-- ============================================================

create extension if not exists pg_net with schema extensions;
create schema if not exists intime_private;

-- One row per alert sent, so each message is emailed at most once.
create table if not exists intime_private.owner_notifications (
  source   text not null check (source in ('contact', 'message')),
  row_id   uuid not null,
  sent_at  timestamptz not null default now(),
  primary key (source, row_id)
);
alter table intime_private.owner_notifications enable row level security;

create or replace function public.claim_owner_notification(p_source text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  details jsonb;
begin
  -- Spam brake for the owner's inbox.
  if (select count(*) from intime_private.owner_notifications where sent_at > now() - interval '1 hour') >= 30 then
    return null;
  end if;

  if p_source = 'contact' then
    select jsonb_build_object(
             'kind', 'contact', 'name', c.name, 'email', c.email,
             'topic', c.topic, 'message', c.message, 'created_at', c.created_at)
      into details
      from public.contact_inquiries c
     where c.id = p_id and c.created_at > now() - interval '10 minutes';
  elsif p_source = 'message' then
    -- Only tenant → landlord messages (not the landlord's own replies).
    select jsonb_build_object(
             'kind', 'message', 'name', coalesce(t.name, sp.full_name, 'A resident'),
             'email', t.email, 'unit', concat_ws(' ', u.address, case when u.unit_number is not null then 'Unit ' || u.unit_number end),
             'message', m.body, 'created_at', m.created_at)
      into details
      from public.messages m
      join public.profiles sp on sp.id = m.sender_id and sp.role = 'tenant'
      join public.profiles rp on rp.id = m.recipient_id and rp.role = 'admin'
      left join public.tenants t on t.id = m.sender_id
      left join public.units u on u.id = t.unit_id
     where m.id = p_id and m.created_at > now() - interval '10 minutes';
  else
    return null;
  end if;

  if details is null then
    return null;
  end if;

  insert into intime_private.owner_notifications (source, row_id)
  values (p_source, p_id)
  on conflict do nothing;
  if not found then
    return null;  -- already emailed
  end if;

  return details;
end;
$$;

-- If the email fails to send, the function gives the claim back so a retry can work.
create or replace function public.release_owner_notification(p_source text, p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from intime_private.owner_notifications where source = p_source and row_id = p_id;
$$;

revoke all on function public.claim_owner_notification(text, uuid) from public, anon, authenticated;
revoke all on function public.release_owner_notification(text, uuid) from public, anon, authenticated;
grant execute on function public.claim_owner_notification(text, uuid) to service_role;
grant execute on function public.release_owner_notification(text, uuid) to service_role;

-- Trigger: hand the new row's id to the Edge Function. pg_net is asynchronous, so a slow
-- or failed email never slows down or blocks the form or the message itself.
create or replace function intime_private.notify_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://hbazaqgelzsvufcqitxc.supabase.co/functions/v1/notify-owner',
    body := jsonb_build_object('source', tg_argv[0], 'id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;
revoke all on function intime_private.notify_owner() from public, anon, authenticated;

drop trigger if exists notify_owner_contact on public.contact_inquiries;
create trigger notify_owner_contact
  after insert on public.contact_inquiries
  for each row execute function intime_private.notify_owner('contact');

drop trigger if exists notify_owner_message on public.messages;
create trigger notify_owner_message
  after insert on public.messages
  for each row execute function intime_private.notify_owner('message');
