-- Run this entire file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.print_requests (
  id uuid primary key default gen_random_uuid(),
  queue_no text unique,
  student_name text not null,
  student_id text not null,
  email text,
  phone text,
  document_name text not null,
  print_type text not null,
  paper_size text not null,
  paper_type text not null,
  ink_type text not null,
  copies integer not null check (copies between 1 and 500),
  notes text,
  status text not null default 'Menunggu' check (status in ('Menunggu','Diproses','Selesai','Ditolak')),
  created_at timestamptz not null default now()
);

create sequence if not exists public.print_queue_seq start 1;
create or replace function public.assign_queue_no()
returns trigger language plpgsql as $$
begin
  if new.queue_no is null then
    new.queue_no := 'CP-' || to_char(now() at time zone 'Asia/Jakarta','YYMMDD') || '-' ||
                    lpad(nextval('public.print_queue_seq')::text, 3, '0');
  end if;
  return new;
end;
$$;
drop trigger if exists set_print_queue_no on public.print_requests;
create trigger set_print_queue_no before insert on public.print_requests
for each row execute function public.assign_queue_no();

alter table public.profiles enable row level security;
alter table public.print_requests enable row level security;

-- SECURITY DEFINER avoids recursive RLS checks when verifying the admin role.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "Admins can read profiles" on public.profiles;
create policy "Admins can read profiles" on public.profiles for select to authenticated
using (public.is_admin());

drop policy if exists "Admins can read print requests" on public.print_requests;
create policy "Admins can read print requests" on public.print_requests for select to authenticated
using (public.is_admin());

drop policy if exists "Admins can update print requests" on public.print_requests;
create policy "Admins can update print requests" on public.print_requests for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- No public table insert/select policies: student requests are submitted through the server API.
-- The API uses the service-role key, which must remain secret and server-side only.
-- Create the first admin in Authentication > Users, then run:
-- insert into public.profiles (id, full_name, role)
-- values ('AUTH_USER_UUID_HERE', 'Campus Print Admin', 'admin');
