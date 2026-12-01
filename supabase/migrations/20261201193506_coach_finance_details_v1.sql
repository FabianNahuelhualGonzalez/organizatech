begin;

-- The three financial card details use exactly the same predicates as the
-- owner-scoped overview, including historical periods for the current month.
create function public.read_own_coach_finance_detail(
  p_kind text, p_offset integer default 0, p_limit integer default 20
)
returns jsonb language plpgsql security definer set search_path = ''
set statement_timeout = '8s' as $fn$
declare
  v_owner uuid := private.lock_coach_invitation_owner();
  v_today date := (pg_catalog.clock_timestamp() at time zone 'America/Santiago')::date;
  v_month date := pg_catalog.date_trunc('month', pg_catalog.clock_timestamp() at time zone 'America/Santiago')::date;
  v_result jsonb;
begin
  if p_kind is null or p_kind not in ('unpaid', 'started', 'renewals')
    or p_offset is null or p_offset not between 0 and 10000
    or p_limit is null or p_limit not between 1 and 40 then
    raise exception 'invalid coach finance detail page' using errcode = '22023';
  end if;

  with matches as materialized (
    select p.id, p.episode_id, e.student_name_snapshot student_name,
      p.starts_on, p.ends_before, p.amount_clp, p.paid_at,
      (e.ended_at is null) linked,
      p.starts_on sort_on
    from private.coach_commercial_periods p
    join private.coach_relationship_episodes e on e.id = p.episode_id
      and e.coach_user_id = v_owner
    where p.coach_user_id = v_owner and (
      (p_kind = 'unpaid' and e.ended_at is null and p.starts_on <= v_today and p.paid_at is null)
      or (p_kind = 'started' and p.starts_on >= v_month and p.starts_on <= v_today)
    )
    union all
    select latest.id, e.id, e.student_name_snapshot,
      latest.starts_on, latest.ends_before, latest.amount_clp, latest.paid_at,
      true linked,
      latest.ends_before sort_on
    from private.coach_relationship_episodes e
    join private.coach_commercial_agreements a on a.episode_id = e.id
      and a.coach_user_id = v_owner and a.status = 'active'
    join lateral (
      select p.id, p.starts_on, p.ends_before, p.amount_clp, p.paid_at
      from private.coach_commercial_periods p
      where p.coach_user_id = v_owner and p.episode_id = e.id
      order by p.starts_on desc, p.id desc limit 1
    ) latest on true
    where p_kind = 'renewals' and e.coach_user_id = v_owner and e.ended_at is null
      and latest.ends_before > v_today and latest.ends_before <= v_today + 30
  ), page as (
    select * from matches order by sort_on desc, id desc limit p_limit offset p_offset
  )
  select pg_catalog.jsonb_build_object(
    'serverToday', v_today,
    'totalCount', (select pg_catalog.count(*) from matches),
    'totalAmount', (select coalesce(pg_catalog.sum(amount_clp), 0) from matches),
    'nextOffset', case when (select pg_catalog.count(*) from matches) > p_offset + p_limit
      then p_offset + p_limit else null end,
    'rows', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'id', id, 'episodeId', episode_id, 'studentName', student_name,
      'startsOn', starts_on, 'endsBefore', ends_before,
      'amountClp', amount_clp, 'paidAt', paid_at, 'linked', linked
    ) order by sort_on desc, id desc) from page), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$fn$;

revoke all on function public.read_own_coach_finance_detail(text,integer,integer)
  from public, anon, authenticated;
grant execute on function public.read_own_coach_finance_detail(text,integer,integer)
  to authenticated;
commit;
