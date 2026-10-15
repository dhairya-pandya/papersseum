# Database and infra asks for the redesign

For the infra owner. The web and worker code in `09-backend-implementation-plan.md` already calls everything below. Until a function exists, the feature that uses it shows "Not switched on yet" instead of breaking, so these can ship in any order.

The SQL is a draft that shows the contract: names, arguments, return shapes and error codes. Rewrite the bodies in your own style, add pgTAP tests next to `supabase/tests/database/`, and keep the **names, arguments, return shapes and error codes** as written, or tell us what changed so we can update the callers.

New error codes continue the existing series (PS001 frozen, PS002 no bot, PS003 banned, PS004 cooldown):

| Code | Meaning |
|---|---|
| PS005 | Already renamed this season |
| PS006 | That version can't be made active (not yours, or never passed) |
| PS007 | Only failed jobs can be requeued |

After deploying, regenerate `web/lib/supabase/database.types.ts` (moved there by #22) so the one untyped cast in `web/lib/server/rpc.ts` can be removed.

## Summary

| # | Ask | Unlocks | Priority |
|---|---|---|---|
| A1 | `bots.appearance` + `set_bot_appearance` | Saving Bot Forge characters | P1 |
| A2 | ~~Public `worker_status` view~~ No longer needed: the web reads `workers` on the server with the secret key | n/a | dropped |
| A3 | `NEXT_PUBLIC_SITE_URL` on the web host | Absolute link-preview image URLs | P1 |
| A4 | `match_players.status`, `match_players.error`, read in `complete_match` | Crash reason per seat | P0 |
| A5 | Cooldown ignores platform-fault rejections | Not punishing people for our outages | P0 |
| A6 | `bot_name_aliases`, `rename_bot`, `resolve_bot_name` | Rename with old links still working | P0 |
| A7 | `set_active_submission` | Switching back to an older version | P1 |
| A8 | `season.opens_at`, `closes_at`, `final_at` + freeze at close | Season countdown and automatic freeze | P1 |
| A9 | Optional: record skipped rounds | Exact skip reasons (we infer them today) | P2 |
| A10 | Notifications table and functions, `profiles.email_opt_in` | Inbox and email | P2 |
| A11 | `final_standings` + `record_final_standings`, a way to start a final round | Final results | P1 |
| A12 | `admin_requeue_job` | Requeue button in the organiser panel | P2 |
| A13 | Env vars: `SUPABASE_SECRET_KEY` on the web host; `RESEND_API_KEY`, `NOTIFY_FROM`, `SITE_URL` on the worker VM | Status page, admin, email | P1 |

---

## A1. Bot appearance

```sql
alter table public.bots add column appearance jsonb
  check (appearance is null or (jsonb_typeof(appearance) = 'object' and octet_length(appearance::text) <= 512));

create function public.set_bot_appearance(p_appearance jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_appearance is not null and exists (
    select 1 from jsonb_object_keys(p_appearance) k
     where k not in ('head', 'eyes', 'antenna', 'mouth', 'pattern', 'signature')) then
    raise exception 'Unknown appearance part' using errcode = 'PS008';
  end if;
  update public.bots set appearance = p_appearance where owner_id = auth.uid();
  if not found then raise exception 'You have no bot' using errcode = 'PS002'; end if;
end $$;
revoke all on function public.set_bot_appearance(jsonb) from public, anon;
grant execute on function public.set_bot_appearance(jsonb) to authenticated;
```

Return `appearance` from the `leaderboard` view and wherever bots are selected for match seats and profiles. The key set matches `BotGenome` in `web/lib/character/genome.ts`; the web validates values before calling.

## A4. Seat status and error

The worker already sends `status` (`ok | reset_failed | crashed | unresponsive | too_slow`) and `error` (up to 300 characters) in each `p_players` element.

```sql
alter table public.match_players
  add column status text check (status in ('ok', 'reset_failed', 'crashed', 'unresponsive', 'too_slow')),
  add column error text check (char_length(error) <= 300);
```

In `internal.complete_match`, add `status text, error text` to the `jsonb_to_recordset(p_players) as x(...)` column list and write them. Old workers that don't send them leave the columns null.

## A5. Cooldown refund for platform faults

When validation can't run (sandbox down), the worker raises, and after 3 attempts `mark_job_failed` rejects the submission with an error starting `Validation could not run`. In `api_create_submission`, compute the cooldown from the latest submission **excluding** those:

```sql
-- inside api_create_submission, replacing the cooldown's max(created_at) source
select max(created_at) into v_last
  from public.submissions
 where bot_id = v_bot.id
   and not (status = 'rejected' and coalesce(error, '') like 'Validation could not run%');
```

Use whatever the error column on `submissions` is actually called.

## A6. Rename with aliases

```sql
create table public.bot_name_aliases (
  old_name   text primary key check (old_name ~ '^[a-z0-9_]{2,32}$'),
  bot_id     uuid not null references public.bots (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.bot_name_aliases enable row level security;
create policy "aliases are public" on public.bot_name_aliases for select using (true);

create function public.rename_bot(p_new_name text)
returns table (name text) language plpgsql security definer set search_path = '' as $$
declare v_bot public.bots;
begin
  select * into v_bot from public.bots where owner_id = auth.uid() for update;
  if not found then raise exception 'You have no bot' using errcode = 'PS002'; end if;
  if v_bot.banned then raise exception 'This bot is banned' using errcode = 'PS003'; end if;
  if p_new_name !~ '^[a-z0-9_]{2,32}$' then
    raise exception 'Invalid name' using errcode = 'PS009';
  end if;
  if exists (select 1 from public.bot_name_aliases a where a.bot_id = v_bot.id) then
    raise exception 'Already renamed this season' using errcode = 'PS005';
  end if;
  if exists (select 1 from public.bot_name_aliases a where a.old_name = p_new_name) then
    raise exception 'Name is reserved' using errcode = '23505';
  end if;
  insert into public.bot_name_aliases (old_name, bot_id) values (v_bot.name, v_bot.id);
  update public.bots set name = p_new_name where id = v_bot.id;  -- unique violation raises 23505
  return query select p_new_name;
end $$;

create function public.resolve_bot_name(p_name text)
returns text language sql stable security invoker set search_path = '' as $$
  select b.name from public.bot_name_aliases a join public.bots b on b.id = a.bot_id where a.old_name = p_name
$$;

grant execute on function public.rename_bot(text) to authenticated;
grant execute on function public.resolve_bot_name(text) to anon, authenticated;
```

"Once a season" is enforced by "one alias row per bot"; clear the table between seasons, or add a season column if you'd rather keep history. Old names stay reserved so a shared link never points at someone else's bot.

## A7. Make an older version active

```sql
create function public.set_active_submission(p_submission uuid)
returns table (status text) language plpgsql security definer set search_path = '' as $$
declare v_bot public.bots; v_sub public.submissions; v_hash text;
begin
  select * into v_bot from public.bots where owner_id = auth.uid() for update;
  if not found then raise exception 'You have no bot' using errcode = 'PS002'; end if;
  if v_bot.banned then raise exception 'This bot is banned' using errcode = 'PS003'; end if;
  select * into v_sub from public.submissions where id = p_submission and bot_id = v_bot.id;
  if not found or v_sub.status not in ('active', 'superseded') then   -- adjust to the enum's "passed" states
    raise exception 'That version can''t be made active' using errcode = 'PS006';
  end if;
  select engine_hash into v_hash from public.season limit 1;
  if v_hash is not null and v_sub.engine_hash is distinct from v_hash then
    -- Engine changed since it passed: re-check before it goes live.
    insert into public.jobs (kind, submission_id, priority) values ('validate', v_sub.id, 10);
    return query select 'revalidating'::text;
    return;
  end if;
  -- Same three writes complete_validation makes when a version passes.
  update public.submissions set status = 'superseded'
   where bot_id = v_bot.id and status = 'active' and id <> v_sub.id;
  update public.submissions set status = 'active' where id = v_sub.id;
  update public.bots
     set active_submission_id = v_sub.id, active_version = v_sub.version, active_since = now()
   where id = v_bot.id;
  return query select 'active'::text;
end $$;
grant execute on function public.set_active_submission(uuid) to authenticated;
```

Match the submission status values and the column that records which engine a submission passed on to what the schema actually has. If re-validation should also respect the upload cooldown, raise PS004 like `api_create_submission`.

## A8. Season dates and automatic freeze

```sql
alter table public.season
  add column opens_at timestamptz,
  add column closes_at timestamptz,
  add column final_at timestamptz,
  add constraint season_dates_order check (
    (opens_at is null or closes_at is null or opens_at < closes_at) and
    (closes_at is null or final_at is null or closes_at <= final_at));

create function internal.freeze_at_close() returns void language sql as $$
  update public.season set frozen = true where not frozen and closes_at is not null and now() >= closes_at
$$;
select cron.schedule('papersseum-freeze-at-close', '* * * * *', $$select internal.freeze_at_close()$$);
```

The columns are read through the existing public select on `season`.

## A9. Record skipped rounds (optional)

We infer skips today from the gap since the last `rounds.created_at` plus the frozen flag, the queue size and the number of active bots. For exact reasons, have `schedule_round` write a row instead of returning null:

```sql
create table public.round_skips (
  id         bigint generated always as identity primary key,
  reason     text not null check (reason in ('frozen', 'backlog', 'no-players')),
  created_at timestamptz not null default now()
);
-- in schedule_round, before each `return null;`:
-- insert into public.round_skips (reason) values ('frozen');  -- or 'backlog' / 'no-players'
```

Readable by the service role only is fine; the web reads it on the server.

## A10. Notifications

```sql
alter table public.profiles add column email_opt_in boolean not null default false;

create table public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('submission_passed', 'submission_rejected', 'first_match', 'final_results')),
  payload    jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
create policy "own notifications" on public.notifications for select using (user_id = auth.uid());
alter publication supabase_realtime add table public.notifications;  -- /me listens, filtered to the user

create function public.my_notifications(p_limit int default 30)
returns setof public.notifications language sql stable security invoker set search_path = '' as $$
  select * from public.notifications where user_id = auth.uid() order by created_at desc limit least(p_limit, 100)
$$;

create function public.mark_notifications_read(p_ids bigint[])
returns void language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now()
   where user_id = auth.uid() and id = any(p_ids) and read_at is null
$$;

create function public.set_email_opt_in(p_opt_in boolean)
returns void language sql security definer set search_path = '' as $$
  update public.profiles set email_opt_in = p_opt_in where id = auth.uid()
$$;

grant execute on function public.my_notifications(int), public.mark_notifications_read(bigint[]),
  public.set_email_opt_in(boolean) to authenticated;

-- Called by the worker after complete_validation.
create function internal.notify_validation(p_submission uuid)
returns table (user_id uuid, email text, email_opt_in boolean, kind text, payload jsonb)
language plpgsql set search_path = '' as $$
declare v record;
begin
  select b.owner_id, u.email, p.email_opt_in, s.status, s.version, s.error into v
    from public.submissions s
    join public.bots b on b.id = s.bot_id
    join public.profiles p on p.id = b.owner_id
    join auth.users u on u.id = b.owner_id
   where s.id = p_submission;
  if v.owner_id is null or v.status not in ('active', 'rejected') then return; end if;
  kind := case when v.status = 'active' then 'submission_passed' else 'submission_rejected' end;
  payload := case when kind = 'submission_passed' then jsonb_build_object('version', v.version)
                  else jsonb_build_object('version', v.version, 'error', v.error) end;
  insert into public.notifications (user_id, kind, payload) values (v.owner_id, kind, payload);
  user_id := v.owner_id; email := v.email; email_opt_in := v.email_opt_in;
  return next;
end $$;

-- Called by the worker after complete_match. Notifies owners whose bot just played its first match.
create function internal.notify_match(p_match bigint)
returns table (user_id uuid, email text, email_opt_in boolean, kind text, payload jsonb)
language sql set search_path = '' as $$
  with firsts as (
    select b.owner_id, mp.placement
      from public.match_players mp
      join public.bots b on b.id = mp.bot_id and not b.is_house
     where mp.match_id = p_match
       and not exists (select 1 from public.match_players o
                         join public.matches m on m.id = o.match_id and m.status = 'done'
                        where o.bot_id = mp.bot_id and o.match_id <> p_match)
  ), ins as (
    insert into public.notifications (user_id, kind, payload)
    select owner_id, 'first_match', jsonb_build_object('match_id', p_match, 'placement', placement) from firsts
    returning user_id, kind, payload
  )
  select ins.user_id, u.email, p.email_opt_in, ins.kind, ins.payload
    from ins join auth.users u on u.id = ins.user_id join public.profiles p on p.id = ins.user_id
$$;
```

Both `internal` functions must be callable by the role in the worker's `DATABASE_URL`, like `claim_job`. If either is missing, the worker logs once and carries on.

## A11. Final round and standings

```sql
create table public.final_standings (
  round_id   bigint not null references public.rounds (id) on delete cascade,
  rank       integer not null,
  bot_id     uuid not null references public.bots (id) on delete cascade,
  strength   double precision not null,
  matches    integer not null,
  primary key (round_id, rank)
);
alter table public.final_standings enable row level security;
create policy "standings are public" on public.final_standings for select using (true);

create function internal.record_final_standings(p_round bigint, p_standings jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  delete from public.final_standings where round_id = p_round;
  insert into public.final_standings (round_id, rank, bot_id, strength, matches)
  select p_round, x.rank, x.bot_id, x.strength, x.matches
    from jsonb_to_recordset(p_standings) as x(rank int, bot_id uuid, strength double precision, matches int);
  insert into public.notifications (user_id, kind, payload)
  select b.owner_id, 'final_results', jsonb_build_object('rank', fs.rank)
    from public.final_standings fs join public.bots b on b.id = fs.bot_id and not b.is_house
   where fs.round_id = p_round;
end $$;
```

Also needed, and yours to design: a way to **start** a final round (`kind = 'final'`), for example `internal.schedule_final_round(p_matches_per_bot int)` reusing the lobby code in `schedule_round`. The constraints doc recommends running the final on an on-demand VM, not spot. Once its matches finish, an organiser runs `papersseum-final --round <id> --write` on the worker VM.

## A12. Requeue a failed job (organiser panel)

```sql
create function public.admin_requeue_job(p_job bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.jobs
     set status = 'queued', attempts = 0, lease_until = null, worker_id = null, finished_at = null
   where id = p_job and status = 'failed';
  if not found then raise exception 'Only failed jobs can be requeued' using errcode = 'PS007'; end if;
  -- Undo what internal.mark_job_failed did to the match or the submission.
  update public.matches m set status = 'queued', error = null, finished_at = null
    from public.jobs j where j.id = p_job and j.match_id = m.id;
  update public.submissions s set status = 'pending', error = null
    from public.jobs j where j.id = p_job and j.submission_id = s.id and s.status = 'rejected'
     and s.error like 'Validation could not run: %';
end $$;
revoke all on function public.admin_requeue_job(bigint) from public, anon, authenticated;
grant execute on function public.admin_requeue_job(bigint) to service_role;
```

The web calls it with the secret key after checking the `admins` table. Corrected on 2026-10-15 against `20261007100550_job_failures.sql`: the column is `worker_id`, and a validation job that failed for platform reasons also leaves its submission `rejected` with the "Validation could not run" prefix, so requeue puts that submission back to `pending`. Keep `last_error` so the organiser panel can still show why it failed the first time.

## A13. Environment variables

| Where | Variable | Purpose |
|---|---|---|
| Web host | `SUPABASE_SECRET_KEY` (already used by uploads) | Server-only reads for status and admin |
| Web host | `NEXT_PUBLIC_SITE_URL` | Absolute URLs in link previews |
| Worker VM | `RESEND_API_KEY` (optional) | Email. Without it, notifications still reach the inbox |
| Worker VM | `NOTIFY_FROM` (optional) | Sender, e.g. `Papersseum <arena@your-domain>`; the domain must be verified in Resend |
| Worker VM | `SITE_URL` | Links inside emails |
