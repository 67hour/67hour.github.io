-- 全站答對率：每個登入的人，每題只記第一次和第二次作答對不對。
-- 自己的列只有自己讀得到；別人只看得到人數夠多時的合計。
create table if not exists public.attempts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9-]+/[A-Za-z0-9_-]+/[^/\s]{1,60}$' and length(key) <= 120),
  n smallint not null check (n in (1, 2)),
  ok boolean not null,
  at timestamptz not null default now(),
  primary key (user_id, key, n)
);
create index if not exists attempts_key on public.attempts (key text_pattern_ops);
alter table public.attempts enable row level security;
create policy "own read"   on public.attempts for select to authenticated using ((select auth.uid()) = user_id);
create policy "own insert" on public.attempts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own delete" on public.attempts for delete to authenticated using ((select auth.uid()) = user_id);
-- 沒有 update：第一次的結果寫進去就不能改
revoke all on public.attempts from anon, authenticated;
grant select, delete on public.attempts to authenticated;
grant insert (key, n, ok) on public.attempts to authenticated;

-- 一章的合計。某一次作答不到 5 個人，就只回傳空值，不讓人猜出是誰
create or replace function public.question_stats(prefix text)
returns table (key text, n1 int, ok1 int, n2 int, ok2 int)
language sql stable security definer set search_path = '' as $$
  with c as (
    select a.key,
      count(*) filter (where a.n = 1)::int as p1, count(*) filter (where a.n = 1 and a.ok)::int as g1,
      count(*) filter (where a.n = 2)::int as p2, count(*) filter (where a.n = 2 and a.ok)::int as g2
    from public.attempts a
    where auth.uid() is not null and prefix ~ '^[a-z0-9-]+/[A-Za-z0-9_-]+/$' and starts_with(a.key, prefix)
      -- 答案更正過的題目，更正前的作答不算
      and not exists (select 1 from public.fixes f where f.key = a.key and f.patch ? 'answer' and f.at > a.at)
    group by a.key)
  select c.key, case when p1 >= 5 then p1 end, case when p1 >= 5 then g1 end, case when p2 >= 5 then p2 end, case when p2 >= 5 then g2 end
  from c where p1 >= 5 or p2 >= 5
$$;
revoke all on function public.question_stats(text) from public, anon;
grant execute on function public.question_stats(text) to authenticated;
