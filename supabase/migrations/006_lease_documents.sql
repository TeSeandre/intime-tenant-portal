-- Original signed files imported directly through a trusted database session.
-- The same lease access rules apply to every part. No public object URL.
create table public.lease_documents (
  lease_id uuid references public.leases(id) on delete restrict,
  part integer check (part>=0),
  content_base64 text not null check (length(content_base64) between 4 and 120000),
  primary key(lease_id,part)
);
alter table public.lease_documents enable row level security;
revoke all on public.lease_documents from public, anon, authenticated;
grant select on public.lease_documents to authenticated;
create policy lease_reader on public.lease_documents for select to authenticated
using (exists(select 1 from public.leases l where l.id=lease_id
  and l.pdf_url like 'lease-document:%'
  and (l.tenant_id=(select auth.uid()) or (select public.get_my_role())='admin')));
