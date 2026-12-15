-- Email evidence, never automatically counted as verified rent or a charge.
create table public.rent_receipts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  received_on date not null,
  rent_month date,
  amount numeric(12,2) not null check (amount > 0),
  source_message text not null unique,
  transaction_ref text unique,
  review_note text,
  third_party boolean not null default false,
  imported_at timestamptz not null default now()
);
alter table public.rent_receipts enable row level security;
revoke all on public.rent_receipts from public, anon, authenticated;
grant select(id,tenant_id,received_on,rent_month,amount,review_note,third_party) on public.rent_receipts to authenticated;
create policy receipt_reader on public.rent_receipts for select to authenticated
using (tenant_id=(select auth.uid()) or (select public.get_my_role())='admin');
