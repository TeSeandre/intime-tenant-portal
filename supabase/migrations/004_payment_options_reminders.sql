-- Preserve all existing tenant insert restrictions. Only extend the method list.
alter policy "Tenants can insert own payments" on public.payments
with check (
  tenant_id=(select auth.uid()) and status='pending' and confirmed_by is null
  and paid_date is null and amount>0 and amount<=50000
  and method in ('zelle','cashapp','cash','cashier_check')
);

-- Only the trusted scheduled job can access this delivery log or run the function.
create table intime_private.rent_reminders (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  due_on date not null,
  message_id uuid not null unique,
  email_sent_at timestamptz,
  primary key(tenant_id,due_on)
);
alter table intime_private.rent_reminders enable row level security;
revoke all on intime_private.rent_reminders from public, anon, authenticated;

create function intime_private.prepare_rent_reminders()
returns table(delivery_id uuid, recipient_email text, due_date date)
language plpgsql security invoker set search_path='' as $$
declare
  today date := (now() at time zone 'America/Chicago')::date;
  first_day date := date_trunc('month',today)::date;
  next_month date := (first_day+interval '1 month')::date;
  manager uuid;
  person record;
  mid uuid;
begin
  select id into manager from public.profiles where role='admin' order by created_at,id limit 1;
  if manager is null then return; end if;
  for person in
    select t.id, au.email from public.tenants t
    join auth.users au on au.id=t.id and lower(au.email)=lower(t.email)
    join public.profiles p on p.id=t.id and p.role='tenant'
    join public.units u on u.id=t.unit_id
    join public.leases l on l.id=t.lease_id and l.tenant_id=t.id and l.unit_id=u.id
    left join lateral (
      select min(c.date) as due, sum(c.amount) as rent
      from public.charges c where c.tenant_id=t.id and c.type='rent'
      and c.date>=first_day and c.date<next_month
    ) ch on true
    where au.email_confirmed_at is not null and au.deleted_at is null
      and (au.banned_until is null or au.banned_until<=now())
      and u.status='occupied' and u.rent_amount>0 and u.address not ilike 'TEST ONLY%'
      and l.signed_at is not null and l.pdf_url is not null
      and l.start_date<=today and today<l.end_date
      and coalesce(ch.due,first_day)=today and coalesce(ch.rent,u.rent_amount)>0
      and not exists (
        select from public.payments pay where pay.tenant_id=t.id
        and pay.status in ('pending','confirmed')
        and (pay.due_date>=first_day and pay.due_date<next_month or
          pay.due_date is null and coalesce(pay.paid_date,(pay.created_at at time zone 'America/Chicago')::date) between first_day and today)
        group by pay.tenant_id
        having bool_or(pay.status='pending' or pay.due_date is null)
          or sum(pay.amount)>=coalesce(ch.rent,u.rent_amount)
      )
  loop
    mid:=gen_random_uuid();
    insert into intime_private.rent_reminders(tenant_id,due_on,message_id)
      values(person.id,today,mid) on conflict do nothing;
    if found then
      insert into public.messages(id,sender_id,recipient_id,thread_id,body)
        values(mid,manager,person.id,least(manager,person.id)::text||'-'||greatest(manager,person.id)::text,
        'Rent reminder for '||to_char(today,'FMMonth FMDD, YYYY')||'. Rent is due today. Open Pay Rent to review your options. If you already paid, please do not pay again. Contact management here with any questions.');
    end if;
    return query select r.message_id,person.email::text,r.due_on
      from intime_private.rent_reminders r where r.tenant_id=person.id
      and r.due_on=today and r.email_sent_at is null;
  end loop;
end $$;
revoke all on function intime_private.prepare_rent_reminders() from public, anon, authenticated;
