-- Run this in the Supabase SQL editor after you create the project.
-- Table: public.blogs
-- Storage bucket: blog-images (public read)

create extension if not exists "pgcrypto";

create table if not exists public.blogs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  excerpt text not null default '',
  body text not null default '',
  image_url text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blogs_slug_key unique (slug),
  constraint blogs_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

alter table public.blogs add column if not exists image_url text not null default '';

create index if not exists blogs_published_created_at_idx
  on public.blogs (published, created_at desc);

create or replace function public.set_blogs_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists blogs_set_updated_at on public.blogs;
create trigger blogs_set_updated_at
before update on public.blogs
for each row
execute procedure public.set_blogs_updated_at();

alter table public.blogs enable row level security;

drop policy if exists "Public can read published blogs" on public.blogs;
create policy "Public can read published blogs"
  on public.blogs
  for select
  to anon, authenticated
  using (published = true);

-- Table privileges. RLS still limits anon/authenticated to published rows.
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.blogs to anon, authenticated;
grant select, insert, update, delete on table public.blogs to service_role;

-- The Next.js admin uses the service role key on the server.
-- That key bypasses row level security, so no extra write policies are required.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'blog-images',
  'blog-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read blog images" on storage.objects;
create policy "Public can read blog images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'blog-images');

notify pgrst, 'reload schema';
