-- ============================================================
-- IN TIME REALTY — Contact form on the public site
-- The live database never got contact_inquiries (002), so this creates it
-- with everything the new form needs. Safe to run more than once.
-- ============================================================

create table if not exists public.contact_inquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  email       text not null,
  created_at  timestamptz not null default now()
);

alter table public.contact_inquiries add column if not exists topic   text not null default 'availability';
alter table public.contact_inquiries add column if not exists message text;

-- Size and shape limits, so the open form can't be used to stuff the table.
alter table public.contact_inquiries drop constraint if exists contact_inquiries_email_check;
alter table public.contact_inquiries add constraint contact_inquiries_email_check
  check (char_length(email) <= 254 and email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
alter table public.contact_inquiries drop constraint if exists contact_inquiries_name_check;
alter table public.contact_inquiries add constraint contact_inquiries_name_check
  check (name is null or char_length(name) <= 120);
alter table public.contact_inquiries drop constraint if exists contact_inquiries_message_check;
alter table public.contact_inquiries add constraint contact_inquiries_message_check
  check (message is null or char_length(message) <= 2000);
alter table public.contact_inquiries drop constraint if exists contact_inquiries_topic_check;
alter table public.contact_inquiries add constraint contact_inquiries_topic_check
  check (topic in ('availability', 'waitlist', 'resident', 'other'));

alter table public.contact_inquiries enable row level security;

-- Visitors can send a message but can never read, change, or delete any.
revoke all on public.contact_inquiries from anon, authenticated;
grant insert (name, email, topic, message) on public.contact_inquiries to anon, authenticated;
grant select on public.contact_inquiries to authenticated;

drop policy if exists "Anyone can submit contact inquiry" on public.contact_inquiries;
create policy "Anyone can submit contact inquiry"
  on public.contact_inquiries for insert
  to anon, authenticated
  with check (true);  -- column grants + check constraints above do the validating

-- Only admins can read them (shown at /admin/inquiries).
drop policy if exists "Admins can read all inquiries" on public.contact_inquiries;
create policy "Admins can read all inquiries"
  on public.contact_inquiries for select
  to authenticated
  using ((select public.get_my_role()) = 'admin');

-- Spam brake: one message per email address per day.
create unique index if not exists contact_inquiries_email_day
  on public.contact_inquiries (lower(email), ((created_at at time zone 'utc')::date));
