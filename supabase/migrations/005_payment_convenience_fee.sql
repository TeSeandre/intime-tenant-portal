-- Payment reports only. Keep the rent ledger's amount exclusive of the fee.
alter table public.payments add column convenience_fee numeric(12,2) not null default 0;
alter table public.payments add constraint valid_convenience_fee check (
  convenience_fee = 0 or (method in ('cash','cashier_check') and amount > 0
    and convenience_fee = round(amount * 0.015, 2))
);
-- The existing permissive policy still requires pending, unconfirmed, own payments.
create policy tenant_report_fee on public.payments as restrictive for insert to authenticated
with check (tenant_id <> (select auth.uid()) or
  convenience_fee = case when method in ('cash','cashier_check')
    then round(amount * 0.015, 2) else 0 end);
