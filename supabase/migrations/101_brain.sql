-- PT — dữ liệu cá nhân (tài chính, kinh doanh, đầu tư, nhật ký…)
-- Mỗi bản ghi thuộc DUY NHẤT một chủ (owner). RLS: chỉ chủ đọc/ghi được. Không có chia sẻ.

create table if not exists public.brain_items (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind        text not null check (kind in (
                'settings','kr','quarter_check','contract','asset','liability','snapshot','cashflow',
                'investment','inv_review','task','habit','journal','chat')),
  data        jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 65536),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists brain_items_owner_kind on public.brain_items(owner, kind, created_at);

create or replace function public.brain_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.owner := old.owner;   -- không cho đổi chủ
  new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists brain_items_touch on public.brain_items;
create trigger brain_items_touch before update on public.brain_items for each row execute function public.brain_touch();

alter table public.brain_items enable row level security;
alter table public.brain_items force row level security;
revoke all on public.brain_items from anon, authenticated, public;  -- gồm cả TRUNCATE (TRUNCATE bỏ qua RLS)
grant select, insert, update, delete on public.brain_items to authenticated;
grant all on public.brain_items to service_role;

drop policy if exists brain_select on public.brain_items;
drop policy if exists brain_insert on public.brain_items;
drop policy if exists brain_update on public.brain_items;
drop policy if exists brain_delete on public.brain_items;
create policy brain_select on public.brain_items for select to authenticated using ((select auth.uid()) = owner);
create policy brain_insert on public.brain_items for insert to authenticated with check ((select auth.uid()) = owner);
create policy brain_update on public.brain_items for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy brain_delete on public.brain_items for delete to authenticated using ((select auth.uid()) = owner);

-- Giới hạn chống lạm dụng: tối đa 20.000 bản ghi / người
create or replace function public.brain_quota() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.brain_items where owner = new.owner) >= 20000 then
    raise exception 'brain_quota_exceeded';
  end if;
  return new;
end $$;
revoke all on function public.brain_quota() from public, anon, authenticated;
drop trigger if exists brain_items_quota on public.brain_items;
create trigger brain_items_quota before insert on public.brain_items for each row execute function public.brain_quota();
