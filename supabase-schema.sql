-- Run this in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run

create table profiles (
  id uuid references auth.users on delete cascade primary key,
  created_at timestamptz default now(),
  full_name text,
  age int,
  gender text,
  seeking_gender text,
  city text,
  profession text,
  industry text,
  bio text,
  photo_url text,
  faith text,
  looking_for text,
  q_meaningful_relationship text,
  q_five_years text,
  q_non_negotiable text,
  profile_complete boolean default false
);

-- Row Level Security: people can read everyone's profile (needed to browse),
-- but can only insert/update their own.
alter table profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on profiles for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update
  to authenticated
  using (auth.uid() = id);

-- Storage bucket for profile photos
insert into storage.buckets (id, name, public) values ('profile-photos', 'profile-photos', true);

create policy "Anyone can view profile photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'profile-photos');

create policy "Users can upload their own profile photo"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'profile-photos' and auth.uid()::text = (storage.foldername(name))[1]);
