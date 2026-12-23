-- Portfolio database. Run the whole file in Supabase: SQL Editor > New query > Run.
-- First create your login: Authentication > Users > Add user (tick "Auto Confirm User").
-- It is safe to run this file more than once.

-- 1. Change this if your login uses another email.
create temporary table if not exists owner_email as select 'omarshujaeih@gmail.com'::text as email;

-- 2. Who may edit the site.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 3. The content: one row for each part of the page.
create table if not exists public.site_content (
  key text primary key check (key ~ '^[a-z]{2,30}$'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

drop policy if exists "Everyone can read the site" on public.site_content;
create policy "Everyone can read the site" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "Owner can add" on public.site_content;
create policy "Owner can add" on public.site_content for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "Owner can change" on public.site_content;
create policy "Owner can change" on public.site_content for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Owner can delete" on public.site_content;
create policy "Owner can delete" on public.site_content for delete to authenticated using ((select public.is_admin()));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists touch on public.site_content;
create trigger touch before update on public.site_content for each row execute function public.touch_updated_at();

-- 4. Pictures and the CV. Anyone can open them, only the owner can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owner manages media" on storage.objects;
create policy "Owner manages media" on storage.objects for all to authenticated
using (bucket_id = 'media' and (select public.is_admin()))
with check (bucket_id = 'media' and (select public.is_admin()));

-- 5. Make your login the owner.
do $$
begin
  if not exists (select 1 from auth.users u join owner_email o on lower(u.email) = lower(o.email)) then
    raise exception 'No login found for this email. Create it in Authentication > Users first, then run this file again.';
  end if;
  insert into public.admins (user_id)
  select u.id from auth.users u join owner_email o on lower(u.email) = lower(o.email)
  on conflict do nothing;
end $$;
drop table owner_email;
select 'Ready. You can sign in to the dashboard now.' as result;
