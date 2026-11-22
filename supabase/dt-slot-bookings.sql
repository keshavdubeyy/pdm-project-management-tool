-- Design Thinking viva slot bookings (temporary, /dt-slot-bookings).
-- Run once in the Supabase SQL editor. Safe to run more than once.
--
-- Both tables have RLS on and no policies, so the browser (publishable key)
-- can read and write nothing. Only the API route, which uses the service-role
-- key on the server, touches them.
--
-- To see who filled:   select * from dt_viva_schedule;
-- Who hasn't booked:   select * from dt_not_booked;
-- To tidy up after:    drop the views, the function and both tables (bottom).

create table if not exists public.dt_students (
  roll text primary key,
  name text not null unique
);

create table if not exists public.dt_bookings (
  roll text primary key references public.dt_students (roll) on delete cascade,
  slot text not null check (slot in (
    'tue-1700', 'tue-1745', 'tue-1830',
    'wed-1700', 'wed-1745', 'wed-1830'
  )),
  booked_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.dt_students enable row level security;
alter table public.dt_bookings enable row level security;

-- Books one student, once: bookings are final, so a student who already has a
-- slot keeps it ('already'). The advisory lock on the target slot makes the
-- capacity check and the write one step, so two people can't both take the
-- last seat. Returns 'ok', 'full' or 'already'.
create or replace function public.dt_book(p_roll text, p_slot text, p_capacity int default 5)
returns text
language plpgsql
as $$
declare
  taken int;
begin
  perform pg_advisory_xact_lock(hashtext('dt_slot:' || p_slot));

  if exists (select 1 from public.dt_bookings where roll = p_roll) then
    return 'already';
  end if;

  select count(*) into taken from public.dt_bookings where slot = p_slot;
  if taken >= p_capacity then
    return 'full';
  end if;

  -- The primary key on roll is the last word: a second booking for the same
  -- student at the same moment (in another slot) is dropped, never a move.
  insert into public.dt_bookings (roll, slot)
  values (p_roll, p_slot)
  on conflict (roll) do nothing;

  return 'ok';
end;
$$;

revoke execute on function public.dt_book(text, text, int) from public, anon, authenticated;

-- Views run as the caller, so they stay closed to the browser too.
create or replace view public.dt_viva_schedule with (security_invoker = true) as
select
  case left(b.slot, 3) when 'tue' then 'Tue 24 Nov' else 'Wed 25 Nov' end as day,
  case right(b.slot, 4) when '1700' then '5:00 PM' when '1745' then '5:45 PM' else '6:30 PM' end as time,
  s.name,
  s.roll,
  b.updated_at
from public.dt_bookings b
join public.dt_students s using (roll)
order by b.slot, s.name;

create or replace view public.dt_not_booked with (security_invoker = true) as
select s.name, s.roll
from public.dt_students s
where not exists (select 1 from public.dt_bookings b where b.roll = s.roll)
order by s.name;

-- The class list is loaded straight into Supabase and kept out of this
-- (public) repo. To load or update it:
-- insert into public.dt_students (roll, name) values
--   ('<roll>', '<First Last>'),
--   ...
-- on conflict (roll) do update set name = excluded.name;

-- Tidy-up once the vivas are scheduled:
-- drop view if exists public.dt_viva_schedule, public.dt_not_booked;
-- drop function if exists public.dt_book(text, text, int);
-- drop table if exists public.dt_bookings, public.dt_students;
