create table admins (user_id uuid primary key references auth.users on delete cascade);
create table site (id int primary key check (id=1), html text not null, title text, bg text, accent text);
alter table admins enable row level security;
alter table site enable row level security;
create policy "see own admin row" on admins for select using (user_id = auth.uid());
create policy "public read" on site for select using (true);
create policy "admin insert" on site for insert with check (exists(select 1 from admins where user_id=auth.uid()));
create policy "admin update" on site for update using (exists(select 1 from admins where user_id=auth.uid()));
insert into storage.buckets (id,name,public) values ('media','media',true);
create policy "admin upload" on storage.objects for insert to authenticated
  with check (bucket_id='media' and exists(select 1 from public.admins where user_id=auth.uid()));

-- After creating your user in Authentication > Users:
-- insert into admins select id from auth.users where email='YOU@EXAMPLE.COM';
