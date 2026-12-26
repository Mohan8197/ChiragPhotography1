-- New isolated tables; no changes to existing CRM or quotation data.
create table if not exists public.studio_galleries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  customer text not null,
  project_id text,
  event_type text not null default 'Wedding',
  event_date date,
  venue text,
  published boolean not null default false,
  allow_downloads boolean not null default false,
  face_search_enabled boolean not null default false,
  password_hash text not null,
  access_version uuid not null default gen_random_uuid(),
  albums text[] not null default array['Highlights','Haldi','Mehndi','Sangeeth','Wedding','Reception'],
  created_at timestamptz not null default now()
);
alter table public.studio_galleries add column if not exists face_search_enabled boolean not null default false;
create table if not exists public.studio_gallery_media (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.studio_galleries(id) on delete cascade,
  name text not null,
  album text not null,
  mime text not null,
  bytes bigint not null check (bytes > 0),
  original_path text not null unique,
  preview_path text unique,
  ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists studio_media_gallery_idx on public.studio_gallery_media(gallery_id, ready, created_at, id);
create table if not exists public.studio_gallery_selections (
  gallery_id uuid not null references public.studio_galleries(id) on delete cascade,
  guest_id uuid not null,
  guest_name text not null,
  photo_ids uuid[] not null default '{}',
  favourites uuid[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key(gallery_id, guest_id)
);
create table if not exists public.studio_gallery_upload_keys (
  gallery_id uuid primary key references public.studio_galleries(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null
);
alter table public.studio_gallery_upload_keys enable row level security;
revoke all on public.studio_gallery_upload_keys from anon,authenticated;
grant all on public.studio_gallery_upload_keys to service_role;

create table if not exists public.studio_gallery_attempts (
  scope text primary key,
  attempts integer not null default 1,
  window_start timestamptz not null default now()
);
alter table public.studio_galleries enable row level security;
alter table public.studio_gallery_media enable row level security;
alter table public.studio_gallery_selections enable row level security;
alter table public.studio_gallery_attempts enable row level security;
revoke all on public.studio_galleries,public.studio_gallery_media,public.studio_gallery_selections,public.studio_gallery_attempts from anon,authenticated;
grant all on public.studio_galleries,public.studio_gallery_media,public.studio_gallery_selections,public.studio_gallery_attempts to service_role;
create or replace function public.studio_gallery_try_unlock(p_scope text)
returns boolean language sql security invoker set search_path = '' as $$
  insert into public.studio_gallery_attempts(scope) values (p_scope)
  on conflict(scope) do update set
    attempts = case when public.studio_gallery_attempts.window_start < now() - interval '15 minutes' then 1 else least(public.studio_gallery_attempts.attempts + 1, 100000) end,
    window_start = case when public.studio_gallery_attempts.window_start < now() - interval '15 minutes' then now() else public.studio_gallery_attempts.window_start end
  returning attempts <= 12;
$$;
revoke all on function public.studio_gallery_try_unlock(text) from public,anon,authenticated;
grant execute on function public.studio_gallery_try_unlock(text) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('studio-private-gallery','studio-private-gallery',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict(id) do nothing;
-- Restrictive policy prevents broad pre-existing storage policies granting access.
drop policy if exists "studio gallery no direct client access" on storage.objects;
create policy "studio gallery no direct client access" on storage.objects as restrictive for all to anon,authenticated
using (bucket_id <> 'studio-private-gallery') with check (bucket_id <> 'studio-private-gallery');
