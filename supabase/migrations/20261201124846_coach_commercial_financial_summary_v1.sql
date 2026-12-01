begin;

-- A new RPC keeps older, strictly validated clients compatible during rollout.
-- Keep all financial aggregates owned by the authenticated coach.
create function public.read_own_coach_commercial_overview_v2()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid := private.lock_coach_invitation_owner();
  v_overview jsonb;
  v_today date;
  v_unpaid_count bigint;
  v_unpaid_amount numeric;
  v_upcoming_count bigint;
  v_upcoming_amount numeric;
begin
  v_overview := public.read_own_coach_commercial_overview();
  v_today := (v_overview->>'serverToday')::date;

  select count(*), coalesce(sum(p.amount_clp), 0)
    into v_unpaid_count, v_unpaid_amount
  from private.coach_commercial_periods p
  join private.coach_relationship_episodes e on e.id = p.episode_id
    and e.coach_user_id = v_owner and e.ended_at is null
  where p.coach_user_id = v_owner and p.starts_on <= v_today
    and p.paid_at is null;

  select count(*), coalesce(sum(latest.amount_clp), 0)
    into v_upcoming_count, v_upcoming_amount
  from private.coach_relationship_episodes e
  join private.coach_commercial_agreements a on a.episode_id = e.id
    and a.coach_user_id = v_owner and a.status = 'active'
  join lateral (
    select p.ends_before, p.amount_clp
    from private.coach_commercial_periods p
    where p.coach_user_id = v_owner and p.episode_id = e.id
    order by p.starts_on desc, p.id desc limit 1
  ) latest on true
  where e.coach_user_id = v_owner and e.ended_at is null
    and latest.ends_before > v_today and latest.ends_before <= v_today + 30;

  return jsonb_set(v_overview, '{stats}', v_overview->'stats' || jsonb_build_object(
    'unpaidAmount', v_unpaid_amount, 'unpaidCount', v_unpaid_count,
    'upcomingRenewalAmount', v_upcoming_amount,
    'upcomingRenewalCount', v_upcoming_count));
end;
$$;

revoke all on function public.read_own_coach_commercial_overview_v2() from public, anon, authenticated;
grant execute on function public.read_own_coach_commercial_overview_v2() to authenticated;
commit;
